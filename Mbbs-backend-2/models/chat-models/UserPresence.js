"use strict";

const mongoose = require("mongoose");
const { chatConnection } = require("../../config/database");

const userPresenceSchema = new mongoose.Schema({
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
    is_online: {
        type: Boolean,
        default: false
    },
    last_seen_at: {
        type: Date,
        default: Date.now
    },
    socket_ids: [{
        type: String
    }]
}, {
    timestamps: true,
    strict: false
});

module.exports = chatConnection.model("UserPresence", userPresenceSchema, "user_presence");
