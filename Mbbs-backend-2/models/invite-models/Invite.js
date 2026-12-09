"use strict";

const mongoose = require("mongoose");
const { inviteConnection } = require("../../config/database");

const inviteSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.ObjectId,
        default: () => new mongoose.Types.ObjectId()
    },
    studentId: {
        type: String,
        required: true,
        index: true
    },
    student_id: {
        type: String,
        index: true
    },
    organizationId: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    organizationName: {
        type: String,
        default: ""
    },
    organizationInfo: {
        name: { type: String, default: "" },
        country: { type: String, default: "" },
        city: { type: String, default: "" },
        logo: { type: String, default: "" },
        world_ranking: { type: Number, default: null },
        tuition_fee_per_year_usd: { type: Number, default: 0 },
        tuitionFeeMinUsd: { type: Number, default: null },
        tuitionFeeMaxUsd: { type: Number, default: null },
        accreditations: { type: [String], default: [] },
        scholarshipAmount: { type: Number, default: 0 },
        otherFees: { type: Number, default: 0 },
        program_name: { type: String, default: "" },
        intake: { type: String, default: "" },
        website: { type: String, default: "" }
    },
    financials: {
        tuitionAnnual: { type: Number, default: 0 },
        tuitionFeeMinUsd: { type: Number, default: null },
        tuitionFeeMaxUsd: { type: Number, default: null },
        currency: { type: String, default: "USD" },
        scholarshipPercentage: { type: Number, default: 0 },
        scholarshipAmount: { type: Number, default: 0 },
        netTuitionAnnual: { type: Number, default: 0 },
        applicationFee: { type: Number, default: 0 },
        estimatedHostelAnnual: { type: Number, default: 0 },
        estimatedLivingAnnual: { type: Number, default: 0 }
    },
    templateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "InviteTemplate",
        default: null,
        index: true
    },
    subject: {
        type: String,
        default: ""
    },
    message: {
        type: String,
        default: ""
    },
    title: {
        type: String,
        default: "University Admission Invitation"
    },
    description: {
        type: String,
        default: ""
    },
    status: {
        type: String,
        enum: ["PENDING", "VIEWED", "ACCEPTED", "DECLINED", "EXPIRED", "CANCELLED"],
        default: "PENDING",
        index: true
    },
    viewedAt: {
        type: Date,
        default: null
    },
    respondedAt: {
        type: Date,
        default: null
    },
    acceptedAt: {
        type: Date,
        default: null
    },
    declinedAt: {
        type: Date,
        default: null
    },
    cancelledAt: {
        type: Date,
        default: null
    },
    expiresAt: {
        type: Date,
        default: null,
        index: true
    },
    declineReason: {
        type: String,
        default: null
    },
    declineComment: {
        type: String,
        default: null
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true,
    strict: false
});

// Pre-save hook to ensure both studentId/student_id and subject/title sync
inviteSchema.pre("save", function () {
    if (this.studentId && !this.student_id) {
        this.student_id = this.studentId;
    } else if (this.student_id && !this.studentId) {
        this.studentId = this.student_id;
    }

    if (this.subject && !this.title) {
        this.title = this.subject;
    } else if (this.title && !this.subject) {
        this.subject = this.title;
    }

    if (this.message && !this.description) {
        this.description = this.message;
    } else if (this.description && !this.message) {
        this.message = this.description;
    }
});

// Compound indexes for student & organization query performance
inviteSchema.index({ studentId: 1, status: 1, createdAt: -1 });
inviteSchema.index({ student_id: 1, status: 1, createdAt: -1 });
inviteSchema.index({ organizationId: 1, status: 1, createdAt: -1 });
inviteSchema.index({ organizationId: 1, studentId: 1, status: 1 });
inviteSchema.index({ organizationId: 1, student_id: 1, status: 1 });
inviteSchema.index({ organizationId: 1, createdAt: -1 });
inviteSchema.index({ expiresAt: 1, status: 1 });
inviteSchema.index({ _id: 1, organizationId: 1 });
inviteSchema.index({ _id: 1, studentId: 1 });

module.exports = inviteConnection.model("Invite", inviteSchema, "Invites");
