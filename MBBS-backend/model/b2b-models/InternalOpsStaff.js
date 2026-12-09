"use strict";

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { cseConnection } = require("../../config/database");

const INTERNAL_ROLES = {
    SUPER_ADMIN: "SUPER_ADMIN",
    OPS_LEAD: "INTERNAL_OPS_LEAD",
    ADMISSIONS_OFFICER: "ADMISSIONS_OFFICER",
    COMPLIANCE_VERIFIER: "COMPLIANCE_VERIFIER"
};

const internalOpsStaffSchema = new mongoose.Schema({
    staff_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    email: {
        type: String,
        required: [true, "Staff email is required"],
        lowercase: true,
        trim: true,
        unique: true,
        index: true
    },
    password_hash: {
        type: String,
        required: [true, "Password hash is required"],
        select: false
    },
    full_name: {
        type: String,
        required: [true, "Full name is required"],
        trim: true
    },
    phone: {
        type: String,
        trim: true,
        default: ""
    },
    role: {
        type: String,
        enum: Object.values(INTERNAL_ROLES),
        default: INTERNAL_ROLES.ADMISSIONS_OFFICER,
        index: true
    },
    assigned_countries: [{
        type: String,
        trim: true
    }],
    permissions: [{
        type: String,
        trim: true
    }],
    is_active: {
        type: Boolean,
        default: true,
        index: true
    },
    token_version: {
        type: Number,
        default: 1
    },
    last_login_at: {
        type: Date,
        default: null
    }
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    autoIndex: false,
    autoCreate: false
});

internalOpsStaffSchema.index({ email: 1 }, { unique: true });
internalOpsStaffSchema.index({ role: 1 });

// Pre-save hook: Hash password if modified with 12 bcrypt rounds
internalOpsStaffSchema.pre("save", async function () {
    if (this.isModified("password_hash") && this.password_hash && !/^\$2[aby]\$/.test(this.password_hash)) {
        const salt = await bcrypt.genSalt(12);
        this.password_hash = await bcrypt.hash(this.password_hash, salt);
    }
    if (this._plainPassword) {
        const salt = await bcrypt.genSalt(12);
        this.password_hash = await bcrypt.hash(this._plainPassword, salt);
        this._plainPassword = undefined;
    }
});

// Helper to hash password
internalOpsStaffSchema.statics.hashPassword = async function (plainPassword) {
    const salt = await bcrypt.genSalt(12);
    return bcrypt.hash(plainPassword, salt);
};

// Helper to compare password
internalOpsStaffSchema.methods.comparePassword = async function (candidatePassword) {
    if (!candidatePassword || !this.password_hash) return false;
    return bcrypt.compare(candidatePassword, this.password_hash);
};

const InternalOpsStaff = cseConnection.model("InternalOpsStaff", internalOpsStaffSchema, "internal_ops_staff");

module.exports = {
    InternalOpsStaff,
    INTERNAL_ROLES
};

