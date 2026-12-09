"use strict";

const mongoose = require("mongoose");
const { chatConnection } = require("../../config/database");

const userBlockSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    blocker_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    blocked_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    reason: {
        type: String,
        default: ""
    }
}, {
    timestamps: true,
    strict: false
});

userBlockSchema.index({ blocker_id: 1, blocked_id: 1 }, { unique: true });

module.exports = chatConnection.model("UserBlock", userBlockSchema, "user_blocks");
