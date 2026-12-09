"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const mcatPlatformTestSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        title: {
            type: String,
            required: true
        },
        name: {
            type: String
        },
        description: {
            type: String,
            default: ""
        },
        test_type: {
            type: String,
            enum: ["FULL_TEST", "SECTIONAL_TEST", "TOPIC_TEST", "CUSTOM_TEST"],
            default: "FULL_TEST"
        },
        sections: [
            {
                type: String
            }
        ],
        total_questions: {
            type: Number,
            default: 230
        },
        duration_minutes: {
            type: Number,
            default: 375
        },
        difficulty: {
            type: String,
            default: "MIXED"
        },
        is_active: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true,
        collection: "mcat-platform-test",
        strict: false
    }
);

const McatPlatformTest =
    ucatConnection.models.McatPlatformTest ||
    ucatConnection.model("McatPlatformTest", mcatPlatformTestSchema, "mcat-platform-test");

module.exports = McatPlatformTest;
