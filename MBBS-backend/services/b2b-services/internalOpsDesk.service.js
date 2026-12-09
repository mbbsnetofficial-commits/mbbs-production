"use strict";

const crypto = require("crypto");
const mongoose = require("mongoose");
const { Application, APPLICATION_STATUS } = require("../../model/b2b-models/Application");
const { ApplicationOffer, OFFER_TYPE, OFFER_STATUS } = require("../../model/b2b-models/ApplicationOffer");
const { AgencyStudentLead } = require("../../model/b2b-models/AgencyStudentLead");
const { InternalOpsStaff } = require("../../model/b2b-models/InternalOpsStaff");

class InternalOpsDeskService {
    /**
     * Helper to find application by custom application_id or MongoDB _id
     */
    async findApplication(identifier) {
        if (!identifier) return null;
        const isObjectId = mongoose.Types.ObjectId.isValid(identifier);
        return await Application.findOne({
            $or: [
                { application_id: identifier },
                ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(identifier) }] : [])
            ]
        });
    }

    /**
     * 1. Central Admissions Queue (Triage & Filtering)
     * Queries applications routed to MBBS_NET_CENTRAL_DESK with days-in-queue metrics.
     */
    async getCentralQueue(filters = {}, pagination = {}) {
        const query = {
            $or: [
                { processing_desk: "MBBS_NET_CENTRAL_DESK" },
                { processing_agency_id: "MBBS_NET_CENTRAL_DESK" }
            ]
        };

        if (filters.status) {
            query.status = filters.status;
        }

        if (filters.university_id) {
            query.university_id = filters.university_id;
        }

        if (filters.intake) {
            query.intake = new RegExp(String(filters.intake).trim(), "i");
        }

        if (filters.priority) {
            query["internal_assignment.priority"] = filters.priority;
        }

        if (filters.assigned_officer_id) {
            query["internal_assignment.assigned_officer_id"] = filters.assigned_officer_id;
        }

        if (filters.agency_id) {
            query.$and = query.$and || [];
            query.$and.push({
                $or: [
                    { agency_id: filters.agency_id },
                    { source_agency_id: filters.agency_id }
                ]
            });
        }

        if (filters.search) {
            const sRegex = new RegExp(String(filters.search).trim(), "i");
            query.$and = query.$and || [];
            query.$and.push({
                $or: [
                    { application_id: sRegex },
                    { university_name: sRegex },
                    { student_lead_id: sRegex }
                ]
            });
        }

        const page = Math.max(1, parseInt(pagination.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [applications, total] = await Promise.all([
            Application.find(query)
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Application.countDocuments(query)
        ]);

        // Enrich queue items with student details and operational metrics
        const studentLeadIds = [...new Set(applications.map(a => a.student_lead_id).filter(Boolean))];
        const studentLeads = await AgencyStudentLead.find({ lead_id: { $in: studentLeadIds } }).lean();
        const studentMap = new Map(studentLeads.map(s => [s.lead_id, s]));

        const queue = applications.map(app => {
            const student = studentMap.get(app.student_lead_id);
            const mandatoryDocs = (app.document_checklist || []).filter(d => d.is_required);
            const uploadedDocs = mandatoryDocs.filter(d => d.is_uploaded);
            const verifiedDocs = mandatoryDocs.filter(d => d.verification_status === "verified");
            const daysInQueue = Math.floor((Date.now() - new Date(app.created_at).getTime()) / (1000 * 60 * 60 * 24));

            return {
                ...app,
                days_in_queue: daysInQueue,
                readiness: {
                    mandatory_docs_count: mandatoryDocs.length,
                    uploaded_docs_count: uploadedDocs.length,
                    verified_docs_count: verifiedDocs.length,
                    is_ready_for_dispatch: mandatoryDocs.length > 0 && verifiedDocs.length === mandatoryDocs.length
                },
                student: student ? {
                    lead_id: student.lead_id,
                    full_name: `${student.first_name} ${student.last_name}`.trim(),
                    email: student.email,
                    phone: student.phone,
                    nationality: student.nationality,
                    neet_status: student.academic_profile?.neet_status || null,
                    neet_score: student.academic_profile?.neet_score || null
                } : null
            };
        });

        return {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1,
            queue
        };
    }

    /**
     * 2. Assign Application to Internal Admissions Officer
     */
    async assignApplication(applicationId, { assigned_officer_id, priority }, actorStaff) {
        const appDoc = await this.findApplication(applicationId);
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        let targetOfficerName = null;
        let targetOfficerId = null;

        if (assigned_officer_id) {
            const isObjectId = mongoose.Types.ObjectId.isValid(assigned_officer_id);
            const targetStaff = await InternalOpsStaff.findOne({
                $or: [
                    { staff_id: assigned_officer_id },
                    ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(assigned_officer_id) }] : [])
                ]
            });

            if (!targetStaff || !targetStaff.is_active) {
                throw { statusCode: 404, message: "Assigned internal admissions officer not found or is inactive." };
            }

            targetOfficerId = targetStaff.staff_id;
            targetOfficerName = targetStaff.full_name;
        }

        appDoc.internal_assignment = {
            assigned_officer_id: targetOfficerId || appDoc.internal_assignment?.assigned_officer_id,
            assigned_officer_name: targetOfficerName || appDoc.internal_assignment?.assigned_officer_name,
            assigned_at: new Date(),
            priority: priority || appDoc.internal_assignment?.priority || "standard"
        };

        appDoc.status_history.push({
            previous_status: appDoc.status,
            new_status: appDoc.status,
            changed_by_member_id: actorStaff.staff_id,
            changed_by_agency_id: "MBBS_NET_INTERNAL_DESK",
            changed_by_name: actorStaff.full_name,
            timestamp: new Date(),
            remarks: `Application assigned to ${appDoc.internal_assignment.assigned_officer_name || "unassigned"} (Priority: ${appDoc.internal_assignment.priority}) by ${actorStaff.full_name}.`
        });

        await appDoc.save();
        return appDoc.toObject();
    }

    /**
     * 3. Verify/Reject Student Checklist Document on Behalf of Central Desk
     */
    async verifyChecklistDocument(applicationId, { document_type, status, rejection_reason }, actorStaff) {
        if (!document_type) {
            throw { statusCode: 400, message: "document_type is required." };
        }

        const normStatus = String(status || "").toLowerCase().trim();
        if (!["verified", "rejected"].includes(normStatus)) {
            throw { statusCode: 400, message: "status must be either 'verified' or 'rejected'." };
        }

        const appDoc = await this.findApplication(applicationId);
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const docItem = appDoc.document_checklist.find(d => d.document_type === document_type);
        if (!docItem) {
            throw { statusCode: 404, message: `Document type '${document_type}' is not present in the application checklist.` };
        }

        if (!docItem.is_uploaded) {
            throw { statusCode: 400, message: `Document '${document_type}' cannot be verified because it has not yet been uploaded.` };
        }

        docItem.verification_status = normStatus;
        docItem.verified_by = `${actorStaff.full_name} (${actorStaff.staff_id})`;
        docItem.verified_at = new Date();
        docItem.rejection_reason = normStatus === "rejected" ? (rejection_reason || "Document does not satisfy university compliance criteria.") : null;

        // Auto-transition to ready_to_submit when all mandatory checklist items are verified
        const allMandatoryVerified = appDoc.document_checklist
            .filter(d => d.is_required)
            .every(d => d.verification_status === "verified");

        if (allMandatoryVerified && [APPLICATION_STATUS.DOCUMENTS_PENDING, APPLICATION_STATUS.UNDER_INTERNAL_REVIEW].includes(appDoc.status)) {
            const prev = appDoc.status;
            appDoc.status = APPLICATION_STATUS.READY_TO_SUBMIT;
            appDoc.status_history.push({
                previous_status: prev,
                new_status: APPLICATION_STATUS.READY_TO_SUBMIT,
                changed_by_member_id: actorStaff.staff_id,
                changed_by_agency_id: "MBBS_NET_INTERNAL_DESK",
                changed_by_name: actorStaff.full_name,
                timestamp: new Date(),
                remarks: "All mandatory documents verified by MBBS.net Central Desk. Application is ready for university submission."
            });
        }

        await appDoc.save();
        return {
            document_checklist: appDoc.document_checklist,
            application_status: appDoc.status
        };
    }

    /**
     * 4. Dispatch Student Application to Partner University
     */
    async dispatchToUniversity(applicationId, dispatchData = {}, actorStaff) {
        const appDoc = await this.findApplication(applicationId);
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const unverifiedMandatory = appDoc.document_checklist.filter(d => d.is_required && d.verification_status !== "verified");
        if (unverifiedMandatory.length > 0) {
            throw {
                statusCode: 400,
                message: `Cannot dispatch to university. Unverified mandatory documents: [${unverifiedMandatory.map(d => d.title).join(", ")}].`
            };
        }

        const ref = dispatchData.university_submission_reference || `DISPATCH_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        appDoc.dispatch_details = {
            dispatched_to_university_at: new Date(),
            dispatched_by_officer_id: actorStaff.staff_id,
            university_submission_reference: ref,
            university_portal_url: dispatchData.university_portal_url || null,
            notes: dispatchData.notes || "Dossier formally dispatched to university admissions desk by MBBS.net Central Ops."
        };

        appDoc.submission_details = {
            submitted_at: new Date(),
            submitted_by_member_id: actorStaff.staff_id,
            submitted_by_name: actorStaff.full_name,
            submission_reference: ref,
            university_acknowledgement_date: null
        };

        const prev = appDoc.status;
        appDoc.status = APPLICATION_STATUS.SUBMITTED;
        appDoc.status_history.push({
            previous_status: prev,
            new_status: APPLICATION_STATUS.SUBMITTED,
            changed_by_member_id: actorStaff.staff_id,
            changed_by_agency_id: "MBBS_NET_INTERNAL_DESK",
            changed_by_name: actorStaff.full_name,
            timestamp: new Date(),
            remarks: `Application dispatched to ${appDoc.university_name} (Reference: ${ref}).`
        });

        await appDoc.save();
        return appDoc.toObject();
    }

    /**
     * 5. Issue Official University Offer Letter from Central Fulfillment Desk
     */
    async issueUniversityOffer(applicationId, offerData, actorStaff) {
        const appDoc = await this.findApplication(applicationId);
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const {
            offer_type,
            conditions,
            financials,
            offer_letter,
            remarks
        } = offerData;

        if (!offer_letter || !offer_letter.file_url || !offer_letter.expiry_date) {
            throw { statusCode: 400, message: "offer_letter.file_url and offer_letter.expiry_date are required." };
        }
        if (!financials || financials.annual_tuition_fee === undefined) {
            throw { statusCode: 400, message: "financials.annual_tuition_fee is required." };
        }

        const normOfferType = offer_type === OFFER_TYPE.UNCONDITIONAL ? OFFER_TYPE.UNCONDITIONAL : OFFER_TYPE.CONDITIONAL;

        const formattedConditions = Array.isArray(conditions)
            ? conditions.map((c, idx) => ({
                condition_id: c.condition_id || `CND_${idx + 1}`,
                condition_text: String(c.condition_text || c).trim(),
                is_met: Boolean(c.is_met),
                met_at: c.is_met ? new Date() : null,
                verified_by: c.verified_by || null,
                proof_url: c.proof_url || null
            }))
            : [];

        const offerId = `OFR_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
        const now = new Date();

        const newOffer = new ApplicationOffer({
            offer_id: offerId,
            application_id: appDoc.application_id,
            student_lead_id: appDoc.student_lead_id,
            agency_id: appDoc.agency_id || appDoc.source_agency_id,
            source_agency_id: appDoc.source_agency_id || appDoc.agency_id,
            processing_agency_id: "MBBS_NET_CENTRAL_DESK",
            issued_by_type: "INTERNAL_DESK",
            issued_by_officer_id: actorStaff.staff_id,
            issued_by_officer_name: actorStaff.full_name,
            university_id: appDoc.university_id,
            university_name: appDoc.university_name,
            course_name: appDoc.course_name,
            degree_type: appDoc.degree_type,
            intake: appDoc.intake,
            offer_type: normOfferType,
            conditions: formattedConditions,
            financials: {
                tuition_fee_currency: financials.tuition_fee_currency || "USD",
                annual_tuition_fee: Number(financials.annual_tuition_fee),
                total_course_fee: Number(financials.total_course_fee) || 0,
                deposit_required: Boolean(financials.deposit_required),
                deposit_amount: Number(financials.deposit_amount) || 0,
                deposit_currency: financials.deposit_currency || "USD",
                deposit_deadline: financials.deposit_deadline ? new Date(financials.deposit_deadline) : null,
                scholarship_granted: Boolean(financials.scholarship_granted),
                scholarship_amount: Number(financials.scholarship_amount) || 0,
                scholarship_notes: financials.scholarship_notes || ""
            },
            offer_letter: {
                file_url: offer_letter.file_url.trim(),
                file_name: offer_letter.file_name ? offer_letter.file_name.trim() : "university_offer_letter.pdf",
                issued_date: offer_letter.issued_date ? new Date(offer_letter.issued_date) : now,
                expiry_date: new Date(offer_letter.expiry_date)
            },
            status: OFFER_STATUS.ISSUED,
            status_history: [{
                previous_status: null,
                new_status: OFFER_STATUS.ISSUED,
                changed_by_member_id: actorStaff.staff_id,
                changed_by_agency_id: "MBBS_NET_CENTRAL_DESK",
                changed_by_name: actorStaff.full_name,
                timestamp: now,
                remarks: remarks || `Official ${normOfferType} offer letter issued by MBBS.net Central Admissions Desk.`
            }]
        });

        await newOffer.save();

        // Synchronize application status
        const prevAppStatus = appDoc.status;
        const targetAppStatus = normOfferType === OFFER_TYPE.CONDITIONAL
            ? APPLICATION_STATUS.CONDITIONAL_OFFER
            : APPLICATION_STATUS.OFFER_RECEIVED;

        appDoc.status = targetAppStatus;
        appDoc.status_history.push({
            previous_status: prevAppStatus,
            new_status: targetAppStatus,
            changed_by_member_id: actorStaff.staff_id,
            changed_by_agency_id: "MBBS_NET_CENTRAL_DESK",
            changed_by_name: actorStaff.full_name,
            timestamp: now,
            remarks: `Admission offer letter attached by MBBS.net Central Desk (Offer ID: ${offerId}).`
        });

        await appDoc.save();
        return newOffer.toObject();
    }
}

module.exports = new InternalOpsDeskService();

