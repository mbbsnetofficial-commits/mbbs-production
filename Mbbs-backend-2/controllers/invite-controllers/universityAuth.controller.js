"use strict";

const universityAuthService = require("../../services/invite-services/universityAuth.service");

class UniversityAuthController {
    /**
     * POST /api/v1/university/auth/login
     */
    async login(req, res, next) {
        try {
            const { email, password } = req.body || {};
            const result = await universityAuthService.login({ email, password });

            res.status(200).json({
                success: true,
                message: "University login successful",
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "AUTH_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/university/auth/forgot-password
     */
    async forgotPassword(req, res, next) {
        try {
            const { email } = req.body || {};
            const result = await universityAuthService.forgotPassword({ email });

            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "AUTH_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/university/auth/reset-password
     */
    async resetPassword(req, res, next) {
        try {
            const { token, newPassword } = req.body || {};
            const result = await universityAuthService.resetPassword({ token, newPassword });

            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "AUTH_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/university/auth/change-password
     * Authenticated university updates own password
     */
    async changePassword(req, res, next) {
        try {
            const orgId = req.organizationId || req.user?.organizationId || req.user?.student_id;
            const { currentPassword, newPassword } = req.body || {};
            const result = await universityAuthService.changePassword(orgId, { currentPassword, newPassword });

            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "CHANGE_PASSWORD_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/admin/universities
     */
    async adminProvisionUniversity(req, res, next) {
        try {
            const result = await universityAuthService.adminProvisionUniversity(req.body || {});

            res.status(201).json({
                success: true,
                message: "University organization provisioned successfully",
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "PROVISION_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * PATCH /api/v1/admin/universities/:universityId/password
     */
    async adminChangePassword(req, res, next) {
        try {
            const { universityId } = req.params;
            const { password } = req.body || {};
            const result = await universityAuthService.adminChangePassword(universityId, { password });

            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "PASSWORD_CHANGE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * PATCH /api/v1/admin/universities/:universityId/status
     */
    async adminUpdateStatus(req, res, next) {
        try {
            const { universityId } = req.params;
            const { status, isPortalAccessEnabled } = req.body || {};
            const result = await universityAuthService.adminUpdateUniversityStatus(universityId, {
                status,
                isPortalAccessEnabled
            });

            res.status(200).json({
                success: true,
                message: "University status updated successfully",
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "STATUS_UPDATE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
    /**
     * POST /api/v1/university/auth/logout
     */
    async logout(req, res, next) {
        try {
            const sessionId = req.user && req.user.session_id;
            const organizationId = req.user && (req.user.organizationId || req.user.organization_id);

            const result = await universityAuthService.logout(sessionId, organizationId);

            res.status(200).json({
                success: true,
                message: result.message,
                data: {
                    organizationId: result.organizationId,
                    revokedAt: result.revokedAt
                }
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "LOGOUT_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/university/auth/request-access
     * Public endpoint for universities to request portal access
     */
    async requestAccess(req, res, next) {
        try {
            const result = await universityAuthService.requestAccess(req.body || {});
            res.status(201).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "REQUEST_ACCESS_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * GET /api/v1/admin/universities/requests
     * Admin endpoint to list all access requests (with optional ?status= filter)
     */
    async adminListAccessRequests(req, res, next) {
        try {
            const { status, country, search, page, limit, sortBy, sortOrder } = req.query;
            const filters = { status, country, search };
            const pagination = { page, limit, sortBy, sortOrder };

            const result = await universityAuthService.adminListAccessRequests(filters, pagination);
            res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "LIST_REQUESTS_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * GET /api/v1/admin/universities/requests/:requestId
     * Admin endpoint to get single access request details
     */
    async adminGetAccessRequestById(req, res, next) {
        try {
            const { requestId } = req.params;
            const result = await universityAuthService.adminGetAccessRequestById(requestId);
            res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "GET_REQUEST_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/admin/universities/requests/:requestId/approve
     * Admin endpoint to approve access request and provision credentials
     */
    async adminApproveAccessRequest(req, res, next) {
        try {
            const { requestId } = req.params;
            const result = await universityAuthService.adminApproveAccessRequest(requestId, req.body || {});
            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "APPROVE_REQUEST_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/admin/universities/requests/:requestId/reject
     * Admin endpoint to reject access request
     */
    async adminRejectAccessRequest(req, res, next) {
        try {
            const { requestId } = req.params;
            const result = await universityAuthService.adminRejectAccessRequest(requestId, req.body || {});
            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "REJECT_REQUEST_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
}

module.exports = new UniversityAuthController();
