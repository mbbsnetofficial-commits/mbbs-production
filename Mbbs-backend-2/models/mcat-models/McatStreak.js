"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const mcatStreakSchema = new mongoose.Schema(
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
            type: String,
            default: null
        },
        history: [
            {
                date: {
                    type: String,
                    required: true
                },
                activityType: {
                    type: String,
                    default: "PRACTICE_TEST"
                },
                questionsAttempted: {
                    type: Number,
                    default: 0
                },
                durationMinutes: {
                    type: Number,
                    default: 0
                },
                timestamp: {
                    type: Date,
                    default: Date.now
                }
            }
        ]
    },
    {
        timestamps: true,
        collection: "mcat-streaks",
        strict: false
    }
);

const McatStreak =
    ucatConnection.models.McatStreak ||
    ucatConnection.model("McatStreak", mcatStreakSchema, "mcat-streaks");

module.exports = McatStreak;
