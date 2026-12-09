"use strict";

const offerService = require("../../services/b2b-services/offer.service");

class OfferController {
    /**
     * POST /api/v1/offers
     * Issue an admission offer letter
     */
    async issueOffer(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;

            const offer = await offerService.issueOffer(agencyId, userMember, req.body);

            return res.status(201).json({
                status: "success",
                message: "Admission offer issued successfully.",
                data: { offer }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to issue admission offer."
            });
        }
    }

    /**
     * GET /api/v1/offers
     * List offers with role and agency scoping
     */
    async listOffers(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;

            const result = await offerService.listOffers(agencyId, userMember, req.query);

            return res.status(200).json({
                status: "success",
                data: result
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to list offers."
            });
        }
    }

    /**
     * GET /api/v1/offers/:offerId
     * Get single offer details
     */
    async getOfferById(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { offerId } = req.params;

            const offer = await offerService.getOfferById(offerId, agencyId, userMember);

            return res.status(200).json({
                status: "success",
                data: { offer }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to retrieve offer."
            });
        }
    }

    /**
     * PATCH /api/v1/offers/:offerId/conditions/:conditionId
     * Update condition status / proof
     */
    async updateConditionStatus(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { offerId, conditionId } = req.params;

            const offer = await offerService.updateConditionStatus(offerId, agencyId, userMember, conditionId, req.body);

            return res.status(200).json({
                status: "success",
                message: "Offer condition updated successfully.",
                data: { offer }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to update offer condition."
            });
        }
    }

    /**
     * POST /api/v1/offers/:offerId/accept
     * Student accepts admission offer
     */
    async acceptOffer(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { offerId } = req.params;

            const offer = await offerService.acceptOffer(offerId, agencyId, userMember, req.body);

            return res.status(200).json({
                status: "success",
                message: "Admission offer accepted successfully.",
                data: { offer }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to accept offer."
            });
        }
    }

    /**
     * POST /api/v1/offers/:offerId/reject
     * Student rejects admission offer
     */
    async rejectOffer(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { offerId } = req.params;

            const offer = await offerService.rejectOffer(offerId, agencyId, userMember, req.body);

            return res.status(200).json({
                status: "success",
                message: "Admission offer rejected.",
                data: { offer }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to reject offer."
            });
        }
    }

    /**
     * POST /api/v1/offers/:offerId/deposit
     * Record deposit payment
     */
    async recordDepositPayment(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { offerId } = req.params;

            const offer = await offerService.recordDepositPayment(offerId, agencyId, userMember, req.body);

            return res.status(200).json({
                status: "success",
                message: "Deposit payment recorded successfully.",
                data: { offer }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to record deposit payment."
            });
        }
    }

    /**
     * POST /api/v1/offers/:offerId/confirm-admission
     * Confirm final admission
     */
    async confirmAdmission(req, res) {
        try {
            const agencyId = req.agencyMember.agency_id;
            const userMember = req.agencyMember;
            const { offerId } = req.params;

            const offer = await offerService.confirmAdmission(offerId, agencyId, userMember, req.body);

            return res.status(200).json({
                status: "success",
                message: "University admission officially confirmed.",
                data: { offer }
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                status: "fail",
                message: error.message || "Failed to confirm admission."
            });
        }
    }
}

module.exports = new OfferController();

