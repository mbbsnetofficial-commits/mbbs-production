"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const optionSchema = new mongoose.Schema({
    label: { type: String },
    value: { type: mongoose.Schema.Types.Mixed }
}, { _id: false });

const cseQuestionSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    country_id: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    question_key: {
        type: String,
        trim: true
    },
    question_text: {
        type: String,
        trim: true
    },
    type: {
        type: String,
        default: "number"
    },
    options: [optionSchema],
    min_value: {
        type: Number,
        default: null
    },
    max_value: {
        type: Number,
        default: null
    },
    placeholder: {
        type: String,
        default: ""
    },
    help_text: {
        type: String,
        default: ""
    },
    is_required: {
        type: Boolean,
        default: true
    },
    order: {
        type: Number,
        default: 1
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = cseConnection.model("CseQuestion", cseQuestionSchema, "country-questions");
