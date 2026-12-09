"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const gamsatStreakSchema = new mongoose.Schema(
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
        collection: "gamsat-streaks",
        strict: false
    }
);

const GamsatStreak =
    ucatConnection.models.GamsatStreak ||
    ucatConnection.model("GamsatStreak", gamsatStreakSchema, "gamsat-streaks");

module.exports = GamsatStreak;
