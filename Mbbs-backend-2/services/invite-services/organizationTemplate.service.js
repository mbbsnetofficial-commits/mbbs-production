"use strict";

const inviteTemplateRepository = require("../../repositories/invite-repositories/inviteTemplate.repository");

class OrganizationTemplateService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Get paginated templates for the organization
     */
    async getTemplates(organizationId, { page = 1, limit = 20, search = null } = {}) {
        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const { items, total } = await inviteTemplateRepository.findTemplatesByOrganization(organizationId, {
            page: parsedPage,
            limit: parsedLimit,
            search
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
     * Get single template
     */
    async getTemplateById(templateId, organizationId) {
        const template = await inviteTemplateRepository.findTemplateByIdAndOrganization(templateId, organizationId);
        if (!template) {
            throw this._createError("Template not found", 404, "TEMPLATE_NOT_FOUND");
        }
        return template;
    }

    /**
     * Create template
     */
    async createTemplate(organizationId, { name, subject, message }) {
        if (!name || !subject || !message) {
            throw this._createError("Name, subject, and message are required fields.", 400, "VALIDATION_ERROR");
        }

        const template = await inviteTemplateRepository.createTemplate({
            organizationId: String(organizationId),
            name: String(name).trim(),
            subject: String(subject).trim(),
            message: String(message).trim()
        });

        return template;
    }

    /**
     * Update template
     */
    async updateTemplate(templateId, organizationId, { name, subject, message }) {
        const existing = await inviteTemplateRepository.findTemplateByIdAndOrganization(templateId, organizationId);
        if (!existing) {
            throw this._createError("Template not found", 404, "TEMPLATE_NOT_FOUND");
        }

        const updateData = {};
        if (name !== undefined) updateData.name = String(name).trim();
        if (subject !== undefined) updateData.subject = String(subject).trim();
        if (message !== undefined) updateData.message = String(message).trim();

        return await inviteTemplateRepository.updateTemplate(templateId, organizationId, updateData);
    }

    /**
     * Soft delete template
     */
    async deleteTemplate(templateId, organizationId) {
        const existing = await inviteTemplateRepository.findTemplateByIdAndOrganization(templateId, organizationId);
        if (!existing) {
            throw this._createError("Template not found", 404, "TEMPLATE_NOT_FOUND");
        }

        await inviteTemplateRepository.softDeleteTemplate(templateId, organizationId);
        return { deleted: true, templateId };
    }
}

module.exports = new OrganizationTemplateService();
