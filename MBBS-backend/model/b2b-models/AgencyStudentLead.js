"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const LEAD_STATUS = {
    NEW_LEAD: "new_lead",
    COUNSELING: "counseling",
    DOCUMENTS_PENDING: "documents_pending",
    SHORTLISTED: "shortlisted",
    APPLICATION_SUBMITTED: "application_submitted",
    ADMITTED: "admitted",
    INACTIVE: "inactive"
};

const NEET_STATUS = {
    QUALIFIED: "QUALIFIED",
    NOT_QUALIFIED: "NOT_QUALIFIED",
    APPEARING: "APPEARING",
    NOT_APPEARED: "NOT_APPEARED"
};

const counsellorNoteSchema = new mongoose.Schema({
    note: { type: String, required: true, trim: true },
    author_id: { type: String, required: true },
    author_name: { type: String, required: true },
    created_at: { type: Date, default: Date.now }
}, { _id: true });

const agencyStudentLeadSchema = new mongoose.Schema({
    lead_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    student_id: {
        type: String,
        trim: true,
        default: null,
        index: true
    },
    agency_id: {
        type: String,
        required: [true, "Agency ID is required"],
        trim: true,
        index: true
    },
    assigned_counsellor_id: {
        type: String,
        trim: true,
        default: null,
        index: true
    },
    first_name: {
        type: String,
        required: [true, "First name is required"],
        trim: true
    },
    last_name: {
        type: String,
        required: [true, "Last name is required"],
        trim: true
    },
    email: {
        type: String,
        required: [true, "Student email is required"],
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: [true, "Phone number is required"],
        trim: true
    },
    country_code: {
        type: String,
        default: "+91",
        trim: true
    },
    date_of_birth: {
        type: Date,
        default: null
    },
    gender: {
        type: String,
        enum: ["male", "female", "other"],
        default: "male"
    },
    nationality: {
        type: String,
        default: "Indian",
        trim: true
    },
    passport_number: {
        type: String,
        uppercase: true,
        trim: true,
        default: null
    },
    academic_profile: {
        tenth_percentage: { type: Number, default: null },
        twelfth_pcb_percentage: { type: Number, default: null },
        neet_status: {
            type: String,
            enum: Object.values(NEET_STATUS),
            default: NEET_STATUS.QUALIFIED
        },
        neet_score: { type: Number, default: null },
        neet_year: { type: Number, default: null },
        english_test: {
            test_type: { type: String, default: null },
            score: { type: Number, default: null }
        }
    },
    target_preferences: {
        preferred_countries: [{ type: String, trim: true }],
        preferred_intake: { type: String, default: "September 2026" },
        max_budget_usd: { type: Number, default: 0 }
    },
    student_consent: {
        is_consented: { type: Boolean, default: true },
        consent_type: { type: String, default: "AGENCY_REPRESENTATION" },
        consented_at: { type: Date, default: Date.now },
        ip_address: { type: String, default: "127.0.0.1" },
        revoked_at: { type: Date, default: null },
        revocation_reason: { type: String, default: null }
    },
    lead_status: {
        type: String,
        enum: Object.values(LEAD_STATUS),
        default: LEAD_STATUS.NEW_LEAD,
        index: true
    },
    counsellor_notes: [counsellorNoteSchema]
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    autoIndex: false,
    autoCreate: false
});

agencyStudentLeadSchema.index({ agency_id: 1, email: 1 }, { unique: true });
agencyStudentLeadSchema.index({ agency_id: 1, lead_status: 1 });
agencyStudentLeadSchema.index({ agency_id: 1, assigned_counsellor_id: 1 });

const AgencyStudentLead = cseConnection.model("AgencyStudentLead", agencyStudentLeadSchema, "agency_student_leads");

module.exports = {
    AgencyStudentLead,
    LEAD_STATUS,
    NEET_STATUS
};

