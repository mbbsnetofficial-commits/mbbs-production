"use strict";

const applicationService = require("../../services/b2b-services/application.service");

class ApplicationController {
    /**
     * POST /api/v1/applications
     * Create a new university application
     */
    async createApplication(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;

            const application = await applicationService.createApplication(agencyId, userMember, req.body);

            return res.status(201).json({
                status: "success",
                message: "University application created successfully. Document checklist initialized.",
                data: { application }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to create application."
            });
        }
    }

    /**
     * GET /api/v1/applications
     * List applications with role scoping
     */
    async listApplications(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;

            const result = await applicationService.listApplications(agencyId, userMember, req.query);

            return res.status(200).json({
                status: "success",
                data: result
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to list applications."
            });
        }
    }

    /**
     * GET /api/v1/applications/:applicationId
     * Get single application details with student dossier
     */
    async getApplicationById(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { applicationId } = req.params;

            const application = await applicationService.getApplicationById(applicationId, agencyId, userMember);

            return res.status(200).json({
                status: "success",
                data: { application }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve application."
            });
        }
    }

    /**
     * POST /api/v1/applications/:applicationId/documents
     * Upload document to the checklist
     */
    async uploadDocument(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { applicationId } = req.params;

            const checklist = await applicationService.uploadChecklistDocument(applicationId, agencyId, userMember, req.body);

            return res.status(200).json({
                status: "success",
                message: "Document uploaded to checklist successfully.",
                data: { document_checklist: checklist }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to upload document."
            });
        }
    }

    /**
     * PATCH /api/v1/applications/:applicationId/documents/verify
     * Audit and verify/reject a checklist document
     */
    async verifyDocument(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { applicationId } = req.params;

            const checklist = await applicationService.verifyChecklistDocument(applicationId, agencyId, userMember, req.body);

            return res.status(200).json({
                status: "success",
                message: "Checklist document verification status updated.",
                data: { document_checklist: checklist }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to verify document."
            });
        }
    }

    /**
     * POST /api/v1/applications/:applicationId/submit
     * Submit application to university admissions office
     */
    async submitApplication(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { applicationId } = req.params;

            const application = await applicationService.submitApplication(applicationId, agencyId, userMember, req.body);

            return res.status(200).json({
                status: "success",
                message: "Application submitted to university admissions office successfully.",
                data: { application }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to submit application."
            });
        }
    }

    /**
     * PATCH /api/v1/applications/:applicationId/status
     * Transition application processing status
     */
    async updateStatus(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { applicationId } = req.params;

            const application = await applicationService.updateApplicationStatus(applicationId, agencyId, userMember, req.body);

            return res.status(200).json({
                status: "success",
                message: "Application status updated successfully.",
                data: { application }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to update status."
            });
        }
    }

    /**
     * POST /api/v1/applications/:applicationId/comments
     * Add scoped communication comment
     */
    async addComment(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { applicationId } = req.params;

            const comment = await applicationService.addComment(applicationId, agencyId, userMember, req.body);

            return res.status(201).json({
                status: "success",
                message: "Comment posted successfully.",
                data: { comment }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to post comment."
            });
        }
    }

    /**
     * GET /api/v1/applications/:applicationId/comments
     * List scoped comments
     */
    async listComments(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { applicationId } = req.params;

            const comments = await applicationService.listComments(applicationId, agencyId, userMember);

            return res.status(200).json({
                status: "success",
                data: {
                    total: comments.length,
                    comments
                }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to list comments."
            });
        }
    }
}

module.exports = new ApplicationController();

