"use strict";

const counsellorLeadService = require("../../services/b2b-services/counsellorLead.service");

class CounsellorController {
    /**
     * POST /api/v1/agency/counsellors
     * Create a new counsellor
     */
    async createCounsellor(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const counsellor = await counsellorLeadService.createCounsellor(agencyId, req.body);

            return res.status(201).json({
                status: "success",
                message: "Counsellor created successfully.",
                data: { counsellor }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to create counsellor."
            });
        }
    }

    /**
     * GET /api/v1/agency/counsellors
     * List agency counsellors with caseload
     */
    async listCounsellors(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const counsellors = await counsellorLeadService.listCounsellors(agencyId);

            return res.status(200).json({
                status: "success",
                data: {
                    total: counsellors.length,
                    counsellors
                }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve counsellors."
            });
        }
    }

    /**
     * PATCH /api/v1/agency/counsellors/:counsellorId/status
     * Toggle active/inactive status
     */
    async updateCounsellorStatus(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const { counsellorId } = req.params;
            const { is_active } = req.body;

            const counsellor = await counsellorLeadService.updateCounsellorStatus(agencyId, counsellorId, is_active);

            return res.status(200).json({
                status: "success",
                message: `Counsellor ${is_active ? "activated" : "deactivated"} successfully.`,
                data: { counsellor }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to update counsellor status."
            });
        }
    }

    /**
     * POST /api/v1/agency/counsellors/reassign
     * Reassign students between counsellors
     */
    async reassignStudents(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const result = await counsellorLeadService.reassignStudents(agencyId, req.body);

            return res.status(200).json({
                status: "success",
                message: `Successfully reassigned ${result.reassigned_count} student lead(s).`,
                data: result
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to reassign students."
            });
        }
    }

    /**
     * GET /api/v1/agency/counsellors/:counsellorId/performance
     * Performance & pipeline metrics
     */
    async getCounsellorPerformance(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const { counsellorId } = req.params;

            const metrics = await counsellorLeadService.getCounsellorPerformance(agencyId, counsellorId);

            return res.status(200).json({
                status: "success",
                data: metrics
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve counsellor performance."
            });
        }
    }
}

module.exports = new CounsellorController();

