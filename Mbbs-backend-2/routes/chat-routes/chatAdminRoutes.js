"use strict";

const express = require("express");
const router = express.Router();
const chatAdminController = require("../../controllers/chat-controllers/chatAdminController");
const { optionalAuth } = require("../../middleware/CSE-middleware/cseMiddleware");

router.use(optionalAuth);

/**
 * @swagger
 * tags:
 *   name: Chat Admin Control & Moderation
 *   description: Administrative Control APIs for Managing Group Communities, System Toggles, Abuse Reports & User Bans
 */

// ==========================================
// 1. GROUP & COMMUNITY ADMINISTRATION
// ==========================================

/**
 * @swagger
 * /api/v1/chat/admin/groups:
 *   get:
 *     summary: Admin - List All Created Group Communities
 *     tags: [Chat Admin Control & Moderation]
 *     responses:
 *       200: { description: List of all group communities }
 *   post:
 *     summary: Admin - Create Group Chat Community (University, Country, or Batch)
 *     tags: [Chat Admin Control & Moderation]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, title, isAdmin]
 *             properties:
 *               type: { type: string, enum: ["group_university", "group_country", "group_batch"], example: "group_university" }
 *               title: { type: string, example: "Altai State Medical University Official Community" }
 *               university_id: { type: string, example: "09bdf4dd9e6d2872e83618a9" }
 *               country_id: { type: string, example: "29a10213243546576879b9c0" }
 *               batch_year: { type: string, example: "2025" }
 *               userId: { type: string, example: "admin_101" }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       201: { description: Group community created successfully by Admin }
 */
router.get("/groups", (req, res, next) => chatAdminController.getAllGroups(req, res, next));
router.post("/groups", (req, res, next) => chatAdminController.createGroup(req, res, next));

/**
 * @swagger
 * /api/v1/chat/admin/groups/{groupId}:
 *   patch:
 *     summary: Admin - Update Group Community Details (Title, Avatar, Status)
 *     tags: [Chat Admin Control & Moderation]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Group updated successfully }
 *   delete:
 *     summary: Admin - Delete Group Community and Message History
 *     tags: [Chat Admin Control & Moderation]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Group deleted successfully }
 */
router.patch("/groups/:groupId", (req, res, next) => chatAdminController.updateGroup(req, res, next));
router.delete("/groups/:groupId", (req, res, next) => chatAdminController.deleteGroup(req, res, next));

/**
 * @swagger
 * /api/v1/chat/admin/groups/{groupId}/members:
 *   post:
 *     summary: Admin - Force Add Member to Group Community
 *     tags: [Chat Admin Control & Moderation]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, isAdmin]
 *             properties:
 *               userId: { type: string, example: "student_101" }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       200: { description: Member added to group }
 */
router.post("/groups/:groupId/members", (req, res, next) => chatAdminController.addMember(req, res, next));

/**
 * @swagger
 * /api/v1/chat/admin/groups/{groupId}/members/bulk:
 *   post:
 *     summary: Admin - Bulk Add Multiple Members to Group Community
 *     tags: [Chat Admin Control & Moderation]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userIds, isAdmin]
 *             properties:
 *               userIds: { type: array, items: { type: string }, example: ["student_101", "student_102", "student_103"] }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       200: { description: Bulk members added to group community }
 */
router.post("/groups/:groupId/members/bulk", (req, res, next) => chatAdminController.addBulkMembers(req, res, next));
router.post("/groups/:groupId/sync-members", (req, res, next) => chatAdminController.syncGroupMembers(req, res, next));
router.post("/groups/:groupId/members/sync", (req, res, next) => chatAdminController.syncGroupMembers(req, res, next));

/**
 * @swagger
 * /api/v1/chat/admin/groups/{groupId}/members/{userId}:
 *   delete:
 *     summary: Admin - Kick / Remove Member from Group Community
 *     tags: [Chat Admin Control & Moderation]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Member removed from group }
 */
router.delete("/groups/:groupId/members/:userId", (req, res, next) => chatAdminController.removeMember(req, res, next));

