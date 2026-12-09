"use strict";

const studentProfileService = require("../../services/invite-services/studentProfile.service");

class StudentProfileController {
    /**
     * Helper to resolve studentId strictly from authenticated token
     */
    _getStudentId(req) {
        return req.studentId || (req.user && (req.user.student_id || req.user.id || req.user._id));
    }

    /**
     * API 1: GET /api/v1/student/profile
     */
    async getProfile(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const profile = await studentProfileService.getProfile(studentId);

            res.status(200).json({
                success: true,
                data: profile
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * API 2: POST /api/v1/student/profile
     */
    async createProfile(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const userId = req.user ? req.user.id : null;
            const profile = await studentProfileService.createProfile(studentId, req.body, userId);

            res.status(201).json({
                success: true,
                message: "Profile created successfully",
                data: profile
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    message: error.message,
                    code: error.code || "PROFILE_ERROR"
                });
            }
            next(error);
        }
    }

    /**
     * API 3: PUT /api/v1/student/profile
     */
    async updateProfile(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const profile = await studentProfileService.updateProfile(studentId, req.body);

            res.status(200).json({
                success: true,
                message: "Profile updated successfully",
                data: profile
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    message: error.message,
                    code: error.code || "PROFILE_ERROR"
                });
            }
            next(error);
        }
    }

    /**
     * API 4: GET /api/v1/student/profile/completion
     */
    async getCompletion(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const completion = await studentProfileService.getProfileCompletion(studentId);

            res.status(200).json({
                success: true,
                data: completion
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * API 5: POST /api/v1/student/profile/photo
     * Upload profile photo to Cloudinary and update student profile
     */
    async uploadPhoto(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const fileBuffer = req.file ? req.file.buffer : null;

            const result = await studentProfileService.uploadProfilePhoto(studentId, fileBuffer);

            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "PHOTO_UPLOAD_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 6: POST /api/v1/student/profile/documents/:documentType
     * Upload essential student document (passport, tenthCertificate, twelfthMarksheet, neetScorecard)
     */
    async uploadDocument(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const documentType = req.params.documentType || req.body.documentType || req.query.documentType;
            const fileBuffer = req.file ? req.file.buffer : null;
            const fileMetadata = {
                originalname: req.file?.originalname,
                mimetype: req.file?.mimetype,
                size: req.file?.size
            };

            const result = await studentProfileService.uploadDocument(studentId, documentType, fileBuffer, fileMetadata);

            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "DOCUMENT_UPLOAD_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 7: DELETE /api/v1/student/profile/documents/:documentType
     * Delete an uploaded document
     */
    async deleteDocument(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const documentType = req.params.documentType || req.body.documentType || req.query.documentType;

            const result = await studentProfileService.deleteDocument(studentId, documentType);

            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "DOCUMENT_DELETE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 8: GET /api/v1/student/profile/documents
     * Get list of essential documents and their current upload status
     */
    async getDocuments(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const profile = await studentProfileService.getProfile(studentId);

            res.status(200).json({
                success: true,
                data: profile.documents
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * API 9: PATCH /api/v1/student/profile/visibility or PUT /api/v1/student/profile/visibility
     * Toggle or update University Discovery Visibility (Discoverable / Paused)
     */
    async updateVisibility(req, res, next) {
        try {
            const studentId = this._getStudentId(req);
            const discoverable = req.body.discoverable !== undefined
                ? req.body.discoverable
                : (req.body.visibility?.discoverable !== undefined ? req.body.visibility.discoverable : true);

            const result = await studentProfileService.updateVisibility(studentId, discoverable);

            res.status(200).json(result);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "VISIBILITY_UPDATE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
}

module.exports = new StudentProfileController();
