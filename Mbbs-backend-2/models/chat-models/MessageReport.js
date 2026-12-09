"use strict";

const mongoose = require("mongoose");
const { chatConnection } = require("../../config/database");

const messageReportSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    reporter_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    reported_user_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    message_id: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    conversation_id: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    reason: {
        type: String,
        required: true
    },
    details: {
        type: String,
        default: ""
    },
    status: {
        type: String,
        enum: ["pending", "reviewed", "dismissed", "actioned"],
        default: "pending"
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = chatConnection.model("MessageReport", messageReportSchema, "message_reports");
