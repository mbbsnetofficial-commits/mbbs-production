"use strict";

const crypto = require("crypto");
const mongoose = require("mongoose");
const { Application, APPLICATION_STATUS } = require("../../model/b2b-models/Application");
const { ApplicationComment, COMMENT_VISIBILITY } = require("../../model/b2b-models/ApplicationComment");
const { AgencyStudentLead } = require("../../model/b2b-models/AgencyStudentLead");
const { AgencyCollaboration, COLLABORATION_STATUS } = require("../../model/b2b-models/AgencyCollaboration");
const { AgencyUniversityPartnership } = require("../../model/b2b-models/AgencyUniversityPartnership");
const { Agency } = require("../../model/b2b-models/Agency");
const { cseConnection } = require("../../config/database");

const DEFAULT_MBBS_CHECKLIST = [
    { document_type: "PASSPORT", title: "Original Passport (Min 2 Years Validity)", is_required: true },
    { document_type: "10TH_MARKSHEET", title: "10th Grade Marksheet / Certificate", is_required: true },
    { document_type: "12TH_PCB_MARKSHEET", title: "12th Grade Marksheet (Physics, Chemistry, Biology)", is_required: true },
    { document_type: "NEET_SCORECARD", title: "NEET UG Scorecard (Qualified Status)", is_required: true },
    { document_type: "PASSPORT_SIZE_PHOTO", title: "White Background Passport Size Photograph", is_required: true },
    { document_type: "BIRTH_CERTIFICATE", title: "Government Issued Birth Certificate", is_required: false },
    { document_type: "MEDICAL_FITNESS_CERTIFICATE", title: "Medical Fitness Certificate & Blood Group Report", is_required: false }
];

