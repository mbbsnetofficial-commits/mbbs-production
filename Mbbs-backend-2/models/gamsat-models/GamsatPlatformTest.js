"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const gamsatPlatformTestSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        name: {
            type: String,
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        test_type: {
            type: String,
            enum: ["FULL_TEST", "SECTIONAL_TEST", "TOPIC_TEST", "PRACTICE_TEST", "CUSTOM_TEST"],
            default: "FULL_TEST",
            index: true
        },
        sections: [
            {
                type: String
            }
        ],
        topic_ids: [
            {
                type: Number
            }
        ],
        total_questions: {
            type: Number,
            required: true,
            default: 137
        },
        duration_minutes: {
            type: Number,
            required: true,
            default: 270
        },
        difficulty: {
            type: String,
            default: "MIXED"
        },
        is_active: {
            type: Boolean,
            default: true,
            index: true
        }
    },
    {
        timestamps: true,
        collection: "gamsat-platform-test",
        strict: false
    }
);

const GamsatPlatformTest =
    ucatConnection.models.GamsatPlatformTest ||
    ucatConnection.model("GamsatPlatformTest", gamsatPlatformTestSchema, "gamsat-platform-test");

module.exports = GamsatPlatformTest;
