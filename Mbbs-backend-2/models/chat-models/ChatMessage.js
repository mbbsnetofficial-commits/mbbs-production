"use strict";

const mongoose = require("mongoose");
const { chatConnection } = require("../../config/database");

const receiptSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.Mixed, required: true },
    timestamp: { type: Date, default: Date.now }
}, { _id: false });

const chatMessageSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    conversation_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    sender_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    sender_info: {
        name: { type: String, default: "Student" },
        email: { type: String, default: "" },
        avatar: { type: String, default: "" }
    },
    text: {
        type: String,
        required: true,
        trim: true
    },
    reply_to: {
        message_id: { type: mongoose.Schema.Types.Mixed, default: null },
        text: { type: String, default: "" },
        sender_name: { type: String, default: "" }
    },
    is_edited: {
        type: Boolean,
        default: false
    },
    edited_at: {
        type: Date,
        default: null
    },
    is_deleted: {
        type: Boolean,
        default: false
    },
    deleted_at: {
        type: Date,
        default: null
    },
    delivered_to: [receiptSchema],
    seen_by: [receiptSchema]
}, {
    timestamps: true,
    strict: false
});

module.exports = chatConnection.model("ChatMessage", chatMessageSchema, "chat_messages");
