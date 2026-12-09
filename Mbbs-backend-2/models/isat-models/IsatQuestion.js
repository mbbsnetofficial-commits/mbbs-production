"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const isatQuestionSchema = new mongoose.Schema(
    {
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
            required: true,
            enum: ["A", "B", "C", "D"]
        },
        explanation: {
            type: String,
            default: ""
        },
        difficulty: {
            type: String,
            enum: ["Easy", "Medium", "Hard"],
            default: "Medium",
            index: true
        },
        question_type: {
            type: String,
            index: true
        },
        topic_id: {
            type: Number,
            required: true,
            index: true
        }
    },
    {
        timestamps: true,
        collection: "isat-questions",
        strict: false
    }
);

// Helpful compound indexes for question selection and filtering
isatQuestionSchema.index({ topic_id: 1, difficulty: 1 });

const IsatQuestion =
    ucatConnection.models.IsatQuestion ||
    ucatConnection.model("IsatQuestion", isatQuestionSchema, "isat-questions");

module.exports = IsatQuestion;
