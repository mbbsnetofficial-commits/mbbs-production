"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const gamsatSessionQuestionSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true },
        question_id: { type: Number },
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
        topic_id: { type: Number, required: true },
        topic_name: { type: String, default: "" },
        section: { type: String, default: "" }
    },
    { _id: false }
);

const gamsatSessionAnswerSchema = new mongoose.Schema(
    {
        questionId: { type: Number, required: true },
        question_id: { type: Number },
        selected_option: { type: String, default: null },
        answer: { type: String, default: null },
        is_correct: { type: Boolean, default: false },
        isCorrect: { type: Boolean, default: false },
        is_flagged: { type: Boolean, default: false },
        isFlagged: { type: Boolean, default: false },
        time_spent: { type: Number, default: 0 },
        timeSpent: { type: Number, default: 0 }
    },
    { _id: false }
);

const gamsatSectionPerformanceSchema = new mongoose.Schema(
    {
        sectionName: { type: String, default: "" },
        questionCount: { type: Number, default: 0 },
        attempted: { type: Number, default: 0 },
        correct: { type: Number, default: 0 },
        incorrect: { type: Number, default: 0 },
        unanswered: { type: Number, default: 0 },
        rawScore: { type: Number, default: 0 },
        accuracy: { type: Number, default: 0 }
    },
    { _id: false }
);

const gamsatTestSessionSchema = new mongoose.Schema(
    {
        sessionId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        student_id: {
            type: String,
            required: true,
            index: true
        },
        userId: {
            type: mongoose.Schema.Types.Mixed,
            index: true
        },
        test_type: {
            type: String,
            enum: ["FULL_TEST", "CUSTOM_TEST", "CUSTOM", "PREVIOUS_YEAR", "PRACTICE_TEST", "TOPIC_TEST", "SECTIONAL_TEST", "BUILT_IN", "BUILT-IN", "BUILTIN"],
            default: "CUSTOM_TEST",
            index: true
        },
        test_id: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
            index: true
        },
        test_name: {
            type: String,
            default: "GAMSAT Practice Test"
        },
        name: {
            type: String,
            default: "GAMSAT Practice Test"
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
        difficulty: {
            type: String,
            default: "MIXED"
        },
        total_questions: {
            type: Number,
            required: true,
            default: 137
        },
        duration_minutes: {
            type: Number,
            default: 270
        },
        duration: {
            type: Number,
            default: 270
        },
        current_question_index: {
            type: Number,
            default: 0
        },
        started_at: {
            type: Date,
            default: Date.now,
            index: true
        },
        submitted_at: {
            type: Date,
            default: null
        },
        expires_at: {
            type: Date,
            default: null
        },
        status: {
            type: String,
            enum: ["IN_PROGRESS", "COMPLETED", "EXPIRED", "In Progress", "Completed", "Expired"],
            default: "IN_PROGRESS",
            index: true
        },
        questions: [gamsatSessionQuestionSchema],
        answers: [gamsatSessionAnswerSchema],
        result: {
            totalQuestions: { type: Number, default: 0 },
            attempted: { type: Number, default: 0 },
            correct: { type: Number, default: 0 },
            incorrect: { type: Number, default: 0 },
            unanswered: { type: Number, default: 0 },
            rawScore: { type: Number, default: 0 },
            maximumRawScore: { type: Number, default: 137 },
            accuracy: { type: Number, default: 0 },
            timeSpent: { type: Number, default: 0 },
            averageTimePerQuestion: { type: Number, default: 0 },
            status: { type: String, default: "COMPLETED" },
            section1_performance: gamsatSectionPerformanceSchema,
            section2_performance: gamsatSectionPerformanceSchema,
            section3_performance: gamsatSectionPerformanceSchema,
            section_breakdown: [
                {
                    section: String,
                    sectionName: String,
                    questionCount: Number,
                    attempted: Number,
                    correct: Number,
                    incorrect: Number,
                    unanswered: Number,
                    rawScore: Number,
                    accuracy: Number
                }
            ],
            topic_performance: [
                {
                    topic_id: Number,
                    topic: String,
                    topic_name: String,
                    section: String,
                    questionCount: Number,
                    attempted: Number,
                    correct: Number,
                    incorrect: Number,
                    unanswered: Number,
                    rawScore: Number,
                    accuracy: Number
                }
            ]
        }
    },
    {
        timestamps: true,
        collection: "gamsat-test-sessions",
        strict: false
    }
);

gamsatTestSessionSchema.index({ student_id: 1, status: 1, createdAt: -1 });
gamsatTestSessionSchema.index({ student_id: 1, test_type: 1 });
gamsatTestSessionSchema.index({ status: 1, "result.rawScore": -1 });

const GamsatTestSession =
    ucatConnection.models.GamsatTestSession ||
    ucatConnection.model("GamsatTestSession", gamsatTestSessionSchema, "gamsat-test-sessions");

module.exports = GamsatTestSession;
