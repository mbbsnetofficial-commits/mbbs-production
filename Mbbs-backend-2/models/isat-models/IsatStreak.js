"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const isatStreakSchema = new mongoose.Schema(
    {
        student_id: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        userId: {
            type: mongoose.Schema.Types.Mixed,
            index: true
        },
        currentStreak: {
            type: Number,
            default: 0
        },
        longestStreak: {
            type: Number,
            default: 0
        },
        lastActivityDate: {
            type: String, // YYYY-MM-DD
            default: null
        },
        history: [
            {
                date: { type: String, required: true }, // YYYY-MM-DD
                activityType: { type: String, default: "PRACTICE_TEST" },
                timestamp: { type: Date, default: Date.now }
            }
        ]
    },
    {
        timestamps: true,
        collection: "isat-streaks",
        strict: false
    }
);

const IsatStreak =
    ucatConnection.models.IsatStreak ||
    ucatConnection.model("IsatStreak", isatStreakSchema, "isat-streaks");

module.exports = IsatStreak;
