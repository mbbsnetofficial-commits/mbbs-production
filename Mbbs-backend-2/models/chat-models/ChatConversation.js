"use strict";

const mongoose = require("mongoose");
const { chatConnection } = require("../../config/database");

const chatConversationSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    type: {
        type: String,
        enum: ["direct", "group_university", "group_country", "group_batch"],
        required: true
    },
    title: {
        type: String,
        default: ""
    },
    avatar: {
        type: String,
        default: ""
    },
    participants: [{
        type: mongoose.Schema.Types.Mixed,
        required: true
    }],
    country_id: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    university_id: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    batch_year: {
        type: String,
        default: null
    },
    last_message: {
        message_id: { type: mongoose.Schema.Types.Mixed, default: null },
        text: { type: String, default: "" },
        sender_id: { type: mongoose.Schema.Types.Mixed, default: null },
        sender_name: { type: String, default: "" },
        sent_at: { type: Date, default: null }
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = chatConnection.model("ChatConversation", chatConversationSchema, "chat_conversations");
