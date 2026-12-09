"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const APPLICATION_STATUS = {
    DRAFT: "draft",
    PROFILE_INCOMPLETE: "profile_incomplete",
    DOCUMENTS_PENDING: "documents_pending",
    UNDER_INTERNAL_REVIEW: "under_internal_review",
    READY_TO_SUBMIT: "ready_to_submit",
    SUBMITTED: "submitted",
    UNIVERSITY_ACKNOWLEDGED: "university_acknowledged",
    UNDER_UNIVERSITY_REVIEW: "under_university_review",
    ADDITIONAL_INFORMATION_REQUIRED: "additional_information_required",
    CONDITIONAL_OFFER: "conditional_offer",
    OFFER_RECEIVED: "offer_received",
    OFFER_ACCEPTED: "offer_accepted",
    PAYMENT_PENDING: "payment_pending",
    PAYMENT_COMPLETED: "payment_completed",
    ADMISSION_CONFIRMED: "admission_confirmed",
    REJECTED: "rejected",
    WITHDRAWN: "withdrawn",
    CANCELLED: "cancelled"
};

const documentItemSchema = new mongoose.Schema({
    document_type: {
        type: String,
        required: true,
        enum: [
            "PASSPORT",
            "10TH_MARKSHEET",
            "12TH_PCB_MARKSHEET",
            "NEET_SCORECARD",
            "BIRTH_CERTIFICATE",
            "MEDICAL_FITNESS_CERTIFICATE",
            "PASSPORT_SIZE_PHOTO",
            "POLICE_CLEARANCE",
            "BANK_STATEMENT",
            "OTHER"
        ]
    },
    title: { type: String, required: true },
    is_required: { type: Boolean, default: true },
    is_uploaded: { type: Boolean, default: false },
    file_url: { type: String, default: null },
    file_name: { type: String, default: null },
    verification_status: {
        type: String,
        enum: ["pending", "verified", "rejected"],
        default: "pending"
    },
    rejection_reason: { type: String, default: null },
    verified_by: { type: String, default: null },
    verified_at: { type: Date, default: null },
    uploaded_at: { type: Date, default: null }
}, { _id: true });

const statusHistorySchema = new mongoose.Schema({
    previous_status: { type: String, default: null },
    new_status: { type: String, required: true },
    changed_by_member_id: { type: String, required: true },
    changed_by_agency_id: { type: String, required: true },
    changed_by_name: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now },
    remarks: { type: String, default: "" }
}, { _id: true });

const applicationSchema = new mongoose.Schema({
    application_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    student_lead_id: {
        type: String,
        required: [true, "Student lead ID is required"],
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
    processing_desk: {
        type: String,
        default: "MBBS_NET_CENTRAL_DESK",
        trim: true,
        index: true
    },
    processing_agency_id: {
        type: String,
        trim: true,
        default: "MBBS_NET_CENTRAL_DESK",
        index: true
    },
    collaboration_id: {
        type: String,
        trim: true,
        default: null,
        index: true
    },
    counsellor_id: {
        type: String,
        trim: true,
        default: null,
        index: true
    },
    internal_assignment: {
        assigned_officer_id: { type: String, default: null, index: true },
        assigned_officer_name: { type: String, default: null },
        assigned_at: { type: Date, default: null },
        priority: {
            type: String,
            enum: ["standard", "urgent", "critical"],
            default: "standard"
        }
    },
    dispatch_details: {
        dispatched_to_university_at: { type: Date, default: null },
        dispatched_by_officer_id: { type: String, default: null },
        university_submission_reference: { type: String, default: null },
        university_portal_url: { type: String, default: null },
        notes: { type: String, default: "" }
    },
    university_id: {
        type: String,
        required: [true, "University ID is required"],
        trim: true,
        index: true
    },
    university_name: {
        type: String,
        required: true,
        trim: true
    },
    country: {
        type: String,
        default: "International",
        trim: true
    },
    course_id: {
        type: String,
        default: null
    },
    course_name: {
        type: String,
        default: "MBBS / General Medicine (MD)",
        trim: true
    },
    degree_type: {
        type: String,
        default: "MBBS",
        trim: true
    },
    intake: {
        type: String,
        required: [true, "Intake is required"],
        trim: true
    },
    status: {
        type: String,
        enum: Object.values(APPLICATION_STATUS),
        default: APPLICATION_STATUS.DRAFT,
        index: true
    },
    submission_details: {
        submitted_at: { type: Date, default: null },
        submitted_by_member_id: { type: String, default: null },
        submitted_by_name: { type: String, default: null },
        submission_reference: { type: String, default: null },
        university_acknowledgement_date: { type: Date, default: null }
    },
    document_checklist: [documentItemSchema],
    status_history: [statusHistorySchema],
    financials: {
        annual_tuition_fee_usd: { type: Number, default: 0 },
        application_fee_usd: { type: Number, default: 0 },
        deposit_paid_usd: { type: Number, default: 0 }
    }
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    autoIndex: false,
    autoCreate: false
});

// Synchronize agency_id and source_agency_id for Hub-and-Spoke and backwards compatibility
applicationSchema.pre("save", function () {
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

applicationSchema.index({ agency_id: 1, status: 1 });
applicationSchema.index({ source_agency_id: 1, status: 1 });
applicationSchema.index({ processing_agency_id: 1, status: 1 });
applicationSchema.index({ counsellor_id: 1, status: 1 });
applicationSchema.index({ "internal_assignment.assigned_officer_id": 1, status: 1 });
applicationSchema.index({ student_lead_id: 1, university_id: 1, intake: 1 });

const Application = cseConnection.model("Application", applicationSchema, "applications");

module.exports = {
    Application,
    APPLICATION_STATUS
};

