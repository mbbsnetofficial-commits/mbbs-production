"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const isatPyqQuestionSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true },
        question: { type: String, required: true },
        stimulus: { type: String, default: null },
        option_a: { type: String, required: true },
        option_b: { type: String, required: true },
        option_c: { type: String, required: true },
        option_d: { type: String, required: true },
        correct_answer: { type: String, required: true },
        explanation: { type: String, default: "" },
        difficulty: { type: String, default: "Medium" },
        question_type: { type: String, default: "" },
        topic_id: { type: Number, required: true }
    },
    { _id: false }
);

const isatPreviousYearSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        uploaded_at: {
            type: String,
            default: () => new Date().toISOString()
        },
        source_filename: {
            type: String,
            default: ""
        },
        question_count: {
            type: Number,
            default: 100
        },
        exam_type: {
            type: String,
            default: "isat",
            index: true
        },
        is_active: {
            type: Boolean,
            default: true,
            index: true
        },
        institution_id: {
            type: String,
            default: ""
        },
        uploaded_by_id: {
            type: String,
            default: ""
        },
        questions: [isatPyqQuestionSchema]
    },
    {
        timestamps: true,
        collection: "isat-previous-year-questions",
        strict: false
    }
);

const IsatPreviousYear =
    ucatConnection.models.IsatPreviousYear ||
    ucatConnection.model("IsatPreviousYear", isatPreviousYearSchema, "isat-previous-year-questions");

module.exports = IsatPreviousYear;