/**
 * @swagger
 * /api/v1/chat/admin/analytics:
 *   get:
 *     summary: Admin - Chat System Analytics & Moderation Summary Dashboard
 *     tags: [Chat Admin Control & Moderation]
 *     responses:
 *       200: { description: Chat system analytics summary }
 */
router.get("/analytics", (req, res, next) => chatAdminController.getAnalytics(req, res, next));


// ==========================================
// 2. MESSAGE MODERATION & PURGING
// ==========================================

/**
 * @swagger
 * /api/v1/chat/admin/messages/{messageId}:
 *   delete:
 *     summary: Admin - Force Purge / Delete Any Offensive Message
 *     tags: [Chat Admin Control & Moderation]
 *     parameters:
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Message purged by Admin }
 */
router.delete("/messages/:messageId", (req, res, next) => chatAdminController.forceDeleteMessage(req, res, next));


// ==========================================
// 3. ABUSE REPORTS DASHBOARD
// ==========================================

/**
 * @swagger
 * /api/v1/chat/admin/reports:
 *   get:
 *     summary: Admin - View All User & Message Abuse Reports
 *     tags: [Chat Admin Control & Moderation]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: ["pending", "reviewed", "dismissed", "actioned"] }
 *     responses:
 *       200: { description: List of abuse reports }
 */
router.get("/reports", (req, res, next) => chatAdminController.getReports(req, res, next));

/**
 * @swagger
 * /api/v1/chat/admin/reports/{reportId}:
 *   patch:
 *     summary: Admin - Update Abuse Report Status (Reviewed, Dismissed, Actioned)
 *     tags: [Chat Admin Control & Moderation]
 *     parameters:
 *       - in: path
 *         name: reportId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status, isAdmin]
 *             properties:
 *               status: { type: string, enum: ["pending", "reviewed", "dismissed", "actioned"], example: "actioned" }
 *               notes: { type: string, example: "User warned and offensive message purged" }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       200: { description: Report status updated }
 */
router.patch("/reports/:reportId", (req, res, next) => chatAdminController.updateReportStatus(req, res, next));


// ==========================================
// 4. USER BAN & UNBAN SYSTEM
// ==========================================

/**
 * @swagger
 * /api/v1/chat/admin/users/ban:
 *   post:
 *     summary: Admin - Ban User System-Wide from Chat Features
 *     tags: [Chat Admin Control & Moderation]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, reason, isAdmin]
 *             properties:
 *               userId: { type: string, example: "user_999" }
 *               reason: { type: string, example: "Repeated abuse in group chats" }
 *               expires_at: { type: string, format: "date-time", nullable: true }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       200: { description: User banned from chat system-wide }
 */
router.post("/users/ban", (req, res, next) => chatAdminController.banUser(req, res, next));

/**
 * @swagger
 * /api/v1/chat/admin/users/unban:
 *   post:
 *     summary: Admin - Unban User System-Wide from Chat Features
 *     tags: [Chat Admin Control & Moderation]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, isAdmin]
 *             properties:
 *               userId: { type: string, example: "user_999" }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       200: { description: User unbanned successfully }
 */
router.post("/users/unban", (req, res, next) => chatAdminController.unbanUser(req, res, next));


// ==========================================
// 5. GLOBAL CHAT SYSTEM SETTINGS
// ==========================================

/**
 * @swagger
 * /api/v1/chat/admin/settings:
 *   get:
 *     summary: Admin - Get Global Chat System Settings
 *     tags: [Chat Admin Control & Moderation]
 *     responses:
 *       200: { description: Current global chat system settings }
 *   patch:
 *     summary: Admin - Update System-Wide Chat Settings (Toggle 1-to-1 Messaging, Features)
 *     tags: [Chat Admin Control & Moderation]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isAdmin]
 *             properties:
 *               direct_chat_enabled: { type: boolean, example: false, description: "Enable/disable 1-to-1 direct chat" }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       200: { description: Chat system settings updated by Admin }
 */
router.get("/settings", (req, res, next) => chatAdminController.getSettings(req, res, next));
router.patch("/settings", (req, res, next) => chatAdminController.updateSettings(req, res, next));

module.exports = router;
