"use strict";

const mongoose = require("mongoose");
const { chatConnection } = require("../../config/database");

const chatSettingsSchema = new mongoose.Schema({
    key: {
        type: String,
        default: "global_chat_config",
        unique: true
    },
    direct_chat_enabled: {
        type: Boolean,
        default: false
    },
    updated_by: {
        type: String,
        default: "admin"
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = chatConnection.model("ChatSettings", chatSettingsSchema, "chat_settings");
