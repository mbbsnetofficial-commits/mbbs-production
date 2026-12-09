"use strict";

const express = require("express");
const router = express.Router();
const offerController = require("../../controllers/b2b-controllers/offer.controller");
const { protectAgency, allowAgencyOrInternalOps } = require("../../middleware/b2b-middleware/agencyAuth.middleware");

// Unified Auth: Accepts authenticated Agency Members and Internal Operations Staff
router.use(allowAgencyOrInternalOps);

// Issue and list admission offers
router.route("/")
    .post(offerController.issueOffer)
    .get(offerController.listOffers);

// Single offer details
router.get("/:offerId", offerController.getOfferById);

// Condition fulfillment
router.patch("/:offerId/conditions/:conditionId", offerController.updateConditionStatus);

// Student offer acceptance & rejection
router.post("/:offerId/accept", offerController.acceptOffer);
router.post("/:offerId/reject", offerController.rejectOffer);

// Deposit & confirmation
router.post("/:offerId/deposit", offerController.recordDepositPayment);
router.post("/:offerId/confirm-admission", offerController.confirmAdmission);

module.exports = router;

