"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const gamsatTopicSchema = new mongoose.Schema(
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
            default: "gamsat",
            index: true
        },
        icon: {
            type: String,
            default: "📖"
        },
        chapter: {
            type: String,
            required: true,
            index: true
        }
    },
    {
        timestamps: true,
        collection: "gamsat-topics",
        strict: false
    }
);

const GamsatTopic =
    ucatConnection.models.GamsatTopic ||
    ucatConnection.model("GamsatTopic", gamsatTopicSchema, "gamsat-topics");

module.exports = GamsatTopic;
