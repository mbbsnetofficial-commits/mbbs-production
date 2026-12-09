"use strict";

const crypto = require("crypto");
const mongoose = require("mongoose");
const { ApplicationOffer, OFFER_TYPE, OFFER_STATUS } = require("../../model/b2b-models/ApplicationOffer");
const { Application, APPLICATION_STATUS } = require("../../model/b2b-models/Application");
const { AgencyStudentLead } = require("../../model/b2b-models/AgencyStudentLead");
const { AgencyCollaboration, COLLABORATION_STATUS } = require("../../model/b2b-models/AgencyCollaboration");
const { Agency } = require("../../model/b2b-models/Agency");
const { AGENCY_ROLES } = require("../../model/b2b-models/AgencyMember");

class OfferService {
    /**
     * Issue an official admission offer letter for an application
     */
    async issueOffer(agencyId, userMember, offerData) {
        const {
            application_id,
            offer_type,
            conditions,
            financials,
            offer_letter,
            remarks
        } = offerData;

        if (!application_id) {
            throw { statusCode: 400, message: "application_id is required." };
        }
        if (!offer_letter || !offer_letter.file_url || !offer_letter.expiry_date) {
            throw { statusCode: 400, message: "offer_letter.file_url and offer_letter.expiry_date are required." };
        }
        if (!financials || financials.annual_tuition_fee === undefined) {
            throw { statusCode: 400, message: "financials.annual_tuition_fee is required." };
        }

        const appDoc = await Application.findOne({ application_id });
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps) {
            // Processing agency or authorized partner check
            if (appDoc.processing_agency_id !== agencyId && appDoc.source_agency_id !== agencyId) {
                throw { statusCode: 403, message: "Access denied. Your agency is not authorized for this application." };
            }

            // If there is an active collaboration, only the designated processing agency can issue the university offer
            if (appDoc.collaboration_id && appDoc.processing_agency_id !== agencyId) {
                throw {
                    statusCode: 403,
                    message: "Only the designated university processing agency can issue official university offers."
                };
            }
        }

        const normOfferType = offer_type === OFFER_TYPE.UNCONDITIONAL ? OFFER_TYPE.UNCONDITIONAL : OFFER_TYPE.CONDITIONAL;

