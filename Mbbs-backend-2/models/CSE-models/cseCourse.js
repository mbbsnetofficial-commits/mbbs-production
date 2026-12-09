"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const cseCourseSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    university_id: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    course_name: {
        type: String,
        required: true,
        default: "MBBS / MD General Medicine"
    },
    degree_title: {
        type: String,
        default: "Doctor of Medicine (MD / MBBS)"
    },
    duration_years: {
        type: Number,
        default: 6
    },
    language: {
        type: String,
        default: "English"
    },
    intake_months: [{
        type: String,
        default: ["September", "October"]
    }],
    tuition_fee_per_year_usd: {
        type: Number
    },
    hostel_fee_per_year_usd: {
        type: Number,
        default: 0
    },
    other_one_time_fee_usd: {
        type: Number,
        default: 0
    },
    eligibility_criteria: {
        type: String
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = cseConnection.model("CseCourse", cseCourseSchema, "courses");
