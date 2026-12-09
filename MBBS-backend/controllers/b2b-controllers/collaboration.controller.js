"use strict";

const collaborationService = require("../../services/b2b-services/collaboration.service");

class CollaborationController {
    /**
     * POST /api/v1/collaborations
     * Create a new bilateral collaboration request
     */
    async createCollaboration(req, res) {
        try {
            const sourceAgencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;

            const collaboration = await collaborationService.createCollaborationRequest(
                sourceAgencyId,
                userMember,
                req.body
            );

            return res.status(201).json({
                status: "success",
                message: "Collaboration request submitted successfully.",
                data: { collaboration }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to create collaboration request."
            });
        }
    }

    /**
     * GET /api/v1/collaborations
     * List agency collaborations (all, incoming, or outgoing)
     */
    async listCollaborations(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const direction = req.query.direction || "all";

            const result = await collaborationService.listCollaborations(agencyId, direction, req.query);

            return res.status(200).json({
                status: "success",
                data: result
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to list collaborations."
            });
        }
    }

    /**
     * GET /api/v1/collaborations/:collaborationId
     * Get single collaboration details with student summary
     */
    async getCollaborationById(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const { collaborationId } = req.params;

            const collaboration = await collaborationService.getCollaborationById(collaborationId, agencyId);

            return res.status(200).json({
                status: "success",
                data: { collaboration }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve collaboration details."
            });
        }
    }

    /**
     * POST /api/v1/collaborations/:collaborationId/counter-offer
     * Propose counter commercial terms (Bilateral Negotiation)
     */
    async proposeCounterOffer(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { collaborationId } = req.params;

            const updatedCollab = await collaborationService.proposeCounterCommercials(
                collaborationId,
                agencyId,
                userMember,
                req.body
            );

            return res.status(200).json({
                status: "success",
                message: "Counter proposal submitted successfully.",
                data: { collaboration: updatedCollab }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to submit counter proposal."
            });
        }
    }

    /**
     * POST /api/v1/collaborations/:collaborationId/accept
     * Accept collaboration agreement (Becomes ACTIVE when both accept)
     */
    async acceptCollaboration(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { collaborationId } = req.params;

            const updatedCollab = await collaborationService.acceptCollaboration(
                collaborationId,
                agencyId,
                userMember
            );

            return res.status(200).json({
                status: "success",
                message: updatedCollab.status === "active"
                    ? "Both agencies have confirmed acceptance. Collaboration is now ACTIVE."
                    : "Agreement terms accepted. Awaiting partner agency confirmation.",
                data: { collaboration: updatedCollab }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to accept collaboration."
            });
        }
    }

    /**
     * POST /api/v1/collaborations/:collaborationId/reject
     * Reject collaboration request (Partner Agency)
     */
    async rejectCollaboration(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { collaborationId } = req.params;
            const { reason } = req.body;

            const rejectedCollab = await collaborationService.rejectCollaboration(
                collaborationId,
                agencyId,
                userMember,
                reason
            );

            return res.status(200).json({
                status: "success",
                message: "Collaboration request rejected.",
                data: { collaboration: rejectedCollab }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to reject collaboration."
            });
        }
    }

    /**
     * POST /api/v1/collaborations/:collaborationId/cancel
     * Cancel collaboration request (Source Agency)
     */
    async cancelCollaboration(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { collaborationId } = req.params;
            const { reason } = req.body;

            const cancelledCollab = await collaborationService.cancelCollaboration(
                collaborationId,
                agencyId,
                userMember,
                reason
            );

            return res.status(200).json({
                status: "success",
                message: "Collaboration request cancelled.",
                data: { collaboration: cancelledCollab }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to cancel collaboration."
            });
        }
    }

    /**
     * POST /api/v1/collaborations/:collaborationId/complete
     * Complete collaboration lifecycle upon fulfillment of processing responsibilities
     */
    async completeCollaboration(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { collaborationId } = req.params;

            const completedCollab = await collaborationService.completeCollaboration(
                collaborationId,
                agencyId,
                userMember,
                req.body
            );

            return res.status(200).json({
                status: "success",
                message: "Collaboration agreement successfully marked as completed.",
                data: { collaboration: completedCollab }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to complete collaboration."
            });
        }
    }
}

module.exports = new CollaborationController();

