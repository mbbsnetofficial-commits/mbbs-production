"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const mcatQuestionSchema = new mongoose.Schema(
    {
        _id: {
            type: mongoose.Schema.Types.Mixed
        },
        id: {
            type: Number,
            required: true,
            unique: true,
            index: true
        },
        question: {
            type: String,
            required: true
        },
        stimulus: {
            type: String,
            default: null
        },
        option_a: {
            type: String,
            required: true
        },
        option_b: {
            type: String,
            required: true
        },
        option_c: {
            type: String,
            required: true
        },
        option_d: {
            type: String,
            required: true
        },
        correct_answer: {
            type: String,
            required: true
        },
        explanation: {
            type: String,
            default: ""
        },
        difficulty: {
            type: String,
            enum: ["Easy", "Medium", "Hard", "MIXED", "Mixed"],
            default: "Medium",
            index: true
        },
        question_type: {
            type: String,
            required: true,
            index: true
        },
        topic_id: {
            type: Number,
            required: true,
            index: true
        },
        section: {
            type: String,
            index: true
        }
    },
    {
        timestamps: true,
        collection: "mcat-questions",
        strict: false
    }
);

// Helpful Compound Indexes for Fast Test Generation & Filtering
mcatQuestionSchema.index({ topic_id: 1, difficulty: 1 });
mcatQuestionSchema.index({ question_type: 1, difficulty: 1 });

const McatQuestion =
    ucatConnection.models.McatQuestion ||
    ucatConnection.model("McatQuestion", mcatQuestionSchema, "mcat-questions");

module.exports = McatQuestion;
