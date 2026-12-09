"use strict";

const studentInviteService = require("../../services/invite-services/studentInvite.service");

class StudentInviteController {
    /**
     * Helper to resolve studentId strictly from authenticated token
     */
    _getStudentId(req) {
        return req.studentId || (req.user && (req.user.student_id || req.user.id || req.user._id));
    }

    /**
     * Helper to format controller error responses
     */
    _handleError(res, next, error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                code: error.code || "INVITE_ERROR"
            });
        }
        next(error);
    }

    /**
     * API 5: GET /api/v1/student/invites
     */
    async getInvites(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const { page, limit, status } = req.query;

            const result = await studentInviteService.getStudentInvites(studentId, { page, limit, status });

            res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            this._handleError(res, next, error);
        }
    }

    /**
     * API 6: GET /api/v1/student/invites/:inviteId
     */
    async getInviteById(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const { inviteId } = req.params;

            const invite = await studentInviteService.getStudentInviteById(inviteId, studentId);

            res.status(200).json({
                success: true,
                data: invite
            });
        } catch (error) {
            this._handleError(res, next, error);
        }
    }

    /**
     * API 7: POST /api/v1/student/invites/:inviteId/view
     */
    async viewInvite(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const { inviteId } = req.params;

            const invite = await studentInviteService.markInviteAsViewed(inviteId, studentId);

            res.status(200).json({
                success: true,
                message: "Invite marked as viewed",
                data: invite
            });
        } catch (error) {
            this._handleError(res, next, error);
        }
    }

    /**
     * API 8: POST /api/v1/student/invites/:inviteId/accept
     */
    async acceptInvite(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const { inviteId } = req.params;

            const invite = await studentInviteService.acceptInvite(inviteId, studentId);

            res.status(200).json({
                success: true,
                message: "Invite accepted successfully",
                data: invite
            });
        } catch (error) {
            this._handleError(res, next, error);
        }
    }

    /**
     * API 9: POST /api/v1/student/invites/:inviteId/decline
     */
    async declineInvite(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const { inviteId } = req.params;
            const { reason, comment } = req.body || {};

            const invite = await studentInviteService.declineInvite(inviteId, studentId, { reason, comment });

            res.status(200).json({
                success: true,
                message: "Invite declined successfully",
                data: invite
            });
        } catch (error) {
            this._handleError(res, next, error);
        }
    }

    /**
     * API 10: GET /api/v1/student/invites/:inviteId/history
     */
    async getInviteHistory(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const { inviteId } = req.params;

            const history = await studentInviteService.getInviteHistory(inviteId, studentId);

            res.status(200).json({
                success: true,
                data: history
            });
        } catch (error) {
            this._handleError(res, next, error);
        }
    }

    /**
     * API 11: GET /api/v1/student/invites/summary
     */
    async getInviteSummary(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const summary = await studentInviteService.getInviteSummary(studentId);

            res.status(200).json({
                success: true,
                data: summary
            });
        } catch (error) {
            this._handleError(res, next, error);
        }
    }
}

module.exports = new StudentInviteController();
