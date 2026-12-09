"use strict";

const mongoose = require("mongoose");
const { ucatConnection } = require("../../config/database");

const mcatTestSessionSchema = new mongoose.Schema(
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
        test_name: {
            type: String,
            required: true
        },
        test_type: {
            type: String,
            enum: ["FULL_TEST", "SECTIONAL_TEST", "TOPIC_TEST", "CUSTOM_TEST", "PREVIOUS_YEAR", "PRACTICE_PAPER"],
            default: "CUSTOM_TEST",
            index: true
        },
        total_questions: {
            type: Number,
            required: true
        },
        duration_minutes: {
            type: Number,
            required: true
        },
        difficulty: {
            type: String,
            default: "MIXED"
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
        current_question_index: {
            type: Number,
            default: 0
        },
        status: {
            type: String,
            enum: ["IN_PROGRESS", "PAUSED", "COMPLETED", "EXPIRED", "ABANDONED"],
            default: "IN_PROGRESS",
            index: true
        },
        started_at: {
            type: Date,
            default: Date.now
        },
        expires_at: {
            type: Date,
            required: true
        },
        submitted_at: {
            type: Date,
            default: null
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
                topic_id: Number,
                topic_name: String,
                section: String
            }
        ],
        answers: [
            {
                questionId: Number,
                selected_option: String,
                is_correct: Boolean,
                is_flagged: {
                    type: Boolean,
                    default: false
                },
                time_spent_seconds: {
                    type: Number,
                    default: 0
                },
                answered_at: {
                    type: Date,
                    default: Date.now
                }
            }
        ],
        result: {
            totalQuestions: Number,
            attempted: Number,
            correct: Number,
            incorrect: Number,
            unanswered: Number,
            rawScore: Number,
            maximumRawScore: Number,
            accuracy: Number,
            timeSpent: Number,
            averageTimePerQuestion: Number,
            chem_phys_performance: {
                sectionKey: String,
                sectionName: String,
                questionCount: Number,
                attempted: Number,
                correct: Number,
                incorrect: Number,
                unanswered: Number,
                rawScore: Number,
                accuracy: Number
            },
            cars_performance: {
                sectionKey: String,
                sectionName: String,
                questionCount: Number,
                attempted: Number,
                correct: Number,
                incorrect: Number,
                unanswered: Number,
                rawScore: Number,
                accuracy: Number
            },
            bio_biochem_performance: {
                sectionKey: String,
                sectionName: String,
                questionCount: Number,
                attempted: Number,
                correct: Number,
                incorrect: Number,
                unanswered: Number,
                rawScore: Number,
                accuracy: Number
            },
            psych_soc_performance: {
                sectionKey: String,
                sectionName: String,
                questionCount: Number,
                attempted: Number,
                correct: Number,
                incorrect: Number,
                unanswered: Number,
                rawScore: Number,
                accuracy: Number
            },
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
            ],
            difficulty_performance: {
                easy: { attempted: Number, correct: Number, accuracy: Number },
                medium: { attempted: Number, correct: Number, accuracy: Number },
                hard: { attempted: Number, correct: Number, accuracy: Number }
            }
        }
    },
    {
        timestamps: true,
        collection: "mcat-test-sessions",
        strict: false
    }
);

// Indexes for faster student isolation and history retrieval
mcatTestSessionSchema.index({ student_id: 1, status: 1, createdAt: -1 });
mcatTestSessionSchema.index({ userId: 1, status: 1, createdAt: -1 });

const McatTestSession =
    ucatConnection.models.McatTestSession ||
    ucatConnection.model("McatTestSession", mcatTestSessionSchema, "mcat-test-sessions");

module.exports = McatTestSession;
