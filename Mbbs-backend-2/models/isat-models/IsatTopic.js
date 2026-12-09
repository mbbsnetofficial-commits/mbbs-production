"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const isatTopicSchema = new mongoose.Schema(
    {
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
            default: "isat",
            index: true
        },
        icon: {
            type: String,
            default: "📖"
        },
        chapter: {
            type: String,
            required: true,
            index: true // "Critical Reasoning" or "Quantitative Reasoning"
        }
    },
    {
        timestamps: true,
        collection: "isat-topics",
        strict: false
    }
);

const IsatTopic =
    ucatConnection.models.IsatTopic ||
    ucatConnection.model("IsatTopic", isatTopicSchema, "isat-topics");

module.exports = IsatTopic;
