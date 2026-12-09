"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const mcatTopicSchema = new mongoose.Schema(
    {
        _id: {
            type: mongoose.Schema.Types.Mixed
        },
        id: {
            type: Number,
            required: true,
            unique: true,
            index: true
        },
        name: {
            type: String,
            required: true,
            trim: true
        },
        subject: {
            type: String,
            default: "mcat",
            index: true
        },
        icon: {
            type: String,
            default: "🔬"
        },
        chapter: {
            type: String,
            required: true,
            index: true
        },
        section: {
            type: String,
            index: true
        }
    },
    {
        timestamps: true,
        collection: "mcat-topics",
        strict: false
    }
);

const McatTopic =
    ucatConnection.models.McatTopic ||
    ucatConnection.model("McatTopic", mcatTopicSchema, "mcat-topics");

module.exports = McatTopic;
