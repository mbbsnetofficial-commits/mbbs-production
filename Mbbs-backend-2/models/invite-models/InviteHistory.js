"use strict";

const mongoose = require("mongoose");
const { inviteConnection } = require("../../config/database");

const inviteHistorySchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.ObjectId,
        default: () => new mongoose.Types.ObjectId()
    },
    inviteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Invite",
        required: true,
        index: true
    },
    studentId: {
        type: String,
        required: true,
        index: true
    },
    action: {
        type: String,
        enum: [
            "INVITE_CREATED",
            "INVITE_VIEWED",
            "INVITE_ACCEPTED",
            "INVITE_DECLINED",
            "INVITE_EXPIRED",
            "INVITE_CANCELLED"
        ],
        required: true
    },
    previousStatus: {
        type: String,
        default: null
    },
    newStatus: {
        type: String,
        default: null
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: { createdAt: true, updatedAt: false },
    strict: false
});

inviteHistorySchema.index({ inviteId: 1, createdAt: -1 });
inviteHistorySchema.index({ studentId: 1, createdAt: -1 });

module.exports = inviteConnection.model("InviteHistory", inviteHistorySchema, "InviteHistory");
