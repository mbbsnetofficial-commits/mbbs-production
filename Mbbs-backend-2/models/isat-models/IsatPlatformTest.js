"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const isatPlatformTestSchema = new mongoose.Schema(
    {
        id: {
            type: Number,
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
        test_type: {
            type: String,
            enum: ["FULL_TEST", "SECTIONAL_TEST", "TOPIC_TEST", "CUSTOM_TEST", "PRACTICE_TEST"],
            default: "FULL_TEST",
            index: true
        },
        description: {
            type: String,
            default: ""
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
            default: 100
        },
        duration_minutes: {
            type: Number,
            default: 180
        },
        difficulty: {
            type: String,
            enum: ["ALL", "Easy", "Medium", "Hard", "MIXED"],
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
        collection: "isat-platform-test",
        strict: false
    }
);

const IsatPlatformTest =
    ucatConnection.models.IsatPlatformTest ||
    ucatConnection.model("IsatPlatformTest", isatPlatformTestSchema, "isat-platform-test");

module.exports = IsatPlatformTest;
