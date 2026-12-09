"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const gamsatPreviousYearSchema = new mongoose.Schema(
    {
        _id: {
            type: mongoose.Schema.Types.Mixed
        },
        id: {
            type: Number,
            index: true
        },
        name: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        uploaded_at: {
            type: Date,
            default: Date.now
        },
        source_filename: {
            type: String
        },
        question_count: {
            type: Number,
            default: 137
        },
        exam_type: {
            type: String,
            default: "gamsat",
            index: true
        },
        is_active: {
            type: Boolean,
            default: true,
            index: true
        },
        institution_id: {
            type: mongoose.Schema.Types.Mixed
        },
        uploaded_by_id: {
            type: mongoose.Schema.Types.Mixed
        },
        questions: [
            {
                id: Number,
                question: String,
                stimulus: String,
                option_a: String,
                option_b: String,
                option_c: String,
                option_d: String,
                correct_answer: String,
                explanation: String,
                difficulty: String,
                question_type: String,
                topic_id: Number
            }
        ]
    },
    {
        timestamps: true,
        collection: "gamsat-previous-year-questions",
        strict: false
    }
);

const GamsatPreviousYear =
    ucatConnection.models.GamsatPreviousYear ||
    ucatConnection.model("GamsatPreviousYear", gamsatPreviousYearSchema, "gamsat-previous-year-questions");

module.exports = GamsatPreviousYear;
