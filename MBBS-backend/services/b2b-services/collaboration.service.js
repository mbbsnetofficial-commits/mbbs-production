"use strict";

const crypto = require("crypto");
const { AgencyCollaboration, COLLABORATION_STATUS } = require("../../model/b2b-models/AgencyCollaboration");
const { AgencyStudentLead } = require("../../model/b2b-models/AgencyStudentLead");
const { AgencyUniversityPartnership, PARTNERSHIP_VERIFICATION_STATUS, PARTNERSHIP_STATUS } = require("../../model/b2b-models/AgencyUniversityPartnership");
const { Agency, AGENCY_VERIFICATION_STATUS } = require("../../model/b2b-models/Agency");

class CollaborationService {
    /**
     * Create a new bilateral collaboration request (Agency A -> Agency B)
     */
    async createCollaborationRequest(sourceAgencyId, userMember, requestData) {
        const {
            processing_agency_id,
            student_lead_id,
            partnership_id,
            university_id,
            university_name,
            course_id,
            course_name,
            intake,
            application_scope,
            commercial_terms
        } = requestData;

        if (!processing_agency_id || !student_lead_id || !partnership_id || !university_id || !intake) {
            throw {
                statusCode: 400,
                message: "processing_agency_id, student_lead_id, partnership_id, university_id, and intake are required."
            };
        }

        // 1. Prevent agency collaborating with itself
        if (sourceAgencyId === processing_agency_id) {
            throw {
                statusCode: 400,
                message: "Invalid collaboration. An agency cannot initiate a collaboration request with itself."
            };
        }

        // 2. Validate source agency is verified
        const sourceAgency = await Agency.findOne({ agency_id: sourceAgencyId });
        if (!sourceAgency || sourceAgency.verification_status !== AGENCY_VERIFICATION_STATUS.VERIFIED) {
            throw {
                statusCode: 403,
                message: "Your agency must be fully verified before initiating collaboration requests."
            };
        }

        // 3. Verify student lead belongs to source agency
        const studentLead = await AgencyStudentLead.findOne({
            lead_id: student_lead_id,
            agency_id: sourceAgencyId
        });
        if (!studentLead) {
            throw {
                statusCode: 404,
                message: "Student lead not found in your agency portfolio."
            };
        }

        // Verify student representation consent is active
        if (!studentLead.student_consent || !studentLead.student_consent.is_consented) {
            throw {
                statusCode: 403,
                message: "Cannot initiate collaboration: Student lead has not provided representation consent or consent was revoked."
            };
        }

        // 4. Verify processing agency exists, is active and verified
        const processingAgency = await Agency.findOne({ agency_id: processing_agency_id });
        if (!processingAgency || processingAgency.verification_status !== AGENCY_VERIFICATION_STATUS.VERIFIED || processingAgency.status !== "active") {
            throw {
                statusCode: 400,
                message: "Target partner agency is not an active, verified university representative."
            };
        }

        // 5. Verify university partnership exists, belongs to processing agency, and is valid
        const partnership = await AgencyUniversityPartnership.findOne({
            partnership_id: partnership_id,
            agency_id: processing_agency_id
        });
        if (!partnership) {
            throw {
                statusCode: 404,
                message: "Specified university partnership does not belong to the target partner agency."
            };
        }

        const validity = partnership.checkValidity();
        if (!validity.is_valid) {
            throw {
                statusCode: 400,
                message: `Target partnership is currently not eligible for collaboration: ${validity.reason}`
            };
        }

        // 6. Check for duplicate pending/active collaboration for same student + university + intake
        const existingCollab = await AgencyCollaboration.findOne({
            source_agency_id: sourceAgencyId,
            student_lead_id: student_lead_id,
            university_id: university_id,
            intake: intake.trim(),
            status: { $in: [COLLABORATION_STATUS.REQUESTED, COLLABORATION_STATUS.UNDER_REVIEW, COLLABORATION_STATUS.NEGOTIATION, COLLABORATION_STATUS.AGREEMENT_PENDING, COLLABORATION_STATUS.ACCEPTED, COLLABORATION_STATUS.ACTIVE] }
        });
        if (existingCollab) {
            throw {
                statusCode: 409,
                message: `An active or pending collaboration already exists for this student and university intake (ID: ${existingCollab.collaboration_id}).`
            };
        }

        // 7. Validate commercial terms (percentages must sum to 100)
        const sourcePct = Number(commercial_terms?.source_agency_share_percentage) ?? 60;
        const processingPct = Number(commercial_terms?.processing_agency_share_percentage) ?? 40;
        if (sourcePct + processingPct !== 100) {
            throw {
                statusCode: 400,
                message: "Source agency share and processing agency share percentages must sum exactly to 100%."
            };
        }

        const collabId = `COL_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const newCollab = new AgencyCollaboration({
            collaboration_id: collabId,
            source_agency_id: sourceAgencyId,
            processing_agency_id: processing_agency_id,
            student_lead_id: student_lead_id,
            partnership_id: partnership_id,
            university_id: university_id,
            university_name: (university_name || partnership.university_name).trim(),
            course_id: course_id || partnership.course_id || null,
            course_name: (course_name || partnership.course_name || "MBBS / General Medicine (MD)").trim(),
            intake: intake.trim(),
            application_scope: {
                responsibilities_source_agency: Array.isArray(application_scope?.responsibilities_source_agency) && application_scope.responsibilities_source_agency.length > 0
                    ? application_scope.responsibilities_source_agency
                    : ["Student counseling", "Document collection", "Visa documentation support"],
                responsibilities_processing_agency: Array.isArray(application_scope?.responsibilities_processing_agency) && application_scope.responsibilities_processing_agency.length > 0
                    ? application_scope.responsibilities_processing_agency
                    : ["Direct university liaison", "Application submission", "Securing offer letter & fee invoice"],
                special_instructions: (application_scope?.special_instructions || "").trim()
            },
            commercial_terms: {
                total_expected_commission_usd: Number(commercial_terms?.total_expected_commission_usd) || 0,
                source_agency_share_percentage: sourcePct,
                processing_agency_share_percentage: processingPct,
                service_fee_usd: Number(commercial_terms?.service_fee_usd) || 0,
                payment_milestone: commercial_terms?.payment_milestone || "ON_ENROLMENT"
            },
            status: COLLABORATION_STATUS.REQUESTED,
            agreement_acceptance: {
                source_agency_accepted: true,
                source_agency_accepted_at: new Date(),
                source_agency_accepted_by: userMember.full_name || "Agency Owner",
                processing_agency_accepted: false,
                processing_agency_accepted_at: null,
                processing_agency_accepted_by: null
            },
            student_consent_verified: true,
            timeline: [{
                action: "REQUEST_CREATED",
                performed_by_agency_id: sourceAgencyId,
                performed_by_member_id: String(userMember._id),
                performed_by_name: userMember.full_name || "Agency Team",
                timestamp: new Date(),
                notes: `Collaboration request initiated by ${sourceAgency.brand_name} for ${studentLead.first_name} ${studentLead.last_name}.`
            }]
        });

        await newCollab.save();
        return newCollab.toObject();
    }

    /**
     * List collaborations with incoming/outgoing filtering and pagination
     */
    async listCollaborations(agencyId, direction = "all", query = {}) {
        const filter = {};

        if (direction === "incoming") {
            filter.processing_agency_id = agencyId;
        } else if (direction === "outgoing") {
            filter.source_agency_id = agencyId;
        } else {
            filter.$or = [
                { source_agency_id: agencyId },
                { processing_agency_id: agencyId }
            ];
        }

        if (query.status) {
            filter.status = query.status;
        }
        if (query.university_id) {
            filter.university_id = query.university_id;
        }

        const page = Math.max(1, parseInt(query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [collaborations, total] = await Promise.all([
            AgencyCollaboration.find(filter)
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            AgencyCollaboration.countDocuments(filter)
        ]);

        return {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1,
            collaborations
        };
    }

    /**
     * Get single collaboration details with cross-agency access enforcement
     */
    async getCollaborationById(collaborationId, agencyId) {
        const collab = await AgencyCollaboration.findOne({ collaboration_id: collaborationId });
        if (!collab) {
            throw { statusCode: 404, message: "Collaboration request not found." };
        }

        // Cross-agency data isolation: caller must be source agency or processing agency
        if (collab.source_agency_id !== agencyId && collab.processing_agency_id !== agencyId) {
            throw {
                statusCode: 403,
                message: "Access denied. Your agency is not a party to this collaboration agreement."
            };
        }

        const collabObj = collab.toObject();

        // Attach student lead summary
        const studentLead = await AgencyStudentLead.findOne({ lead_id: collab.student_lead_id });
        if (studentLead) {
            collabObj.student = {
                lead_id: studentLead.lead_id,
                first_name: studentLead.first_name,
                last_name: studentLead.last_name,
                nationality: studentLead.nationality,
                academic_profile: studentLead.academic_profile,
                target_preferences: studentLead.target_preferences
            };
        }

        return collabObj;
    }

    /**
     * Propose counter commercial terms (Bilateral Negotiation)
     */
    async proposeCounterCommercials(collaborationId, agencyId, userMember, counterData) {
        const collab = await AgencyCollaboration.findOne({ collaboration_id: collaborationId });
        if (!collab) {
            throw { statusCode: 404, message: "Collaboration request not found." };
        }

        if (collab.source_agency_id !== agencyId && collab.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        const allowedStatuses = [
            COLLABORATION_STATUS.REQUESTED,
            COLLABORATION_STATUS.UNDER_REVIEW,
            COLLABORATION_STATUS.NEGOTIATION,
            COLLABORATION_STATUS.AGREEMENT_PENDING
        ];
        if (!allowedStatuses.includes(collab.status)) {
            throw {
                statusCode: 400,
                message: `Commercial terms cannot be renegotiated while collaboration is in '${collab.status}' status.`
            };
        }

        const sourcePct = Number(counterData.source_agency_share_percentage);
        const processingPct = Number(counterData.processing_agency_share_percentage);
        if (isNaN(sourcePct) || isNaN(processingPct) || sourcePct + processingPct !== 100) {
            throw {
                statusCode: 400,
                message: "Counter proposed shares must be valid numbers summing to exactly 100%."
            };
        }

        // Push to counter proposals history
        collab.counter_proposals.push({
            proposed_by_agency_id: agencyId,
            source_agency_share_percentage: sourcePct,
            processing_agency_share_percentage: processingPct,
            service_fee_usd: Number(counterData.service_fee_usd) || collab.commercial_terms.service_fee_usd,
            notes: (counterData.notes || "").trim(),
            proposed_at: new Date()
        });

        // Update current commercial terms
        collab.commercial_terms.source_agency_share_percentage = sourcePct;
        collab.commercial_terms.processing_agency_share_percentage = processingPct;
        if (counterData.service_fee_usd !== undefined) {
            collab.commercial_terms.service_fee_usd = Number(counterData.service_fee_usd);
        }

        collab.status = COLLABORATION_STATUS.NEGOTIATION;

        // Proposer accepts, counterparty must accept
        if (agencyId === collab.source_agency_id) {
            collab.agreement_acceptance.source_agency_accepted = true;
            collab.agreement_acceptance.source_agency_accepted_at = new Date();
            collab.agreement_acceptance.source_agency_accepted_by = userMember.full_name;
            collab.agreement_acceptance.processing_agency_accepted = false;
        } else {
            collab.agreement_acceptance.processing_agency_accepted = true;
            collab.agreement_acceptance.processing_agency_accepted_at = new Date();
            collab.agreement_acceptance.processing_agency_accepted_by = userMember.full_name;
            collab.agreement_acceptance.source_agency_accepted = false;
        }

        collab.timeline.push({
            action: "COUNTER_PROPOSAL_SUBMITTED",
            performed_by_agency_id: agencyId,
            performed_by_member_id: String(userMember._id),
            performed_by_name: userMember.full_name,
            timestamp: new Date(),
            notes: `Counter proposal: ${sourcePct}% (Source) / ${processingPct}% (Processing). ${counterData.notes || ""}`.trim()
        });

        await collab.save();
        return collab.toObject();
    }

    /**
     * Accept collaboration agreement (When both accept, status -> active)
     */
    async acceptCollaboration(collaborationId, agencyId, userMember) {
        const collab = await AgencyCollaboration.findOne({ collaboration_id: collaborationId });
        if (!collab) {
            throw { statusCode: 404, message: "Collaboration request not found." };
        }

        if (collab.source_agency_id !== agencyId && collab.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        if (collab.status === COLLABORATION_STATUS.ACTIVE) {
            return collab.toObject();
        }

        if ([COLLABORATION_STATUS.REJECTED, COLLABORATION_STATUS.CANCELLED].includes(collab.status)) {
            throw {
                statusCode: 400,
                message: `Cannot accept a collaboration that is currently ${collab.status}.`
            };
        }

        const now = new Date();

        if (agencyId === collab.processing_agency_id) {
            collab.agreement_acceptance.processing_agency_accepted = true;
            collab.agreement_acceptance.processing_agency_accepted_at = now;
            collab.agreement_acceptance.processing_agency_accepted_by = userMember.full_name || "Agency Team";
        } else if (agencyId === collab.source_agency_id) {
            collab.agreement_acceptance.source_agency_accepted = true;
            collab.agreement_acceptance.source_agency_accepted_at = now;
            collab.agreement_acceptance.source_agency_accepted_by = userMember.full_name || "Agency Team";
        }

        // Check if both parties have accepted
        if (collab.agreement_acceptance.source_agency_accepted && collab.agreement_acceptance.processing_agency_accepted) {
            collab.status = COLLABORATION_STATUS.ACTIVE;
            collab.timeline.push({
                action: "COLLABORATION_ACTIVATED",
                performed_by_agency_id: agencyId,
                performed_by_member_id: String(userMember._id),
                performed_by_name: userMember.full_name,
                timestamp: now,
                notes: "Both agencies have formally accepted terms. Collaboration is now ACTIVE for university application processing."
            });
        } else {
            collab.status = COLLABORATION_STATUS.AGREEMENT_PENDING;
            collab.timeline.push({
                action: "AGREEMENT_ACCEPTED_BY_PARTY",
                performed_by_agency_id: agencyId,
                performed_by_member_id: String(userMember._id),
                performed_by_name: userMember.full_name,
                timestamp: now,
                notes: `Terms accepted by ${agencyId}. Awaiting final confirmation from partner agency.`
            });
        }

        await collab.save();
        return collab.toObject();
    }

    /**
     * Reject collaboration request (Processing Agency B)
     */
    async rejectCollaboration(collaborationId, agencyId, userMember, reason) {
        if (!reason || !reason.trim()) {
            throw { statusCode: 400, message: "Rejection reason is required." };
        }

        const collab = await AgencyCollaboration.findOne({ collaboration_id: collaborationId });
        if (!collab) {
            throw { statusCode: 404, message: "Collaboration request not found." };
        }

        if (collab.processing_agency_id !== agencyId) {
            throw {
                statusCode: 403,
                message: "Only the designated university partner agency can reject incoming collaboration requests."
            };
        }

        collab.status = COLLABORATION_STATUS.REJECTED;
        collab.rejection_reason = reason.trim();
        collab.timeline.push({
            action: "REQUEST_REJECTED",
            performed_by_agency_id: agencyId,
            performed_by_member_id: String(userMember._id),
            performed_by_name: userMember.full_name,
            timestamp: new Date(),
            notes: `Rejected by partner agency: ${reason.trim()}`
        });

        await collab.save();
        return collab.toObject();
    }

    /**
     * Cancel collaboration request (Source Agency A)
     */
    async cancelCollaboration(collaborationId, agencyId, userMember, reason) {
        const collab = await AgencyCollaboration.findOne({ collaboration_id: collaborationId });
        if (!collab) {
            throw { statusCode: 404, message: "Collaboration request not found." };
        }

        if (collab.source_agency_id !== agencyId) {
            throw {
                statusCode: 403,
                message: "Only the lead-owning source agency can cancel this collaboration request."
            };
        }

        if ([COLLABORATION_STATUS.COMPLETED, COLLABORATION_STATUS.CANCELLED].includes(collab.status)) {
            throw {
                statusCode: 400,
                message: `Collaboration is already ${collab.status}.`
            };
        }

        collab.status = COLLABORATION_STATUS.CANCELLED;
        collab.cancellation_reason = (reason || "Cancelled by source agency").trim();
        collab.timeline.push({
            action: "REQUEST_CANCELLED",
            performed_by_agency_id: agencyId,
            performed_by_member_id: String(userMember._id),
            performed_by_name: userMember.full_name,
            timestamp: new Date(),
            notes: `Cancelled by source agency. ${reason || ""}`.trim()
        });

        await collab.save();
        return collab.toObject();
    }

    /**
     * Complete collaboration lifecycle (Requires fulfilment of agreed processing responsibilities)
     * Keeps application completion, collaboration completion, and commission settlement distinct.
     */
    async completeCollaboration(collaborationId, agencyId, userMember, completionData = {}) {
        const collab = await AgencyCollaboration.findOne({ collaboration_id: collaborationId });
        if (!collab) {
            throw { statusCode: 404, message: "Collaboration agreement not found." };
        }

        if (collab.source_agency_id !== agencyId && collab.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied. Your agency is not a party to this agreement." };
        }

        if (collab.status === COLLABORATION_STATUS.COMPLETED) {
            return collab.toObject();
        }

        if (collab.status !== COLLABORATION_STATUS.ACTIVE) {
            throw {
                statusCode: 400,
                message: `Cannot complete collaboration in status '${collab.status}'. Collaboration must be active.`
            };
        }

        // Verify that application exists and reached a valid processing milestone
        const { Application, APPLICATION_STATUS } = require("../../model/b2b-models/Application");
        const appDoc = await Application.findOne({ collaboration_id: collaborationId });
        if (!appDoc) {
            throw {
                statusCode: 400,
                message: "Cannot complete collaboration: No university application is associated with this agreement."
            };
        }

        const validCompletionStatuses = [
            APPLICATION_STATUS.SUBMITTED,
            APPLICATION_STATUS.UNIVERSITY_ACKNOWLEDGED,
            APPLICATION_STATUS.UNDER_UNIVERSITY_REVIEW,
            APPLICATION_STATUS.CONDITIONAL_OFFER,
            APPLICATION_STATUS.OFFER_RECEIVED,
            APPLICATION_STATUS.OFFER_ACCEPTED,
            APPLICATION_STATUS.PAYMENT_COMPLETED,
            APPLICATION_STATUS.ADMISSION_CONFIRMED,
            APPLICATION_STATUS.REJECTED
        ];
        if (!validCompletionStatuses.includes(appDoc.status)) {
            throw {
                statusCode: 400,
                message: `Cannot complete collaboration: Associated application is currently in '${appDoc.status}'. Agreed university processing responsibilities are not yet fulfilled.`
            };
        }

        const now = new Date();
        const prevStatus = collab.status;

        collab.status = COLLABORATION_STATUS.COMPLETED;
        collab.timeline.push({
            action: "COLLABORATION_COMPLETED",
            performed_by_agency_id: agencyId,
            performed_by_member_id: String(userMember._id),
            performed_by_name: userMember.full_name || "Agency Team",
            timestamp: now,
            notes: (completionData.notes || "Agreed university application processing responsibilities fulfilled. Collaboration lifecycle closed.").trim()
        });

        await collab.save();
        return collab.toObject();
    }
}

module.exports = new CollaborationService();

