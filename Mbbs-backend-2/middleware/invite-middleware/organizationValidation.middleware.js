"use strict";

const mongoose = require("mongoose");

/**
 * Validates that specified URL param is a valid MongoDB ObjectId
 */
const validateObjectIdParam = (paramName) => (req, res, next) => {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
        return res.status(400).json({
            success: false,
            error: {
                code: "INVALID_ID_FORMAT",
                message: `Parameter '${paramName}' must be a valid 24-character hexadecimal ObjectId.`
            }
        });
    }
    next();
};

/**
 * Validates common pagination query parameters
 */
const validatePaginationParams = (req, res, next) => {
    if (req.query.page !== undefined) {
        const page = Number(req.query.page);
        if (isNaN(page) || page < 1) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Page parameter must be a positive integer."
                }
            });
        }
    }

    if (req.query.limit !== undefined) {
        const limit = Number(req.query.limit);
        if (isNaN(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Limit parameter must be an integer between 1 and 100."
                }
            });
        }
    }

    next();
};

/**
 * Validates invite creation payload
 */
const validateCreateInviteBody = (req, res, next) => {
    const { studentId, templateId } = req.body || {};

    if (!studentId || typeof studentId !== "string" || !studentId.trim()) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "studentId is required and must be a non-empty string."
            }
        });
    }

    if (templateId && !mongoose.Types.ObjectId.isValid(templateId)) {
        return res.status(400).json({
            success: false,
            error: {
                code: "INVALID_TEMPLATE_ID",
                message: "templateId must be a valid MongoDB ObjectId."
            }
        });
    }

    next();
};

/**
 * Validates template payload
 */
const validateTemplateBody = (req, res, next) => {
    const { name, subject, message } = req.body || {};

    if (!name || typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Template 'name' is required and must be a string."
            }
        });
    }

    if (!subject || typeof subject !== "string" || !subject.trim()) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Template 'subject' is required and must be a string."
            }
        });
    }

    if (!message || typeof message !== "string" || !message.trim()) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Template 'message' is required and must be a string."
            }
        });
    }

    next();
};

module.exports = {
    validateObjectIdParam,
    validatePaginationParams,
    validateCreateInviteBody,
    validateTemplateBody
};
