"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const COLLABORATION_STATUS = {
    DRAFT: "draft",
    REQUESTED: "requested",
    UNDER_REVIEW: "under_review",
    NEGOTIATION: "negotiation",
    AGREEMENT_PENDING: "agreement_pending",
    ACCEPTED: "accepted",
    ACTIVE: "active",
    COMPLETED: "completed",
    REJECTED: "rejected",
    CANCELLED: "cancelled",
    DISPUTED: "disputed"
};

const PAYMENT_MILESTONES = {
    ON_OFFER: "ON_OFFER",
    ON_VISA: "ON_VISA",
    ON_ENROLMENT: "ON_ENROLMENT",
    ON_COMMISSION_RECEIVED: "ON_COMMISSION_RECEIVED"
};

const counterProposalSchema = new mongoose.Schema({
    proposed_by_agency_id: { type: String, required: true },
    source_agency_share_percentage: { type: Number, required: true },
    processing_agency_share_percentage: { type: Number, required: true },
    service_fee_usd: { type: Number, default: 0 },
    notes: { type: String, default: "" },
    proposed_at: { type: Date, default: Date.now }
}, { _id: true });

const timelineEventSchema = new mongoose.Schema({
    action: { type: String, required: true },
    performed_by_agency_id: { type: String, required: true },
    performed_by_member_id: { type: String, required: true },
    performed_by_name: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now },
    notes: { type: String, default: "" }
}, { _id: true });

const agencyCollaborationSchema = new mongoose.Schema({
    collaboration_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    source_agency_id: {
        type: String,
        required: [true, "Source agency ID is required (Lead Owner)"],
        trim: true,
        index: true
    },
    processing_agency_id: {
        type: String,
        required: [true, "Processing agency ID is required (University Partner)"],
        trim: true,
        index: true
    },
    student_lead_id: {
        type: String,
        required: [true, "Student lead ID is required"],
        trim: true,
        index: true
    },
    partnership_id: {
        type: String,
        required: [true, "Partnership ID is required"],
        trim: true,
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
    course_id: {
        type: String,
        default: null
    },
    course_name: {
        type: String,
        default: "MBBS / General Medicine (MD)"
    },
    intake: {
        type: String,
        required: [true, "Target intake is required"],
        trim: true
    },
    application_scope: {
        responsibilities_source_agency: [{
            type: String,
            trim: true
        }],
        responsibilities_processing_agency: [{
            type: String,
            trim: true
        }],
        special_instructions: {
            type: String,
            default: ""
        }
    },
    commercial_terms: {
        total_expected_commission_usd: {
            type: Number,
            default: 0
        },
        source_agency_share_percentage: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
            default: 60
        },
        processing_agency_share_percentage: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
            default: 40
        },
        service_fee_usd: {
            type: Number,
            default: 0
        },
        payment_milestone: {
            type: String,
            enum: Object.values(PAYMENT_MILESTONES),
            default: PAYMENT_MILESTONES.ON_ENROLMENT
        }
    },
    status: {
        type: String,
        enum: Object.values(COLLABORATION_STATUS),
        default: COLLABORATION_STATUS.REQUESTED,
        index: true
    },
    rejection_reason: {
        type: String,
        default: null
    },
    cancellation_reason: {
        type: String,
        default: null
    },
    counter_proposals: [counterProposalSchema],
    agreement_acceptance: {
        source_agency_accepted: { type: Boolean, default: false },
        source_agency_accepted_at: { type: Date, default: null },
        source_agency_accepted_by: { type: String, default: null },
        processing_agency_accepted: { type: Boolean, default: false },
        processing_agency_accepted_at: { type: Date, default: null },
        processing_agency_accepted_by: { type: String, default: null }
    },
    student_consent_verified: {
        type: Boolean,
        default: true
    },
    timeline: [timelineEventSchema]
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    autoIndex: false,
    autoCreate: false
});

agencyCollaborationSchema.index({ source_agency_id: 1, status: 1 });
agencyCollaborationSchema.index({ processing_agency_id: 1, status: 1 });
agencyCollaborationSchema.index({ student_lead_id: 1, university_id: 1, intake: 1 });

const AgencyCollaboration = cseConnection.model("AgencyCollaboration", agencyCollaborationSchema, "collaboration_requests");

module.exports = {
    AgencyCollaboration,
    COLLABORATION_STATUS,
    PAYMENT_MILESTONES
};

