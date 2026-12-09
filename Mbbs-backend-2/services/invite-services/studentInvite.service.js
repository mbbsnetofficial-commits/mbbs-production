"use strict";

const inviteRepository = require("../../repositories/invite-repositories/invite.repository");

class StudentInviteService {
    /**
     * Helper to create custom application errors
     */
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Check if an invite has passed its expiration date
     */
    _isExpired(invite) {
        if (!invite.expiresAt) return false;
        return new Date(invite.expiresAt) < new Date();
    }

    /**
     * Retrieve paginated invites for authenticated student
     */
    async getStudentInvites(studentId, { page = 1, limit = 20, status = null } = {}) {
        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const validStatuses = ["PENDING", "VIEWED", "ACCEPTED", "DECLINED", "EXPIRED", "CANCELLED"];
        let filterStatus = null;
        if (status) {
            const upper = String(status).toUpperCase();
            if (validStatuses.includes(upper)) {
                filterStatus = upper;
            }
        }

        const { items, total } = await inviteRepository.findByStudent(studentId, {
            status: filterStatus,
            page: parsedPage,
            limit: parsedLimit
        });

        const totalPages = Math.ceil(total / parsedLimit) || 1;

        return {
            items,
            pagination: {
                page: parsedPage,
                limit: parsedLimit,
                total,
                totalPages
            }
        };
    }

    /**
     * Retrieve a single invite belonging to the authenticated student
     */
    async getStudentInviteById(inviteId, studentId) {
        const invite = await inviteRepository.findByIdAndStudent(inviteId, studentId);
        if (!invite) {
            throw this._createError("Invite not found", 404, "INVITE_NOT_FOUND");
        }
        return invite;
    }

    /**
     * Mark an invite as viewed by the student
     */
    async markInviteAsViewed(inviteId, studentId) {
        const invite = await inviteRepository.findByIdAndStudent(inviteId, studentId);
        if (!invite) {
            throw this._createError("Invite not found", 404, "INVITE_NOT_FOUND");
        }

        // Check if expired
        if (this._isExpired(invite) && invite.status !== "EXPIRED") {
            await inviteRepository.updateInviteStatus(inviteId, studentId, "EXPIRED");
            throw this._createError("Invite has expired", 409, "INVITE_EXPIRED");
        }

        // If already viewed or responded, safely return (idempotent)
        if (invite.status !== "PENDING") {
            return invite;
        }

        const previousStatus = invite.status;
        const updated = await inviteRepository.updateInviteStatus(inviteId, studentId, "VIEWED", {
            viewedAt: new Date()
        });

        // Record audit trail
        await inviteRepository.createHistory({
            inviteId: invite._id,
            studentId: String(studentId),
            action: "INVITE_VIEWED",
            previousStatus,
            newStatus: "VIEWED"
        });

        return await inviteRepository.findByIdAndStudent(inviteId, studentId);
    }

    /**
     * Accept an invite (supports accepting new invites and re-accepting previously declined offers)
     */
    async acceptInvite(inviteId, studentId) {
        const invite = await inviteRepository.findByIdAndStudent(inviteId, studentId);
        if (!invite) {
            throw this._createError("Invite not found", 404, "INVITE_NOT_FOUND");
        }

        // Check expiration
        if (this._isExpired(invite) || invite.status === "EXPIRED") {
            if (invite.status !== "EXPIRED") {
                await inviteRepository.updateInviteStatus(inviteId, studentId, "EXPIRED");
            }
            throw this._createError("Invite has expired and cannot be accepted", 409, "INVITE_EXPIRED");
        }

        // Idempotent acceptance
        if (invite.status === "ACCEPTED") {
            return invite;
        }

        if (invite.status === "CANCELLED") {
            throw this._createError("Invite has been cancelled by the organization", 409, "INVITE_CANCELLED");
        }

        // Allowed initial statuses: PENDING, VIEWED, DECLINED (re-acceptance supported)
        if (invite.status !== "PENDING" && invite.status !== "VIEWED" && invite.status !== "DECLINED") {
            throw this._createError(`Cannot accept invite with current status: ${invite.status}`, 409, "INVALID_INVITE_STATUS");
        }

        const previousStatus = invite.status;
        const now = new Date();
        await inviteRepository.updateInviteStatus(inviteId, studentId, "ACCEPTED", {
            respondedAt: now,
            viewedAt: invite.viewedAt || now,
            declineReason: null,
            declineComment: null
        });

        // Record audit trail
        await inviteRepository.createHistory({
            inviteId: invite._id,
            studentId: String(studentId),
            action: "INVITE_ACCEPTED",
            previousStatus,
            newStatus: "ACCEPTED",
            metadata: {
                reaccepted: previousStatus === "DECLINED"
            }
        });

        return await inviteRepository.findByIdAndStudent(inviteId, studentId);
    }

    /**
     * Decline an invite (supports declining new invites and declining previously accepted offers)
     */
    async declineInvite(inviteId, studentId, { reason = null, comment = null } = {}) {
        const invite = await inviteRepository.findByIdAndStudent(inviteId, studentId);
        if (!invite) {
            throw this._createError("Invite not found", 404, "INVITE_NOT_FOUND");
        }

        // Check expiration
        if (this._isExpired(invite) || invite.status === "EXPIRED") {
            if (invite.status !== "EXPIRED") {
                await inviteRepository.updateInviteStatus(inviteId, studentId, "EXPIRED");
            }
            throw this._createError("Invite has expired", 409, "INVITE_EXPIRED");
        }

        // Idempotent decline
        if (invite.status === "DECLINED") {
            return invite;
        }

        if (invite.status === "CANCELLED") {
            throw this._createError("Invite has been cancelled", 409, "INVITE_CANCELLED");
        }

        // Allowed initial statuses: PENDING, VIEWED, ACCEPTED (declining accepted offer supported)
        if (invite.status !== "PENDING" && invite.status !== "VIEWED" && invite.status !== "ACCEPTED") {
            throw this._createError(`Cannot decline invite with current status: ${invite.status}`, 409, "INVALID_INVITE_STATUS");
        }

        const previousStatus = invite.status;
        const now = new Date();
        const updateFields = {
            respondedAt: now,
            viewedAt: invite.viewedAt || now
        };

        if (reason) updateFields.declineReason = String(reason);
        if (comment) updateFields.declineComment = String(comment);

        await inviteRepository.updateInviteStatus(inviteId, studentId, "DECLINED", updateFields);

        // Record audit trail
        await inviteRepository.createHistory({
            inviteId: invite._id,
            studentId: String(studentId),
            action: "INVITE_DECLINED",
            previousStatus,
            newStatus: "DECLINED",
            metadata: {
                reason: reason || null,
                comment: comment || null,
                previouslyAccepted: previousStatus === "ACCEPTED"
            }
        });

        return await inviteRepository.findByIdAndStudent(inviteId, studentId);
    }

    /**
     * Get invite history audit trail for an owned invite
     */
    async getInviteHistory(inviteId, studentId) {
        // Enforce ownership check first
        const invite = await inviteRepository.findByIdAndStudent(inviteId, studentId);
        if (!invite) {
            throw this._createError("Invite not found", 404, "INVITE_NOT_FOUND");
        }

        return await inviteRepository.getHistoryByInvite(inviteId, studentId);
    }

    /**
     * Get summary counts by status for authenticated student
     */
    async getInviteSummary(studentId) {
        return await inviteRepository.countByStatusForStudent(studentId);
    }
}

module.exports = new StudentInviteService();