        // Condition items formatting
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
            source_agency_id: appDoc.source_agency_id,
            agency_id: appDoc.agency_id || appDoc.source_agency_id,
            processing_agency_id: appDoc.processing_agency_id,
            issued_by_type: isInternalOps ? "INTERNAL_DESK" : "AGENCY_DESK",
            issued_by_officer_id: isInternalOps ? (userMember.staff_id || "INTERNAL_DESK") : null,
            issued_by_officer_name: isInternalOps ? (userMember.full_name || "MBBS.net Admissions Officer") : null,
            collaboration_id: appDoc.collaboration_id,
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
                total_course_fee: Number(financials.total_course_fee) || Number(financials.annual_tuition_fee) * 6,
                deposit_required: Boolean(financials.deposit_required),
                deposit_amount: Number(financials.deposit_amount) || 0,
                deposit_currency: financials.deposit_currency || "USD",
                deposit_deadline: financials.deposit_deadline ? new Date(financials.deposit_deadline) : null,
                deposit_paid: false,
                scholarship_granted: Boolean(financials.scholarship_granted),
                scholarship_amount: Number(financials.scholarship_amount) || 0,
                scholarship_notes: (financials.scholarship_notes || "").trim()
            },
            offer_letter: {
                file_url: offer_letter.file_url.trim(),
                file_name: (offer_letter.file_name || "offer_letter.pdf").trim(),
                issued_date: offer_letter.issued_date ? new Date(offer_letter.issued_date) : now,
                expiry_date: new Date(offer_letter.expiry_date)
            },
            student_acceptance: {
                status: "pending",
                accepted_at: null,
                signed_offer_url: null,
                rejection_reason: null,
                actioned_by_name: null
            },
            status: OFFER_STATUS.ISSUED,
            status_history: [{
                previous_status: null,
                new_status: OFFER_STATUS.ISSUED,
                changed_by_member_id: String(userMember._id),
                changed_by_agency_id: agencyId,
                changed_by_name: userMember.full_name || "Admissions Officer",
                timestamp: now,
                remarks: remarks || `Official ${normOfferType} offer letter issued by university admissions.`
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
            changed_by_member_id: String(userMember._id),
            changed_by_agency_id: agencyId,
            changed_by_name: userMember.full_name || "Admissions Officer",
            timestamp: now,
            remarks: `Admission offer letter issued (Offer ID: ${offerId}, Type: ${normOfferType}).`
        });

        await appDoc.save();

        return newOffer.toObject();
    }

    /**
     * List offers with agency multi-tenancy and counsellor scoping
     */
    async listOffers(agencyId, userMember, query = {}) {
        const filter = {};

        // Caseload scoping for counsellors
        if (userMember.role === AGENCY_ROLES.COUNSELOR) {
            // Find student leads assigned to this counsellor
            const assignedLeads = await AgencyStudentLead.find({
                agency_id: agencyId,
                assigned_counsellor_id: String(userMember._id)
            }).select("lead_id").lean();

            const leadIds = assignedLeads.map(l => l.lead_id);
            filter.student_lead_id = { $in: leadIds };
            filter.$or = [{ source_agency_id: agencyId }, { processing_agency_id: agencyId }];
        } else {
            filter.$or = [{ source_agency_id: agencyId }, { processing_agency_id: agencyId }];
        }

        if (query.application_id) filter.application_id = query.application_id;
        if (query.status) filter.status = query.status;
        if (query.offer_type) filter.offer_type = query.offer_type;
        if (query.student_lead_id) filter.student_lead_id = query.student_lead_id;

        const page = Math.max(1, parseInt(query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [offers, total] = await Promise.all([
            ApplicationOffer.find(filter)
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            ApplicationOffer.countDocuments(filter)
        ]);

        return {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1,
            offers
        };
    }

    /**
     * Get single offer details
     */
    async getOfferById(offerId, agencyId, userMember) {
        const offer = await ApplicationOffer.findOne({ offer_id: offerId });
        if (!offer) {
            throw { statusCode: 404, message: "Offer not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && offer.source_agency_id !== agencyId && offer.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied. Your agency is not authorized for this offer." };
        }

        if (!isInternalOps && userMember.role === AGENCY_ROLES.COUNSELOR) {
            const lead = await AgencyStudentLead.findOne({ lead_id: offer.student_lead_id });
            if (lead && lead.assigned_counsellor_id !== String(userMember._id)) {
                throw { statusCode: 403, message: "Access denied. This offer's student is assigned to another counsellor." };
            }
        }

        return offer.toObject();
    }

    /**
     * Update/fulfill academic condition status
     */
    async updateConditionStatus(offerId, agencyId, userMember, conditionId, updateData) {
        const offer = await ApplicationOffer.findOne({ offer_id: offerId });
        if (!offer) {
            throw { statusCode: 404, message: "Offer not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && offer.source_agency_id !== agencyId && offer.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        const condition = offer.conditions.find(c => c.condition_id === conditionId);
        if (!condition) {
            throw { statusCode: 404, message: `Condition '${conditionId}' not found in this offer.` };
        }

        if (updateData.is_met !== undefined) {
            condition.is_met = Boolean(updateData.is_met);
            condition.met_at = condition.is_met ? new Date() : null;
            condition.verified_by = userMember.full_name || "Agency Counsellor";
        }
        if (updateData.proof_url) {
            condition.proof_url = updateData.proof_url.trim();
        }

        // Check if all conditions are fulfilled
        const allConditionsMet = offer.conditions.every(c => c.is_met);

        offer.status_history.push({
            previous_status: offer.status,
            new_status: offer.status,
            changed_by_member_id: String(userMember._id),
            changed_by_agency_id: agencyId,
            changed_by_name: userMember.full_name,
            timestamp: new Date(),
            remarks: `Condition '${conditionId}' updated (is_met: ${condition.is_met}). All conditions satisfied: ${allConditionsMet}.`
        });

        await offer.save();
        return offer.toObject();
    }

    /**
     * Student accepts admission offer (actioned by lead-owning source agency)
     */
    async acceptOffer(offerId, agencyId, userMember, acceptanceData = {}) {
        const offer = await ApplicationOffer.findOne({ offer_id: offerId });
        if (!offer) {
            throw { statusCode: 404, message: "Offer not found." };
        }

        // Lead ownership protection: Only Agency A (source agency) can record student acceptance
        if (offer.source_agency_id !== agencyId) {
            throw {
                statusCode: 403,
                message: "Only the lead-owning source agency can record student offer acceptance on behalf of the student."
            };
        }

        if (offer.status !== OFFER_STATUS.ISSUED) {
            throw {
                statusCode: 400,
                message: `Cannot accept offer. Current status is '${offer.status}'.`
            };
        }

        const now = new Date();
        const prevOfferStatus = offer.status;

        offer.status = OFFER_STATUS.ACCEPTED;
        offer.student_acceptance = {
            status: "accepted",
            accepted_at: now,
            signed_offer_url: acceptanceData.signed_offer_url ? acceptanceData.signed_offer_url.trim() : null,
            rejection_reason: null,
            actioned_by_name: userMember.full_name || "Student / Counsellor"
        };

        offer.status_history.push({
            previous_status: prevOfferStatus,
            new_status: OFFER_STATUS.ACCEPTED,
            changed_by_member_id: String(userMember._id),
            changed_by_agency_id: agencyId,
            changed_by_name: userMember.full_name,
            timestamp: now,
            remarks: acceptanceData.remarks || "Student formally accepted admission offer."
        });

        await offer.save();

        // Sync application status -> offer_accepted
        const appDoc = await Application.findOne({ application_id: offer.application_id });
        if (appDoc) {
            const prevAppStatus = appDoc.status;
            appDoc.status = APPLICATION_STATUS.OFFER_ACCEPTED;
            appDoc.status_history.push({
                previous_status: prevAppStatus,
                new_status: APPLICATION_STATUS.OFFER_ACCEPTED,
                changed_by_member_id: String(userMember._id),
                changed_by_agency_id: agencyId,
                changed_by_name: userMember.full_name,
                timestamp: now,
                remarks: `Student accepted offer ${offer.offer_id}. Application advanced to offer_accepted.`
            });
            await appDoc.save();
        }

        return offer.toObject();
    }

    /**
     * Student rejects admission offer
     */
    async rejectOffer(offerId, agencyId, userMember, { rejection_reason }) {
        if (!rejection_reason || !rejection_reason.trim()) {
            throw { statusCode: 400, message: "rejection_reason is required." };
        }

        const offer = await ApplicationOffer.findOne({ offer_id: offerId });
        if (!offer) {
            throw { statusCode: 404, message: "Offer not found." };
        }

        if (offer.source_agency_id !== agencyId) {
            throw {
                statusCode: 403,
                message: "Only the lead-owning source agency can record student offer rejection."
            };
        }

        if (offer.status !== OFFER_STATUS.ISSUED) {
            throw {
                statusCode: 400,
                message: `Cannot reject offer. Current status is '${offer.status}'.`
            };
        }

        const now = new Date();
        const prevOfferStatus = offer.status;

        offer.status = OFFER_STATUS.REJECTED;
        offer.student_acceptance = {
            status: "rejected",
            accepted_at: now,
            signed_offer_url: null,
            rejection_reason: rejection_reason.trim(),
            actioned_by_name: userMember.full_name || "Student / Counsellor"
        };

        offer.status_history.push({
            previous_status: prevOfferStatus,
            new_status: OFFER_STATUS.REJECTED,
            changed_by_member_id: String(userMember._id),
            changed_by_agency_id: agencyId,
            changed_by_name: userMember.full_name,
            timestamp: now,
            remarks: `Offer rejected by student: ${rejection_reason.trim()}`
        });

        await offer.save();
        return offer.toObject();
    }

    /**
     * Record tuition deposit payment
     */
    async recordDepositPayment(offerId, agencyId, userMember, paymentData = {}) {
        const { payment_reference, deposit_amount, remarks } = paymentData;

        if (!payment_reference) {
            throw { statusCode: 400, message: "payment_reference is required." };
        }

        const offer = await ApplicationOffer.findOne({ offer_id: offerId });
        if (!offer) {
            throw { statusCode: 404, message: "Offer not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && offer.source_agency_id !== agencyId && offer.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        const now = new Date();
        offer.financials.deposit_paid = true;
        offer.financials.deposit_paid_at = now;
        offer.financials.deposit_payment_reference = payment_reference.trim();
        if (deposit_amount) {
            offer.financials.deposit_amount = Number(deposit_amount);
        }

        offer.status_history.push({
            previous_status: offer.status,
            new_status: offer.status,
            changed_by_member_id: String(userMember._id),
            changed_by_agency_id: agencyId,
            changed_by_name: userMember.full_name,
            timestamp: now,
            remarks: remarks || `Deposit payment verified with reference ${payment_reference}.`
        });

        await offer.save();

        // Synchronize application status -> payment_completed
        const appDoc = await Application.findOne({ application_id: offer.application_id });
        if (appDoc) {
            const prevAppStatus = appDoc.status;
            appDoc.status = APPLICATION_STATUS.PAYMENT_COMPLETED;
            appDoc.status_history.push({
                previous_status: prevAppStatus,
                new_status: APPLICATION_STATUS.PAYMENT_COMPLETED,
                changed_by_member_id: String(userMember._id),
                changed_by_agency_id: agencyId,
                changed_by_name: userMember.full_name,
                timestamp: now,
                remarks: `Deposit payment received (Ref: ${payment_reference}). Status -> payment_completed.`
            });
            await appDoc.save();
        }

        return offer.toObject();
    }

    /**
     * Final admission confirmation (once deposit and enrollment requirements are met)
     */
    async confirmAdmission(offerId, agencyId, userMember, confirmationData = {}) {
        const offer = await ApplicationOffer.findOne({ offer_id: offerId });
        if (!offer) {
            throw { statusCode: 404, message: "Offer not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && offer.source_agency_id !== agencyId && offer.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        if (offer.status !== OFFER_STATUS.ACCEPTED && offer.status !== OFFER_STATUS.ISSUED) {
            throw {
                statusCode: 400,
                message: `Cannot confirm admission for offer in status '${offer.status}'. Offer must be accepted first.`
            };
        }

        const now = new Date();
        const prevOfferStatus = offer.status;

        offer.status = OFFER_STATUS.CONFIRMED;
        offer.status_history.push({
            previous_status: prevOfferStatus,
            new_status: OFFER_STATUS.CONFIRMED,
            changed_by_member_id: String(userMember._id),
            changed_by_agency_id: agencyId,
            changed_by_name: userMember.full_name,
            timestamp: now,
            remarks: confirmationData.remarks || "University admission confirmed."
        });

        await offer.save();

        // Advance application to admission_confirmed
        const appDoc = await Application.findOne({ application_id: offer.application_id });
        if (appDoc) {
            const prevAppStatus = appDoc.status;
            appDoc.status = APPLICATION_STATUS.ADMISSION_CONFIRMED;
            appDoc.status_history.push({
                previous_status: prevAppStatus,
                new_status: APPLICATION_STATUS.ADMISSION_CONFIRMED,
                changed_by_member_id: String(userMember._id),
                changed_by_agency_id: agencyId,
                changed_by_name: userMember.full_name,
                timestamp: now,
                remarks: confirmationData.remarks || `University admission officially confirmed for offer ${offer.offer_id}.`
            });
            await appDoc.save();
        }

        return offer.toObject();
    }
}

module.exports = new OfferService();

