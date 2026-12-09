"use strict";

const mongoose = require("mongoose");
const { inviteConnection } = require("../../config/database");

const inviteTemplateSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.ObjectId,
        default: () => new mongoose.Types.ObjectId()
    },
    organizationId: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    subject: {
        type: String,
        required: true,
        trim: true
    },
    message: {
        type: String,
        required: true,
        trim: true
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true
    },
    deletedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true,
    strict: false
});

inviteTemplateSchema.index({ organizationId: 1, isDeleted: 1, createdAt: -1 });

module.exports = inviteConnection.model("InviteTemplate", inviteTemplateSchema, "InviteTemplate");
