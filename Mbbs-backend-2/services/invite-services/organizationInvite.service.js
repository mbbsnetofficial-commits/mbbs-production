"use strict";

const organizationInviteRepository = require("../../repositories/invite-repositories/organizationInvite.repository");
const inviteTemplateRepository = require("../../repositories/invite-repositories/inviteTemplate.repository");
const organizationStudentRepository = require("../../repositories/invite-repositories/organizationStudent.repository");
const organizationNotificationRepository = require("../../repositories/invite-repositories/organizationNotification.repository");
const organizationProfileRepository = require("../../repositories/invite-repositories/organizationProfile.repository");
const { INVITE_STATUS, NOTIFICATION_TYPE, HISTORY_ACTION } = require("../../constants/invite-constants/invite.constants");

class OrganizationInviteService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Send an invite to a student
     */
    async createInvite(organizationId, payload = {}) {
        const {
            studentId,
            templateId = null,
            subject = null,
            message = null,
            expiresAt = null
        } = payload;
        if (!studentId) {
            throw this._createError("studentId is required.", 400, "VALIDATION_ERROR");
        }

        // 1. Validate Student Existence
        const student = await organizationStudentRepository.findStudentById(studentId);
        if (!student) {
            throw this._createError("Student not found", 404, "STUDENT_NOT_FOUND");
        }

        const resolvedStudentId = student.studentId || student.student_id;

        // 2. Duplicate Active Invite Protection (Reject if active PENDING or VIEWED invite exists, unless override/resend is requested)
        const existingActive = await organizationInviteRepository.findActiveInvite(organizationId, resolvedStudentId);
        if (existingActive) {
            const allowOverride = Boolean(payload.override || payload.resend || payload.replaceExisting || payload.cancelExisting);
            if (allowOverride) {
                // Supersede / Cancel the previous pending invite to allow sending a fresh one
                await organizationInviteRepository.updateInviteStatus(
                    existingActive._id,
                    organizationId,
                    INVITE_STATUS.CANCELLED,
                    { reason: "Superseded by newly issued invitation" }
                );
            } else {
                const error = this._createError(
                    "An active invitation already exists for this student. You cannot send duplicate active invitations. Pass 'resend: true' to supersede the existing invite.",
                    409,
                    "ACTIVE_INVITE_EXISTS"
                );
                error.existingInviteId = existingActive._id;
                error.existingInvite = {
                    id: existingActive._id,
                    status: existingActive.status,
                    sentAt: existingActive.createdAt
                };
                throw error;
            }
        }

        // 3. Template & Custom Offer Message Logic
        let finalSubject = subject || payload.offerSubject || payload.title ? String(subject || payload.offerSubject || payload.title).trim() : "";
        let finalMessage = message || payload.customLetter || payload.description ? String(message || payload.customLetter || payload.description).trim() : "";
        let validTemplateId = null;

        if (templateId) {
            const template = await inviteTemplateRepository.findTemplateByIdAndOrganization(templateId, organizationId);
            if (!template) {
                throw this._createError("Template not found or does not belong to your organization.", 404, "TEMPLATE_NOT_FOUND");
            }
            validTemplateId = template._id;
            if (!finalSubject) finalSubject = template.subject;
            if (!finalMessage) finalMessage = template.message;
        }

        if (!finalSubject) {
            finalSubject = "Direct MBBS Admission Offer";
        }
        if (!finalMessage) {
            finalMessage = "We would like to invite you to apply for our medical degree program.";
        }

        // 4. Fetch Organization Profile for snapshot embedding with custom course, intake & fee overrides
        const orgProfile = await organizationProfileRepository.findByOrganizationId(organizationId);
        const tuitionFee = payload.annualTuitionFee != null
            ? Number(payload.annualTuitionFee)
            : (payload.tuition_fee_per_year_usd != null ? Number(payload.tuition_fee_per_year_usd) : (payload.tuitionFee != null ? Number(payload.tuitionFee) : (orgProfile?.tuitionFeeMinUsd || 0)));

        const tuitionMin = orgProfile?.tuitionFeeMinUsd != null
            ? orgProfile.tuitionFeeMinUsd
            : (payload.tuitionFeeMinUsd != null ? Number(payload.tuitionFeeMinUsd) : (tuitionFee || null));
        const tuitionMax = orgProfile?.tuitionFeeMaxUsd != null
            ? orgProfile.tuitionFeeMaxUsd
            : (payload.tuitionFeeMaxUsd != null ? Number(payload.tuitionFeeMaxUsd) : null);

        const orgInfo = {
            name: orgProfile?.name || "Medical University",
            country: orgProfile?.country || "",
            city: orgProfile?.city || "",
            logo: orgProfile?.logo || "",
            world_ranking: orgProfile?.worldRanking || null,
            tuition_fee_per_year_usd: isNaN(tuitionFee) ? 0 : tuitionFee,
            tuitionFeeMinUsd: tuitionMin,
            tuitionFeeMaxUsd: tuitionMax,
            accreditations: orgProfile?.accreditations || [],
            program_name: payload.academicCourse || payload.program_name || payload.course || "Doctor of Medicine (MD / MBBS)",
            intake: payload.intakeSeason || payload.intake || "Fall 2026",
            website: orgProfile?.website || ""
        };

        // 4b. Resolve dynamic candidate & university tags in subject and message
        const studentFullName = student.personal?.fullName || (student.personal?.firstName ? `${student.personal.firstName} ${student.personal.lastName || ''}`.trim() : (student.fullName || student.name || "Candidate Student"));
        const resolveTags = (str) => {
            if (!str || typeof str !== 'string') return str;
            return str
                .replace(/\{\{\s*student_name\s*\}\}/gi, studentFullName)
                .replace(/\{\{\s*student_id\s*\}\}/gi, resolvedStudentId)
                .replace(/\{\{\s*university_name\s*\}\}/gi, orgInfo.name)
                .replace(/\{\{\s*course\s*\}\}/gi, orgInfo.program_name)
                .replace(/\{\{\s*intake\s*\}\}/gi, orgInfo.intake)
                .replace(/\{\{\s*tuition_fee\s*\}\}/gi, `$${orgInfo.tuition_fee_per_year_usd}`);
        };
        finalSubject = resolveTags(finalSubject);
        finalMessage = resolveTags(finalMessage);

        // 5. Create Invite Document
        const scholarshipAmt = payload.scholarshipAmount != null
            ? Number(payload.scholarshipAmount)
            : (orgProfile?.scholarshipAmount || 0);
        const otherFeesAmt = payload.estimatedHostelAnnual != null
            ? Number(payload.estimatedHostelAnnual)
            : (payload.otherFees != null ? Number(payload.otherFees) : (orgProfile?.otherFees || 0));

        const baseTuitionAnnual = isNaN(tuitionFee) ? (tuitionMin || 0) : tuitionFee;
        const invitePayload = {
            studentId: resolvedStudentId,
            student_id: resolvedStudentId,
            organizationId: String(organizationId),
            organizationName: orgInfo.name,
            organizationInfo: {
                ...orgInfo,
                scholarshipAmount: scholarshipAmt,
                otherFees: otherFeesAmt
            },
            financials: {
                tuitionAnnual: baseTuitionAnnual,
                tuitionFeeMinUsd: tuitionMin,
                tuitionFeeMaxUsd: tuitionMax,
                currency: payload.currency || "USD",
                scholarshipPercentage: Number(payload.scholarshipPercentage || 0),
                scholarshipAmount: scholarshipAmt,
                netTuitionAnnual: Math.max(0, baseTuitionAnnual - scholarshipAmt),
                applicationFee: Number(payload.applicationFee || 0),
                estimatedHostelAnnual: otherFeesAmt,
                estimatedLivingAnnual: Number(payload.estimatedLivingAnnual || 0)
            },
            student: {
                studentId: resolvedStudentId,
                fullName: student.personal?.fullName || (student.personal?.firstName ? `${student.personal.firstName} ${student.personal.lastName || ''}`.trim() : "Candidate Student"),
                country: student.personal?.country || student.personal?.location?.country || "",
                city: student.personal?.city || student.personal?.location?.city || "",
                profileCompletion: student.profileCompletion || 0,
                neetScore: student.entrance?.neetScore || null,
                pcbPercentage: student.academic?.pcbPercentage || null
            },
            templateId: validTemplateId,
            subject: finalSubject,
            message: finalMessage,
            title: finalSubject,
            description: finalMessage,
            status: INVITE_STATUS.PENDING,
            expiresAt: expiresAt ? new Date(expiresAt) : null
        };

        const createdInvite = await organizationInviteRepository.createInvite(invitePayload);

        // 6. Record Audit History
        await organizationInviteRepository.createHistory({
            inviteId: createdInvite._id,
            studentId: resolvedStudentId,
            action: HISTORY_ACTION.INVITE_CREATED,
            previousStatus: null,
            newStatus: INVITE_STATUS.PENDING,
            metadata: {
                organizationId: String(organizationId),
                templateId: validTemplateId
            }
        });

        // 7. Create Organization Notification Record
        await organizationNotificationRepository.createNotification({
            organizationId: String(organizationId),
            type: NOTIFICATION_TYPE.INVITE_SENT,
            title: "Invitation Sent",
            message: `Invitation successfully sent to student (${resolvedStudentId}).`,
            inviteId: createdInvite._id,
            studentId: resolvedStudentId
        });

        return createdInvite;
    }

    /**
     * Get paginated list of organization's invites
     */
    async getInvites(organizationId, {
        page = 1,
        limit = 20,
        search = null,
        status = null,
        fromDate = null,
        toDate = null
    } = {}) {
        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const { items, total } = await organizationInviteRepository.findInvitesByOrganization(organizationId, {
            page: parsedPage,
            limit: parsedLimit,
            search,
            status,
            fromDate,
            toDate
        });

        // Batch resolve student details for candidate display
        const studentIds = [...new Set(items.map(inv => inv.studentId || inv.student_id).filter(Boolean))];
        let studentMap = new Map();

        if (studentIds.length > 0) {
            try {
                const profiles = await organizationStudentRepository.findStudentsByIds(studentIds);
                for (const sp of profiles) {
                    const sid = sp.studentId || sp.student_id;
                    if (sid) {
                        studentMap.set(String(sid), {
                            studentId: sid,
                            fullName: sp.personal?.fullName || (sp.personal?.firstName ? `${sp.personal.firstName} ${sp.personal.lastName || ''}`.trim() : "Candidate Student"),
                            country: sp.personal?.country || sp.personal?.location?.country || "",
                            city: sp.personal?.city || sp.personal?.location?.city || "",
                            profileCompletion: sp.profileCompletion || 0,
                            neetScore: sp.entrance?.neetScore || null,
                            pcbPercentage: sp.academic?.pcbPercentage || null
                        });
                    }
                }
            } catch (err) {
                // Non-fatal, fallback to embedded student if present
            }
        }

        const enrichedItems = items.map(inv => {
            const sid = inv.studentId || inv.student_id;
            const resolvedStudent = (sid ? studentMap.get(String(sid)) : null)
                || inv.student
                || (inv.studentInfo ? {
                    studentId: sid,
                    fullName: inv.studentInfo.fullName || inv.studentInfo.name || "Candidate Student",
                    country: inv.studentInfo.country || "",
                    city: inv.studentInfo.city || ""
                } : null)
                || {
                    studentId: sid,
                    fullName: "Candidate Student",
                    country: "",
                    city: ""
                };

            return {
                ...inv,
                student: resolvedStudent
            };
        });

        const totalPages = Math.ceil(total / parsedLimit) || 1;

        return {
            items: enrichedItems,
            pagination: {
                page: parsedPage,
                limit: parsedLimit,
                total,
                totalPages
            }
        };
    }

    /**
     * Get single invite details with audit trail
     */
    async getInviteById(inviteId, organizationId) {
        const invite = await organizationInviteRepository.findInviteByIdAndOrganization(inviteId, organizationId);
        if (!invite) {
            throw this._createError("Invite not found", 404, "INVITE_NOT_FOUND");
        }

        const [history, studentProfile] = await Promise.all([
            organizationInviteRepository.getHistoryByInvite(invite._id),
            organizationStudentRepository.findStudentById(invite.studentId || invite.student_id)
        ]);

        return {
            ...invite,
            history,
            student: studentProfile ? {
                studentId: studentProfile.studentId,
                personal: studentProfile.personal,
                academic: studentProfile.academic,
                entrance: studentProfile.entrance,
                preferences: studentProfile.preferences,
                profileCompletion: studentProfile.profileCompletion
            } : null
        };
    }

    /**
     * Cancel an active invite
     */
    async cancelInvite(inviteId, organizationId) {
        const invite = await organizationInviteRepository.findInviteByIdAndOrganization(inviteId, organizationId);
        if (!invite) {
            throw this._createError("Invite not found", 404, "INVITE_NOT_FOUND");
        }

        // Validate state transition (only PENDING or VIEWED can be cancelled)
        if (invite.status === INVITE_STATUS.CANCELLED) {
            return invite; // Idempotent
        }

        if (invite.status === INVITE_STATUS.ACCEPTED) {
            throw this._createError("Cannot cancel an invite that has already been accepted by the student.", 409, "INVALID_STATE_TRANSITION");
        }

        if (invite.status === INVITE_STATUS.DECLINED) {
            throw this._createError("Cannot cancel an invite that has already been declined by the student.", 409, "INVALID_STATE_TRANSITION");
        }

        if (invite.status !== INVITE_STATUS.PENDING && invite.status !== INVITE_STATUS.VIEWED) {
            throw this._createError(`Cannot cancel invite with status: ${invite.status}`, 409, "INVALID_STATE_TRANSITION");
        }

        const previousStatus = invite.status;
        const now = new Date();

        const updatedInvite = await organizationInviteRepository.updateInviteStatus(
            inviteId,
            organizationId,
            INVITE_STATUS.CANCELLED,
            { cancelledAt: now }
        );

        // Record history
        await organizationInviteRepository.createHistory({
            inviteId: invite._id,
            studentId: invite.studentId || invite.student_id,
            action: HISTORY_ACTION.INVITE_CANCELLED,
            previousStatus,
            newStatus: INVITE_STATUS.CANCELLED,
            metadata: {
                organizationId: String(organizationId),
                cancelledAt: now
            }
        });

        // Record organization notification
        await organizationNotificationRepository.createNotification({
            organizationId: String(organizationId),
            type: NOTIFICATION_TYPE.INVITE_CANCELLED,
            title: "Invitation Cancelled",
            message: `Invitation to student (${invite.studentId}) has been cancelled.`,
            inviteId: invite._id,
            studentId: invite.studentId
        });

        return updatedInvite;
    }
}

module.exports = new OrganizationInviteService();
