"use strict";

const counsellorLeadService = require("../../services/b2b-services/counsellorLead.service");

class StudentLeadController {
    /**
     * POST /api/v1/agency/students
     * Register a new student lead
     */
    async registerStudentLead(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const authorMember = req.agencyMember;

            const lead = await counsellorLeadService.registerStudentLead(agencyId, req.body, authorMember);

            return res.status(201).json({
                status: "success",
                message: "Student lead registered successfully.",
                data: { lead }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to register student lead."
            });
        }
    }

    /**
     * GET /api/v1/agency/students
     * List agency student leads with counsellor isolation
     */
    async listStudentLeads(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;

            const result = await counsellorLeadService.listStudentLeads(agencyId, userMember, req.query);

            return res.status(200).json({
                status: "success",
                data: result
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to list student leads."
            });
        }
    }

    /**
     * GET /api/v1/agency/students/:leadId
     * Get single student lead details
     */
    async getStudentLeadById(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { leadId } = req.params;

            const lead = await counsellorLeadService.getStudentLeadById(agencyId, userMember, leadId);

            return res.status(200).json({
                status: "success",
                data: { lead }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve student lead."
            });
        }
    }

    /**
     * PUT /api/v1/agency/students/:leadId
     * Update student lead information
     */
    async updateStudentLead(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { leadId } = req.params;

            const updatedLead = await counsellorLeadService.updateStudentLead(agencyId, userMember, leadId, req.body);

            return res.status(200).json({
                status: "success",
                message: "Student lead updated successfully.",
                data: { lead: updatedLead }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to update student lead."
            });
        }
    }

    /**
     * POST /api/v1/agency/students/:leadId/notes
     * Add a counseling session note
     */
    async addCounsellorNote(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { leadId } = req.params;
            const { note } = req.body;

            const notes = await counsellorLeadService.addCounsellorNote(agencyId, userMember, leadId, note);

            return res.status(201).json({
                status: "success",
                message: "Note added to student profile.",
                data: { notes }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to add note."
            });
        }
    }

    /**
     * POST /api/v1/agency/students/:leadId/consent/revoke
     * Revoke student representation consent
     */
    async revokeStudentConsent(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { leadId } = req.params;

            const updatedLead = await counsellorLeadService.revokeStudentConsent(agencyId, userMember, leadId, req.body);

            return res.status(200).json({
                status: "success",
                message: "Student representation consent successfully revoked.",
                data: { lead: updatedLead }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to revoke student consent."
            });
        }
    }
}

module.exports = new StudentLeadController();

