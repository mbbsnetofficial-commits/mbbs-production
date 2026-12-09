"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const PARTNERSHIP_STATUS = {
    ACTIVE: "active",
    SUSPENDED: "suspended",
    INACTIVE: "inactive"
};

const PARTNERSHIP_VERIFICATION_STATUS = {
    PENDING_VERIFICATION: "pending_verification",
    VERIFIED: "verified",
    REJECTED: "rejected",
    EXPIRED: "expired",
    SUSPENDED: "suspended"
};

const PARTNERSHIP_TYPE = {
    DIRECT_REPRESENTATIVE: "DIRECT_REPRESENTATIVE",
    REGIONAL_OFFICE: "REGIONAL_OFFICE",
    SUPER_AGENT: "SUPER_AGENT",
    AUTHORIZED_PARTNER: "AUTHORIZED_PARTNER"
};

const proofDocumentSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    document_type: {
        type: String,
        enum: ["AUTHORIZATION_LETTER", "REPRESENTATION_AGREEMENT", "MOU", "CERTIFICATE_OF_APPOINTMENT", "OTHER"],
        default: "AUTHORIZATION_LETTER"
    },
    file_url: { type: String, required: true },
    file_name: { type: String, default: "" },
    uploaded_at: { type: Date, default: Date.now }
}, { _id: true });

const agencyUniversityPartnershipSchema = new mongoose.Schema({
    partnership_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    agency_id: {
        type: String,
        required: [true, "Agency ID is required"],
        trim: true,
        index: true
    },
    university_id: {
        type: String,
        required: [true, "University ID is required"],
        trim: true,
        index: true
    },
    university_name: {
        type: String,
        required: [true, "University name is required"],
        trim: true
    },
    university_slug: {
        type: String,
        trim: true,
        default: ""
    },
    country: {
        type: String,
        trim: true,
        default: ""
    },
    campus: {
        type: String,
        trim: true,
        default: "Main Campus"
    },
    course_id: {
        type: String,
        default: null
    },
    course_name: {
        type: String,
        default: "MBBS / General Medicine (MD)"
    },
    degree_type: {
        type: String,
        default: "MBBS"
    },
    partnership_type: {
        type: String,
        enum: Object.values(PARTNERSHIP_TYPE),
        default: PARTNERSHIP_TYPE.AUTHORIZED_PARTNER
    },
    verification_status: {
        type: String,
        enum: Object.values(PARTNERSHIP_VERIFICATION_STATUS),
        default: PARTNERSHIP_VERIFICATION_STATUS.PENDING_VERIFICATION,
        index: true
    },
    status: {
        type: String,
        enum: Object.values(PARTNERSHIP_STATUS),
        default: PARTNERSHIP_STATUS.ACTIVE,
        index: true
    },
    validity_start_date: {
        type: Date,
        required: [true, "Validity start date is required"]
    },
    validity_end_date: {
        type: Date,
        required: [true, "Validity end date is required"]
    },
    supported_intakes: [{
        type: String,
        trim: true
    }],
    application_availability: {
        is_available: { type: Boolean, default: true },
        turnaround_days: { type: Number, default: 7 },
        processing_fee_usd: { type: Number, default: 0 },
        service_notes: { type: String, default: "" }
    },
    proof_documents: [proofDocumentSchema],
    rejection_reason: {
        type: String,
        default: null
    },
    suspension_reason: {
        type: String,
        default: null
    },
    verified_by: {
        type: String,
        default: null
    },
    verified_at: {
        type: Date,
        default: null
    }
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    autoIndex: false,
    autoCreate: false
});

agencyUniversityPartnershipSchema.index({ agency_id: 1, university_id: 1 }, { unique: true });
agencyUniversityPartnershipSchema.index({ university_id: 1, verification_status: 1, validity_end_date: 1 });
agencyUniversityPartnershipSchema.index({ verification_status: 1, status: 1 });

// Helper to check validity dynamically
agencyUniversityPartnershipSchema.methods.checkValidity = function () {
    const now = new Date();
    if (this.verification_status !== PARTNERSHIP_VERIFICATION_STATUS.VERIFIED) {
        return { is_valid: false, reason: `Verification status is ${this.verification_status}` };
    }
    if (this.status !== PARTNERSHIP_STATUS.ACTIVE) {
        return { is_valid: false, reason: `Partnership is ${this.status}` };
    }
    if (now < this.validity_start_date) {
        return { is_valid: false, reason: "Partnership validity start date is in the future" };
    }
    if (now > this.validity_end_date) {
        return { is_valid: false, reason: "Partnership has expired" };
    }
    return { is_valid: true, reason: "Active and verified" };
};

const AgencyUniversityPartnership = cseConnection.model("AgencyUniversityPartnership", agencyUniversityPartnershipSchema, "agency_university_partnerships");

module.exports = {
    AgencyUniversityPartnership,
    PARTNERSHIP_STATUS,
    PARTNERSHIP_VERIFICATION_STATUS,
    PARTNERSHIP_TYPE
};

