"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const OFFER_TYPE = {
    CONDITIONAL: "conditional",
    UNCONDITIONAL: "unconditional"
};

const OFFER_STATUS = {
    ISSUED: "issued",
    ACCEPTED: "accepted",
    REJECTED: "rejected",
    EXPIRED: "expired",
    CONFIRMED: "confirmed",
    WITHDRAWN: "withdrawn"
};

const conditionItemSchema = new mongoose.Schema({
    condition_id: { type: String, required: true },
    condition_text: { type: String, required: true, trim: true },
    is_met: { type: Boolean, default: false },
    met_at: { type: Date, default: null },
    verified_by: { type: String, default: null },
    proof_url: { type: String, default: null }
}, { _id: false });

const offerStatusHistorySchema = new mongoose.Schema({
    previous_status: { type: String, default: null },
    new_status: { type: String, required: true },
    changed_by_member_id: { type: String, required: true },
    changed_by_agency_id: { type: String, required: true },
    changed_by_name: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now },
    remarks: { type: String, default: "" }
}, { _id: false });

const applicationOfferSchema = new mongoose.Schema({
    offer_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    application_id: {
        type: String,
        required: [true, "Application ID is required"],
        trim: true,
        index: true
    },
    student_lead_id: {
        type: String,
        required: [true, "Student Lead ID is required"],
        trim: true,
        index: true
    },
    agency_id: {
        type: String,
        trim: true,
        index: true
    },
    source_agency_id: {
        type: String,
        trim: true,
        index: true
    },
    processing_agency_id: {
        type: String,
        trim: true,
        default: "MBBS_NET_CENTRAL_DESK",
        index: true
    },
    issued_by_type: {
        type: String,
        enum: ["INTERNAL_DESK", "AGENCY_DESK"],
        default: "INTERNAL_DESK"
    },
    issued_by_officer_id: {
        type: String,
        default: null
    },
    issued_by_officer_name: {
        type: String,
        default: null
    },
    collaboration_id: {
        type: String,
        default: null,
        index: true
    },
    university_id: {
        type: String,
        required: [true, "University ID is required"],
        trim: true
    },
    university_name: {
        type: String,
        required: true,
        trim: true
    },
    course_name: {
        type: String,
        default: "MBBS / General Medicine (MD)"
    },
    degree_type: {
        type: String,
        default: "MBBS"
    },
    intake: {
        type: String,
        required: true,
        trim: true
    },
    offer_type: {
        type: String,
        enum: Object.values(OFFER_TYPE),
        required: true,
        default: OFFER_TYPE.CONDITIONAL
    },
    conditions: [conditionItemSchema],
    financials: {
        tuition_fee_currency: { type: String, default: "USD" },
        annual_tuition_fee: { type: Number, required: true },
        total_course_fee: { type: Number, default: 0 },
        deposit_required: { type: Boolean, default: false },
        deposit_amount: { type: Number, default: 0 },
        deposit_currency: { type: String, default: "USD" },
        deposit_deadline: { type: Date, default: null },
        deposit_paid: { type: Boolean, default: false },
        deposit_paid_at: { type: Date, default: null },
        deposit_payment_reference: { type: String, default: null },
        scholarship_granted: { type: Boolean, default: false },
        scholarship_amount: { type: Number, default: 0 },
        scholarship_notes: { type: String, default: "" }
    },
    offer_letter: {
        file_url: { type: String, required: true },
        file_name: { type: String, default: "offer_letter.pdf" },
        issued_date: { type: Date, default: Date.now },
        expiry_date: { type: Date, required: true }
    },
    student_acceptance: {
        status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
        accepted_at: { type: Date, default: null },
        signed_offer_url: { type: String, default: null },
        rejection_reason: { type: String, default: null },
        actioned_by_name: { type: String, default: null }
    },
    status: {
        type: String,
        enum: Object.values(OFFER_STATUS),
        default: OFFER_STATUS.ISSUED,
        index: true
    },
    status_history: [offerStatusHistorySchema]
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    autoIndex: false,
    autoCreate: false
});

// Synchronize agency_id and source_agency_id for Hub-and-Spoke and backwards compatibility
applicationOfferSchema.pre("save", function () {
    if (!this.agency_id && this.source_agency_id) {
        this.agency_id = this.source_agency_id;
    }
    if (!this.source_agency_id && this.agency_id) {
        this.source_agency_id = this.agency_id;
    }
    if (!this.processing_agency_id) {
        this.processing_agency_id = "MBBS_NET_CENTRAL_DESK";
    }
});

applicationOfferSchema.index({ application_id: 1, status: 1 });
applicationOfferSchema.index({ agency_id: 1, status: 1 });
applicationOfferSchema.index({ source_agency_id: 1, status: 1 });
applicationOfferSchema.index({ processing_agency_id: 1, status: 1 });
applicationOfferSchema.index({ student_lead_id: 1 });

const ApplicationOffer = cseConnection.model("ApplicationOffer", applicationOfferSchema, "application_offers");

module.exports = {
    ApplicationOffer,
    OFFER_TYPE,
    OFFER_STATUS
};

