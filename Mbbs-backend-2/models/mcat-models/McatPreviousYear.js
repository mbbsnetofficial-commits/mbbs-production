"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const mcatPreviousYearSchema = new mongoose.Schema(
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
            default: 233
        },
        exam_type: {
            type: String,
            default: "mcat",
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
        source_kind: {
            type: String,
            default: "generated_practice"
        },
        is_previous_year: {
            type: Boolean,
            default: false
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
        collection: "mcat-previous-year-questions",
        strict: false
    }
);

const McatPreviousYear =
    ucatConnection.models.McatPreviousYear ||
    ucatConnection.model("McatPreviousYear", mcatPreviousYearSchema, "mcat-previous-year-questions");

module.exports = McatPreviousYear;
