"use strict";

const mongoose = require("mongoose");
const { inviteConnection } = require("../../config/database");
const { NOTIFICATION_TYPE } = require("../../constants/invite-constants/invite.constants");

const organizationNotificationSchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.ObjectId,
        default: () => new mongoose.Types.ObjectId()
    },
    organizationId: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    type: {
        type: String,
        enum: Object.values(NOTIFICATION_TYPE),
        default: NOTIFICATION_TYPE.INVITE_SENT
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    inviteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Invite",
        default: null,
        index: true
    },
    studentId: {
        type: String,
        default: null
    },
    read: {
        type: Boolean,
        default: false,
        index: true
    },
    readAt: {
        type: Date,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: { createdAt: true, updatedAt: false },
    strict: false
});

organizationNotificationSchema.index({ organizationId: 1, read: 1, createdAt: -1 });
organizationNotificationSchema.index({ organizationId: 1, createdAt: -1 });

module.exports = inviteConnection.model("OrganizationNotification", organizationNotificationSchema, "OrganizationNotification");
