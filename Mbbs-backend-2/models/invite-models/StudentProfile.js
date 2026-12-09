"use strict";

const mongoose = require("mongoose");
const { inviteConnection } = require("../../config/database");

const examEntrySchema = new mongoose.Schema({
    exam: { type: String, trim: true, default: "" },
    year: { type: Number, default: null },
    score: { type: Number, default: null },
    maximumScore: { type: Number, default: null },
    percentile: { type: Number, default: null },
    rank: { type: Number, default: null },
    rollNumber: { type: String, trim: true, default: "" },
    qualified: { type: Boolean, default: null }
}, { _id: false });

const studentProfileSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.ObjectId,
        default: () => new mongoose.Types.ObjectId()
    },
    studentId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    student_id: {
        type: String,
        index: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },
    photo: {
        type: String,
        default: ""
    },
    photoUrl: {
        type: String,
        default: ""
    },
    avatar: {
        type: String,
        default: ""
    },

    // --- CANONICAL & LEGACY PERSONAL SECTION ---
    personal: {
        photo: { type: String, default: "" },
        avatar: { type: String, default: "" },
        // Canonical fields
        firstName: { type: String, default: "" },
        lastName: { type: String, default: "" },
        dateOfBirth: { type: Date, default: null },
        gender: { type: String, default: "" },
        nationality: { type: String, default: "" },
        location: {
            country: { type: String, default: "" },
            state: { type: String, default: "" },
            city: { type: String, default: "" },
            address: { type: String, default: "" },
            pincode: { type: String, default: "" }
        },

        // Legacy compatibility fields (preserved for read compatibility)
        fullName: { type: String, default: "" },
        age: { type: Number, default: null },
        phone: { type: String, default: "" },
        phoneNumber: { type: String, default: "" },
        email: { type: String, default: "" },
        emergencyContact: { type: String, default: "" },
        emergencyPhone: { type: String, default: "" },
        emergencyRelation: { type: String, default: "" },
        passportNumber: { type: String, default: "" },
        city: { type: String, default: "" },
        state: { type: String, default: "" },
        country: { type: String, default: "" },
        address: { type: String, default: "" },
        pincode: { type: String, default: "" }
    },

    // --- CANONICAL & LEGACY ACADEMIC SECTION ---
    academic: {
        // Canonical nested structure
        school: {
            name: { type: String, default: "" },
            country: { type: String, default: "" },
            state: { type: String, default: "" },
            city: { type: String, default: "" }
        },
        secondary: {
            board: { type: String, default: "" },
            passingYear: { type: Number, default: null },
            marks: { type: Number, default: null },
            maximumMarks: { type: Number, default: null },
            percentage: { type: Number, default: null }
        },
        higherSecondary: {
            board: { type: String, default: "" },
            passingYear: { type: Number, default: null },
            marks: { type: Number, default: null },
            maximumMarks: { type: Number, default: null },
            percentage: { type: Number, default: null }
        },
        subjects: {
            physics: {
                marks: { type: Number, default: null },
                maximumMarks: { type: Number, default: null }
            },
            chemistry: {
                marks: { type: Number, default: null },
                maximumMarks: { type: Number, default: null }
            },
            biology: {
                marks: { type: Number, default: null },
                maximumMarks: { type: Number, default: null }
            },
            english: {
                marks: { type: Number, default: null },
                maximumMarks: { type: Number, default: null }
            }
        },
        pcbPercentage: { type: Number, default: null },

        // Legacy compatibility & mobile app fields
        tenthMarks: { type: Number, default: null },
        tenthBoard: { type: String, default: "" },
        tenthPassingYear: { type: Number, default: null },
        tenthSchool: { type: String, default: "" },
        eleventhMarks: { type: Number, default: null },
        eleventhBoard: { type: String, default: "" },
        eleventhPassingYear: { type: Number, default: null },
        eleventhSchool: { type: String, default: "" },
        twelfthMarks: { type: Number, default: null },
        twelfthGrade: { type: String, default: "" },
        twelfthBoard: { type: String, default: "" },
        twelfthPassingYear: { type: Number, default: null },
        twelfthSchool: { type: String, default: "" },
        boardOfEducation: { type: String, default: "" },
        physicsMarks: { type: Number, default: null },
        chemistryMarks: { type: Number, default: null },
        biologyMarks: { type: Number, default: null },
        englishMarks: { type: Number, default: null },
        pcbAggregate: { type: Number, default: null },
        schoolName: { type: String, default: "" },
        englishTestType: { type: String, default: "" },
        englishTestScore: { type: String, default: "" },
        englishTestYear: { type: Number, default: null }
    },

    // --- CANONICAL & LEGACY ENTRANCE SECTION ---
    entrance: {
        // Canonical structure
        exams: {
            type: [examEntrySchema],
            default: []
        },

        // Legacy compatibility fields
        examinationType: { type: String, default: "" },
        examType: { type: String, default: "" },
        examYear: { type: Number, default: null },
        score: { type: Number, default: null },
        rollNumber: { type: String, default: "" },
        qualified: { type: Boolean, default: null },
        neetScore: { type: Number, default: null },
        neetRollNumber: { type: String, default: "" },
        neetYear: { type: Number, default: null },
        neetQualified: { type: Boolean, default: null },
        ucatScore: { type: Number, default: null },
        isatScore: { type: Number, default: null },
        gamsatScore: { type: Number, default: null },
        mcatScore: { type: Number, default: null },
        otherExams: { type: [mongoose.Schema.Types.Mixed], default: [] }
    },

    // --- CANONICAL & LEGACY PREFERENCES SECTION ---
    preferences: {
        // Canonical nested structure
        study: {
            course: { type: String, default: "" },
            specialization: { type: String, default: "" },
            durationYears: { type: Number, default: null },
            language: { type: String, default: "" }
        },
        destinations: {
            countries: { type: [String], default: [] },
            universities: { type: [String], default: [] }
        },
        intake: {
            preferredIntakes: { type: [String], default: [] }
        },
        budget: {
            minimum: { type: Number, default: null },
            maximum: { type: Number, default: null },
            currency: { type: String, default: "" }
        },
        requirements: {
            hostelRequired: { type: Boolean, default: null },
            scholarshipRequired: { type: Boolean, default: null }
        },

        // Legacy compatibility & mobile app fields
        preferredCountries: { type: [String], default: [] },
        preferredUniversities: { type: [mongoose.Schema.Types.Mixed], default: [] },
        preferredBudgetUsd: { type: Number, default: null },
        annualBudget: { type: String, default: "" },
        preferredIntake: { type: mongoose.Schema.Types.Mixed, default: "" },
        targetIntake: { type: String, default: "" },
        intake_year: { type: String, default: "" },
        intake_month: { type: String, default: "" },
        intakeYear: { type: String, default: "" },
        intakeMonth: { type: String, default: "" },
        preferredLanguage: { type: String, default: "" },
        instructionMedium: { type: String, default: "" },
        course: { type: String, default: "" },
        preferredCourse: { type: String, default: "" },
        specialization: { type: String, default: "" }
    },

    // --- CANONICAL GOALS SECTION ---
    goals: {
        intendedCareer: { type: String, default: "" },
        futurePracticeCountry: { type: String, default: "" },
        postgraduateInterest: { type: String, default: "" },
        futureSpecialization: { type: String, default: "" }
    },

    // --- ESSENTIAL DOCUMENTS SECTION ---
    documents: {
        passport: {
            name: { type: String, default: "International Passport" },
            description: { type: String, default: "Valid front & back photo ID page" },
            url: { type: String, default: "" },
            publicId: { type: String, default: "" },
            status: { type: String, default: "Not Uploaded" },
            uploadedAt: { type: Date, default: null }
        },
        tenthCertificate: {
            name: { type: String, default: "Class 10th Certificate" },
            description: { type: String, default: "Date of birth proof" },
            url: { type: String, default: "" },
            publicId: { type: String, default: "" },
            status: { type: String, default: "Not Uploaded" },
            uploadedAt: { type: Date, default: null }
        },
        twelfthMarksheet: {
            name: { type: String, default: "Class 12th PCB Marksheet" },
            description: { type: String, default: "Physics, Chemistry, Biology scores" },
            url: { type: String, default: "" },
            publicId: { type: String, default: "" },
            status: { type: String, default: "Not Uploaded" },
            uploadedAt: { type: Date, default: null }
        },
        neetScorecard: {
            name: { type: String, default: "NEET Official Scorecard" },
            description: { type: String, default: "NTA verified scorecard PDF" },
            url: { type: String, default: "" },
            publicId: { type: String, default: "" },
            status: { type: String, default: "Not Uploaded" },
            uploadedAt: { type: Date, default: null }
        }
    },

    // --- CANONICAL VISIBILITY SECTION ---
    visibility: {
        discoverable: { type: Boolean, default: true }
    },

    // --- PROFILE COMPLETION ---
    profileCompletion: {
        type: Number,
        default: 0,
        index: true
    }
}, {
    timestamps: true,
    strict: false
});

// Pre-save hook to synchronize studentId and student_id
studentProfileSchema.pre("save", function () {
    if (this.studentId && !this.student_id) {
        this.student_id = this.studentId;
    } else if (this.student_id && !this.studentId) {
        this.studentId = this.student_id;
    }
});

// Performance compound indexes for discovery, filtering, and sorting
studentProfileSchema.index({ "visibility.discoverable": 1, createdAt: -1 });
studentProfileSchema.index({ "visibility.discoverable": 1, profileCompletion: -1 });
studentProfileSchema.index({ "visibility.discoverable": 1, "entrance.neetScore": -1 });
studentProfileSchema.index({ "visibility.discoverable": 1, "academic.pcbPercentage": -1 });
studentProfileSchema.index({ "visibility.discoverable": 1, "personal.country": 1 });
studentProfileSchema.index({ "visibility.discoverable": 1, "preferences.course": 1 });
studentProfileSchema.index({ "personal.fullName": 1 });
studentProfileSchema.index({ createdAt: -1 });

module.exports = inviteConnection.model("StudentProfile", studentProfileSchema, "profile");
