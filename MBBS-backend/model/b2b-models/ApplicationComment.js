"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const COMMENT_VISIBILITY = {
    INTERNAL: "internal",
    COLLABORATION: "collaboration",
    STUDENT_VISIBLE: "student_visible",
    ADMIN_ONLY: "admin_only"
};

const applicationCommentSchema = new mongoose.Schema({
    comment_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    application_id: {
        type: String,
        required: [true, "Application ID is required"],
        trim: true,
        index: true
    },
    author_agency_id: {
        type: String,
        required: [true, "Author agency ID is required"],
        trim: true
    },
    author_member_id: {
        type: String,
        required: [true, "Author member ID is required"],
        trim: true
    },
    author_name: {
        type: String,
        required: true,
        trim: true
    },
    author_role: {
        type: String,
        required: true,
        trim: true
    },
    visibility: {
        type: String,
        enum: Object.values(COMMENT_VISIBILITY),
        default: COMMENT_VISIBILITY.COLLABORATION,
        index: true
    },
    content: {
        type: String,
        required: [true, "Comment text is required"],
        trim: true
    },
    attachments: [{
        file_url: { type: String, trim: true },
        file_name: { type: String, trim: true }
    }]
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    autoIndex: false,
    autoCreate: false
});

applicationCommentSchema.index({ application_id: 1, visibility: 1, created_at: 1 });

const ApplicationComment = cseConnection.model("ApplicationComment", applicationCommentSchema, "application_comments");

module.exports = {
    ApplicationComment,
    COMMENT_VISIBILITY
};