class ApplicationService {
    /**
     * Create a new student university application
     */
    async createApplication(sourceAgencyId, userMember, appData) {
        const {
            student_lead_id,
            university_id,
            intake,
            course_id,
            course_name,
            degree_type,
            collaboration_id
        } = appData;

        if (!student_lead_id || !university_id || !intake) {
            throw {
                statusCode: 400,
                message: "student_lead_id, university_id, and intake are required."
            };
        }

        // 1. Verify student lead belongs to source agency
        const studentLead = await AgencyStudentLead.findOne({
            lead_id: student_lead_id,
            agency_id: sourceAgencyId
        });
        if (!studentLead) {
            throw { statusCode: 404, message: "Student lead not found in your agency." };
        }

        if (!studentLead.student_consent || !studentLead.student_consent.is_consented) {
            throw {
                statusCode: 403,
                message: "Cannot create application: Student representation consent is missing or revoked."
            };
        }

        // 2. Resolve University from CSE.universities
        const univ = await cseConnection.collection("universities").findOne({
            $or: [
                { _id: university_id },
                { slug: university_id },
                ...(mongoose.Types.ObjectId.isValid(university_id) ? [{ _id: new mongoose.Types.ObjectId(university_id) }] : [])
            ]
        });
        const universityName = univ ? (univ.name || univ.title) : (appData.university_name || "Medical University");
        const countryName = univ?.locations?.[0]?.state || "International";

        // 3. Determine processing agency & collaboration
        let processingAgencyId = "MBBS_NET_CENTRAL_DESK";
        let verifiedCollabId = null;

        if (collaboration_id) {
            const collab = await AgencyCollaboration.findOne({
                collaboration_id: collaboration_id,
                source_agency_id: sourceAgencyId,
                student_lead_id: student_lead_id,
                status: COLLABORATION_STATUS.ACTIVE
            });
            if (!collab) {
                throw {
                    statusCode: 400,
                    message: "Specified collaboration is not active or does not match this student."
                };
            }
            if (String(collab.university_id) !== String(univ ? univ._id : university_id)) {
                throw {
                    statusCode: 400,
                    message: "Application university does not match authorized collaboration agreement."
                };
            }
            processingAgencyId = collab.processing_agency_id;
            verifiedCollabId = collab.collaboration_id;
        } else {
            // Direct Hub-and-Spoke intake: MBBS.net Central Desk acts as sole fulfillment partner
            processingAgencyId = "MBBS_NET_CENTRAL_DESK";
        }

        const applicationId = `APP_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const newApp = new Application({
            application_id: applicationId,
            student_lead_id: student_lead_id,
            agency_id: sourceAgencyId,
            source_agency_id: sourceAgencyId,
            processing_desk: "MBBS_NET_CENTRAL_DESK",
            processing_agency_id: processingAgencyId,
            collaboration_id: verifiedCollabId,
            counsellor_id: studentLead.assigned_counsellor_id || String(userMember._id),
            university_id: String(univ ? univ._id : university_id),
            university_name: universityName,
            country: countryName,
            course_id: course_id || null,
            course_name: (course_name || "MBBS / General Medicine (MD)").trim(),
            degree_type: (degree_type || "MBBS").trim(),
            intake: intake.trim(),
            status: APPLICATION_STATUS.DOCUMENTS_PENDING,
            internal_assignment: {
                priority: appData.priority || "standard"
            },
            dispatch_details: {},
            submission_details: {},
            document_checklist: DEFAULT_MBBS_CHECKLIST.map(doc => ({
                document_type: doc.document_type,
                title: doc.title,
                is_required: doc.is_required,
                is_uploaded: false,
                verification_status: "pending"
            })),
            status_history: [{
                previous_status: null,
                new_status: APPLICATION_STATUS.DOCUMENTS_PENDING,
                changed_by_member_id: String(userMember._id),
                changed_by_agency_id: sourceAgencyId,
                changed_by_name: userMember.full_name || "Agency Counsellor",
                timestamp: new Date(),
                remarks: "Application initialized; awaiting student document checklist uploads."
            }],
            financials: {
                annual_tuition_fee_usd: Number(appData.annual_tuition_fee_usd) || 0,
                application_fee_usd: Number(appData.application_fee_usd) || 0
            }
        });

        await newApp.save();
        return newApp.toObject();
    }

    /**
     * List applications with counsellor and agency role scoping
     */
    async listApplications(agencyId, userMember, query = {}) {
        const filter = {};

        // Role-based access control:
        // A Counsellor can ONLY view applications for students in their assigned caseload
        if (userMember.role === "AGENCY_COUNSELOR") {
            filter.counsellor_id = String(userMember._id);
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
        if (query.student_lead_id) {
            filter.student_lead_id = query.student_lead_id;
        }

        const page = Math.max(1, parseInt(query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [applications, total] = await Promise.all([
            Application.find(filter)
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Application.countDocuments(filter)
        ]);

        return {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1,
            applications
        };
    }

    /**
     * Get single application details with student dossier summary
     */
    async getApplicationById(applicationId, agencyId, userMember) {
        const appDoc = await Application.findOne({ application_id: applicationId });
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        // Cross-agency access check
        if (!isInternalOps && appDoc.source_agency_id !== agencyId && appDoc.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied. Your agency is not authorized for this application." };
        }

        // Counsellor check
        if (!isInternalOps && userMember.role === "AGENCY_COUNSELOR" && appDoc.counsellor_id !== String(userMember._id)) {
            throw { statusCode: 403, message: "Access denied. This application is assigned to a different counsellor." };
        }

        const appObj = appDoc.toObject();

        // Attach student lead dossier
        const studentLead = await AgencyStudentLead.findOne({ lead_id: appDoc.student_lead_id }).lean();
        if (studentLead) {
            appObj.student = {
                lead_id: studentLead.lead_id,
                first_name: studentLead.first_name,
                last_name: studentLead.last_name,
                email: studentLead.email,
                phone: studentLead.phone,
                nationality: studentLead.nationality,
                academic_profile: studentLead.academic_profile
            };
        }

        return appObj;
    }

    /**
     * Upload an academic/KYC document to the checklist
     */
    async uploadChecklistDocument(applicationId, agencyId, userMember, { document_type, file_url, file_name }) {
        if (!document_type || !file_url) {
            throw { statusCode: 400, message: "document_type and file_url are required." };
        }

        const appDoc = await Application.findOne({ application_id: applicationId });
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && appDoc.source_agency_id !== agencyId && appDoc.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        // Find or create document entry in checklist
        let item = appDoc.document_checklist.find(d => d.document_type === document_type);
        if (!item) {
            appDoc.document_checklist.push({
                document_type,
                title: document_type.replace(/_/g, " "),
                is_required: false,
                is_uploaded: true,
                file_url: file_url.trim(),
                file_name: file_name ? file_name.trim() : "",
                uploaded_at: new Date(),
                verification_status: "pending"
            });
        } else {
            item.is_uploaded = true;
            item.file_url = file_url.trim();
            item.file_name = file_name ? file_name.trim() : "";
            item.uploaded_at = new Date();
            item.verification_status = "pending";
        }

        // Check if all required documents are uploaded
        const allRequiredUploaded = appDoc.document_checklist
            .filter(d => d.is_required)
            .every(d => d.is_uploaded);

        if (allRequiredUploaded && appDoc.status === APPLICATION_STATUS.DOCUMENTS_PENDING) {
            const prev = appDoc.status;
            appDoc.status = APPLICATION_STATUS.UNDER_INTERNAL_REVIEW;
            appDoc.status_history.push({
                previous_status: prev,
                new_status: APPLICATION_STATUS.UNDER_INTERNAL_REVIEW,
                changed_by_member_id: String(userMember._id),
                changed_by_agency_id: agencyId,
                changed_by_name: userMember.full_name,
                timestamp: new Date(),
                remarks: "All mandatory checklist documents uploaded; transitioned to internal review."
            });
        }

        await appDoc.save();
        return appDoc.document_checklist;
    }

    /**
     * Audit and verify/reject a checklist document
     */
    async verifyChecklistDocument(applicationId, agencyId, userMember, { document_type, verification_status, rejection_reason }) {
        if (!document_type || !["verified", "rejected"].includes(verification_status)) {
            throw { statusCode: 400, message: "document_type and verification_status ('verified' or 'rejected') are required." };
        }

        const appDoc = await Application.findOne({ application_id: applicationId });
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && appDoc.source_agency_id !== agencyId && appDoc.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        const item = appDoc.document_checklist.find(d => d.document_type === document_type);
        if (!item || !item.is_uploaded) {
            throw { statusCode: 400, message: `Document '${document_type}' is not yet uploaded.` };
        }

        item.verification_status = verification_status;
        item.verified_by = userMember.full_name;
        item.verified_at = new Date();
        item.rejection_reason = verification_status === "rejected" ? (rejection_reason || "Document does not satisfy requirements") : null;

        // Check if all required documents are verified
        const allRequiredVerified = appDoc.document_checklist
            .filter(d => d.is_required)
            .every(d => d.verification_status === "verified");

        if (allRequiredVerified && appDoc.status === APPLICATION_STATUS.UNDER_INTERNAL_REVIEW) {
            const prev = appDoc.status;
            appDoc.status = APPLICATION_STATUS.READY_TO_SUBMIT;
            appDoc.status_history.push({
                previous_status: prev,
                new_status: APPLICATION_STATUS.READY_TO_SUBMIT,
                changed_by_member_id: String(userMember._id),
                changed_by_agency_id: agencyId,
                changed_by_name: userMember.full_name,
                timestamp: new Date(),
                remarks: "All required documents verified. Application is READY TO SUBMIT to university."
            });
        }

        await appDoc.save();
        return appDoc.document_checklist;
    }

    /**
     * Submit application to university admissions office
     */
    async submitApplication(applicationId, agencyId, userMember, submissionData = {}) {
        const appDoc = await Application.findOne({ application_id: applicationId });
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && appDoc.source_agency_id !== agencyId && appDoc.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        // 1. Validate student representation consent is active
        const studentLead = await AgencyStudentLead.findOne({ lead_id: appDoc.student_lead_id });
        if (!studentLead || !studentLead.student_consent || !studentLead.student_consent.is_consented) {
            throw {
                statusCode: 403,
                message: "Cannot submit application: Student representation consent is revoked or missing."
            };
        }

        // 2. If processing via collaboration, verify partner agency status and partnership validity
        if (appDoc.collaboration_id) {
            const collab = await AgencyCollaboration.findOne({ collaboration_id: appDoc.collaboration_id });
            if (!collab || collab.status !== COLLABORATION_STATUS.ACTIVE) {
                throw {
                    statusCode: 400,
                    message: "Cannot submit application: Associated collaboration agreement is no longer active."
                };
            }

            const processingAgency = await Agency.findOne({ agency_id: appDoc.processing_agency_id });
            if (!processingAgency || processingAgency.status !== "active") {
                throw {
                    statusCode: 403,
                    message: "Cannot submit application: Processing partner agency is suspended or inactive."
                };
            }

            const partnership = await AgencyUniversityPartnership.findOne({ partnership_id: collab.partnership_id });
            if (!partnership || !partnership.checkValidity().is_valid) {
                const reason = partnership ? partnership.checkValidity().reason : "Partnership record not found";
                throw {
                    statusCode: 400,
                    message: `Cannot submit application: Processing partner's university partnership is invalid (${reason}).`
                };
            }
        }

        // 3. Validate document readiness
        const missingDocs = appDoc.document_checklist.filter(d => d.is_required && !d.is_uploaded);
        if (missingDocs.length > 0) {
            throw {
                statusCode: 400,
                message: `Cannot submit application. Missing required documents: [${missingDocs.map(d => d.title).join(", ")}].`
            };
        }

        const prev = appDoc.status;
        appDoc.status = APPLICATION_STATUS.SUBMITTED;
        appDoc.submission_details = {
            submitted_at: new Date(),
            submitted_by_member_id: String(userMember._id),
            submitted_by_name: userMember.full_name,
            submission_reference: submissionData.submission_reference || `SUB_${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
            university_acknowledgement_date: null
        };

        appDoc.status_history.push({
            previous_status: prev,
            new_status: APPLICATION_STATUS.SUBMITTED,
            changed_by_member_id: String(userMember._id),
            changed_by_agency_id: agencyId,
            changed_by_name: userMember.full_name,
            timestamp: new Date(),
            remarks: submissionData.remarks || `Application officially submitted with reference ${appDoc.submission_details.submission_reference}.`
        });

        await appDoc.save();
        return appDoc.toObject();
    }

    /**
     * Update application status across university processing stages
     */
    async updateApplicationStatus(applicationId, agencyId, userMember, { new_status, remarks }) {
        if (!new_status || !Object.values(APPLICATION_STATUS).includes(new_status)) {
            throw { statusCode: 400, message: "Valid new_status is required." };
        }

        const appDoc = await Application.findOne({ application_id: applicationId });
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && appDoc.source_agency_id !== agencyId && appDoc.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        const prev = appDoc.status;
        appDoc.status = new_status;

        appDoc.status_history.push({
            previous_status: prev,
            new_status,
            changed_by_member_id: String(userMember._id),
            changed_by_agency_id: agencyId,
            changed_by_name: userMember.full_name,
            timestamp: new Date(),
            remarks: remarks || `Status transitioned to ${new_status}.`
        });

        await appDoc.save();
        return appDoc.toObject();
    }

    // ==========================================
    // APPLICATION COMMUNICATION (COMMENTS)
    // ==========================================

    /**
     * Add a scoped comment to the application
     */
    async addComment(applicationId, agencyId, userMember, { content, visibility, attachments }) {
        if (!content || !content.trim()) {
            throw { statusCode: 400, message: "Comment content is required." };
        }

        const appDoc = await Application.findOne({ application_id: applicationId });
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && appDoc.source_agency_id !== agencyId && appDoc.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        const commentId = `CMT_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const comment = new ApplicationComment({
            comment_id: commentId,
            application_id: applicationId,
            author_agency_id: agencyId,
            author_member_id: String(userMember._id),
            author_name: userMember.full_name || "Counsellor",
            author_role: userMember.role || "AGENCY_COUNSELOR",
            visibility: visibility || COMMENT_VISIBILITY.COLLABORATION,
            content: content.trim(),
            attachments: Array.isArray(attachments) ? attachments : []
        });

        await comment.save();
        return comment.toObject();
    }

    /**
     * List application comments filtered by role visibility permissions
     */
    async listComments(applicationId, agencyId) {
        const appDoc = await Application.findOne({ application_id: applicationId });
        if (!appDoc) {
            throw { statusCode: 404, message: "Application not found." };
        }

        const isInternalOps = userMember.token_type === "internal_ops_access"
            || agencyId === "MBBS_NET_CENTRAL_DESK"
            || Boolean(userMember.staff_id);

        if (!isInternalOps && appDoc.source_agency_id !== agencyId && appDoc.processing_agency_id !== agencyId) {
            throw { statusCode: 403, message: "Access denied." };
        }

        // Visibility rules:
        // Author agency sees 'internal', 'collaboration', 'student_visible'.
        // Partner agency sees 'collaboration', 'student_visible'.
        const comments = await ApplicationComment.find({
            application_id: applicationId,
            $or: [
                { author_agency_id: agencyId }, // sees internal + collaboration + student_visible
                { visibility: { $in: [COMMENT_VISIBILITY.COLLABORATION, COMMENT_VISIBILITY.STUDENT_VISIBLE] } }
            ]
        }).sort({ created_at: 1 }).lean();

        return comments;
    }
}

module.exports = new ApplicationService();

