"use strict";

const mongoose = require("mongoose");
const { chatConnection } = require("../../config/database");

const userBanSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    user_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        unique: true,
        index: true
    },
    banned_by: {
        type: String,
        default: "admin"
    },
    reason: {
        type: String,
        required: true
    },
    expires_at: {
        type: Date,
        default: null
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = chatConnection.model("UserBan", userBanSchema, "user_bans");
