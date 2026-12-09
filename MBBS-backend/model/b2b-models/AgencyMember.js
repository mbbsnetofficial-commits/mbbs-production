"use strict";

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { cseConnection } = require("../../config/database");

const AGENCY_ROLES = {
    OWNER: "AGENCY_OWNER",
    ADMIN: "AGENCY_ADMIN",
    COUNSELOR: "AGENCY_COUNSELOR",
    PROCESSOR: "AGENCY_PROCESSOR"
};

const MEMBER_STATUS = {
    PENDING_INVITE: "PENDING_INVITE",
    ACTIVE: "ACTIVE",
    SUSPENDED: "SUSPENDED"
};

const agencyMemberSchema = new mongoose.Schema({
    agency_id: {
        type: String,
        required: [true, "Agency ID is required"],
        trim: true,
        index: true
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        lowercase: true,
        trim: true,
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
    designation: {
        type: String,
        trim: true,
        default: "Team Member"
    },
    role: {
        type: String,
        enum: Object.values(AGENCY_ROLES),
        default: AGENCY_ROLES.COUNSELOR,
        index: true
    },
    status: {
        type: String,
        enum: Object.values(MEMBER_STATUS),
        default: MEMBER_STATUS.ACTIVE,
        index: true
    },
    invitation_token: {
        type: String,
        select: false,
        default: null
    },
    invitation_token_expires_at: {
        type: Date,
        default: null
    },
    password_reset_token: {
        type: String,
        select: false,
        default: null
    },
    password_reset_expires_at: {
        type: Date,
        default: null
    },
    password_reset_expires: {
        type: Date,
        default: null
    },
    refresh_token_hash: {
        type: String,
        select: false,
        default: null
    },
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

agencyMemberSchema.index({ agency_id: 1, email: 1 }, { unique: true });
agencyMemberSchema.index({ agency_id: 1, role: 1 });
agencyMemberSchema.index({ email: 1 });

// Pre-save hook: Hash password if modified & synchronize status/is_active
agencyMemberSchema.pre("save", async function () {
    if (this.isModified("password_hash") && this.password_hash && !/^\$2[aby]\$/.test(this.password_hash)) {
        const salt = await bcrypt.genSalt(12);
        this.password_hash = await bcrypt.hash(this.password_hash, salt);
    }
    if (this._plainPassword) {
        const salt = await bcrypt.genSalt(12);
        this.password_hash = await bcrypt.hash(this._plainPassword, salt);
        this._plainPassword = undefined;
    }
    // Synchronize status and is_active
    if (this.status === MEMBER_STATUS.SUSPENDED) {
        this.is_active = false;
    } else if (this.status === MEMBER_STATUS.ACTIVE && this.is_active === false) {
        this.is_active = true;
    } else if (this.is_active === false && this.status === MEMBER_STATUS.ACTIVE) {
        this.status = MEMBER_STATUS.SUSPENDED;
    }
});

// Helper to hash password
agencyMemberSchema.statics.hashPassword = async function (plainPassword) {
    const salt = await bcrypt.genSalt(12);
    return bcrypt.hash(plainPassword, salt);
};

// Helper to compare password
agencyMemberSchema.methods.comparePassword = async function (candidatePassword) {
    if (!candidatePassword || !this.password_hash) return false;
    return bcrypt.compare(candidatePassword, this.password_hash);
};

const AgencyMember = cseConnection.model("AgencyMember", agencyMemberSchema, "agency_members");

module.exports = {
    AgencyMember,
    AGENCY_ROLES,
    MEMBER_STATUS
};

