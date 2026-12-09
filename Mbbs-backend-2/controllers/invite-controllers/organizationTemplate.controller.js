"use strict";

const organizationTemplateService = require("../../services/invite-services/organizationTemplate.service");

class OrganizationTemplateController {
    /**
     * API 8: GET /api/v1/organization/templates
     */
    async getTemplates(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { page, limit, search } = req.query;

            const result = await organizationTemplateService.getTemplates(organizationId, { page, limit, search });

            res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "TEMPLATE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 9: GET /api/v1/organization/templates/:templateId
     */
    async getTemplateById(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { templateId } = req.params;

            const template = await organizationTemplateService.getTemplateById(templateId, organizationId);

            res.status(200).json({
                success: true,
                data: template
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "TEMPLATE_NOT_FOUND",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 10: POST /api/v1/organization/templates
     */
    async createTemplate(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { name, subject, message } = req.body || {};

            const template = await organizationTemplateService.createTemplate(organizationId, { name, subject, message });

            res.status(201).json({
                success: true,
                message: "Template created successfully",
                data: template
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "TEMPLATE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 11: PUT /api/v1/organization/templates/:templateId
     */
    async updateTemplate(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { templateId } = req.params;
            const { name, subject, message } = req.body || {};

            const updatedTemplate = await organizationTemplateService.updateTemplate(templateId, organizationId, {
                name,
                subject,
                message
            });

            res.status(200).json({
                success: true,
                message: "Template updated successfully",
                data: updatedTemplate
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "TEMPLATE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 12: DELETE /api/v1/organization/templates/:templateId
     */
    async deleteTemplate(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { templateId } = req.params;

            const result = await organizationTemplateService.deleteTemplate(templateId, organizationId);

            res.status(200).json({
                success: true,
                message: "Template deleted successfully",
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "TEMPLATE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
}

module.exports = new OrganizationTemplateController();
