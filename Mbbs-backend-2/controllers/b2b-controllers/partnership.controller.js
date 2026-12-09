"use strict";

const partnershipService = require("../../services/b2b-services/partnership.service");

class PartnershipController {
    /**
     * POST /api/v1/partnerships
     * Register a new university partnership claim
     */
    async registerPartnership(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const partnership = await partnershipService.registerPartnership(agencyId, req.body);

            return res.status(201).json({
                status: "success",
                message: "University partnership registered successfully; pending administrative verification.",
                data: { partnership }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to register university partnership."
            });
        }
    }

    /**
     * GET /api/v1/partnerships
     * List all partnerships for authenticated agency
     */
    async listPartnerships(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const filters = {
                status: req.query.status,
                verification_status: req.query.verification_status
            };

            const partnerships = await partnershipService.getAgencyPartnerships(agencyId, filters);

            return res.status(200).json({
                status: "success",
                data: {
                    total: partnerships.length,
                    partnerships
                }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve agency partnerships."
            });
        }
    }

    /**
     * GET /api/v1/partnerships/:partnershipId
     * Get single partnership details
     */
    async getPartnershipById(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const { partnershipId } = req.params;

            const partnership = await partnershipService.getPartnershipById(partnershipId, agencyId, false);

            return res.status(200).json({
                status: "success",
                data: { partnership }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve partnership details."
            });
        }
    }

    /**
     * PUT /api/v1/partnerships/:partnershipId
     * Update partnership operational details
     */
    async updatePartnership(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const { partnershipId } = req.params;

            const updatedPartnership = await partnershipService.updatePartnership(partnershipId, agencyId, req.body);

            return res.status(200).json({
                status: "success",
                message: "Partnership details updated successfully.",
                data: { partnership: updatedPartnership }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to update partnership."
            });
        }
    }

    /**
     * POST /api/v1/partnerships/:partnershipId/documents
     * Upload proof document for university partnership
     */
    async uploadProofDocument(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const { partnershipId } = req.params;

            const documents = await partnershipService.uploadProofDocument(partnershipId, agencyId, req.body);

            return res.status(201).json({
                status: "success",
                message: "Proof document uploaded successfully.",
                data: { proof_documents: documents }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to upload proof document."
            });
        }
    }
}

module.exports = new PartnershipController();

