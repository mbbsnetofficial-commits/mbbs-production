"use strict";

const express = require("express");
const router = express.Router();
const chatController = require("../../controllers/chat-controllers/chatController");
const { optionalAuth } = require("../../middleware/CSE-middleware/cseMiddleware");

router.use(optionalAuth);

/**
 * @swagger
 * tags:
 *   name: Real-Time Student Chat & Community
 *   description: Endpoints for 1-to-1, University, Country & Batch Group Messaging
 */

// ==========================================
// 1. CONVERSATION INITIALIZATION & THREADS
// ==========================================

/**
 * @swagger
 * /api/v1/chat/settings:
 *   get:
 *     summary: Get Current Global Chat System Settings (Check if 1-to-1 messaging is enabled)
 *     tags: [Real-Time Student Chat & Community]
 *     responses:
 *       200: { description: Current chat system settings }
 */
router.get("/settings", (req, res, next) => chatController.getChatSettings(req, res, next));

/**
 * @swagger
 * /api/v1/chat/admin/settings:
 *   patch:
 *     summary: Admin Only - Enable or Disable 1-to-1 Direct Messaging System-Wide
 *     tags: [Real-Time Student Chat & Community]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [direct_chat_enabled, isAdmin]
 *             properties:
 *               direct_chat_enabled: { type: boolean, example: false, description: "Set to false to restrict users to Community Groups only" }
 *               userId: { type: string, example: "admin_101" }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       200: { description: Chat settings updated successfully }
 *       403: { description: Access denied - Only administrators can configure chat settings }
 */
// router.patch("/admin/settings", (req, res, next) => chatController.updateChatSettings(req, res, next));

/**
 * @swagger
 * /api/v1/chat/direct:
 *   post:
 *     summary: Get or Initialize 1-to-1 Direct Chat Thread (Fails if disabled by Admin)
 *     tags: [Real-Time Student Chat & Community]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, targetUserId]
 *             properties:
 *               userId: { type: string, example: "user_101" }
 *               targetUserId: { type: string, example: "user_202" }
 *     responses:
 *       200: { description: Direct conversation thread returned }
 *       403: { description: 1-to-1 Direct Messaging is currently disabled by Admin }
 */
router.post("/direct", (req, res, next) => chatController.getOrCreateDirectChat(req, res, next));

/**
 * @swagger
 * /api/v1/chat/group:
 *   post:
 *     summary: Admin Only - Create Group Chat or Community (University, Country, or Batch)
 *     tags: [Real-Time Student Chat & Community]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, isAdmin]
 *             properties:
 *               type: { type: string, enum: ["group_university", "group_country", "group_batch"], example: "group_university" }
 *               title: { type: string, example: "Altai State Medical University Group" }
 *               university_id: { type: string, example: "09bdf4dd9e6d2872e83618a9" }
 *               country_id: { type: string, example: "29a10213243546576879b9c0" }
 *               batch_year: { type: string, example: "2025" }
 *               userId: { type: string, example: "admin_101" }
 *               isAdmin: { type: boolean, example: true }
 *     responses:
 *       200: { description: Group community created successfully by Admin }
 *       403: { description: Access denied - Only administrators can create group chats }
 */
router.post("/group", (req, res, next) => chatController.getOrCreateGroupChat(req, res, next));

/**
 * @swagger
 * /api/v1/chat/group/join:
 *   post:
 *     summary: Student / User - Join an Existing Admin-Created Group Community
 *     tags: [Real-Time Student Chat & Community]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, conversation_id]
 *             properties:
 *               userId: { type: string, example: "student_101" }
 *               conversation_id: { type: string, example: "66b0a1b2c3d4e5f6789a0b1c" }
 *     responses:
 *       200: { description: Joined group chat successfully }
 */
router.post("/group/join", (req, res, next) => chatController.joinGroupChat(req, res, next));

/**
 * @swagger
 * /api/v1/chat/groups/public:
 *   get:
 *     summary: Browse All Available Admin-Created Community Groups
 *     tags: [Real-Time Student Chat & Community]
 *     responses:
 *       200: { description: List of available community groups to join }
 */
router.get("/groups/public", (req, res, next) => chatController.getPublicGroupCommunities(req, res, next));

/**
 * @swagger
 * /api/v1/chat/conversations:
 *   get:
 *     summary: List All Active Conversations for Student
 *     tags: [Real-Time Student Chat & Community]
 *     parameters:
 *       - in: query
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *         example: "user_101"
 *     responses:
 *       200: { description: List of active chat threads }
 */
router.get("/conversations", (req, res, next) => chatController.getUserConversations(req, res, next));


// ==========================================
// 2. MESSAGING OPERATIONS & SEARCH
// ==========================================

/**
 * @swagger
 * /api/v1/chat/messages:
 *   post:
 *     summary: Send Text Message (Supports Emojis, Replies & Text)
 *     tags: [Real-Time Student Chat & Community]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [conversation_id, text]
 *             properties:
 *               conversation_id: { type: string, example: "66b0a1b2c3d4e5f6789a0b1c" }
 *               text: { type: string, example: "Hello Doctor! 🩺😁" }
 *               reply_to:
 *                 type: object
 *                 properties:
 *                   message_id: { type: string }
 *                   text: { type: string }
 *                   sender_name: { type: string }
 *     responses:
 *       201: { description: Message sent successfully }
 */
router.post("/messages", (req, res, next) => chatController.sendMessage(req, res, next));

/**
 * @swagger
 * /api/v1/chat/messages/{conversationId}:
 *   get:
 *     summary: Load Message History for a Conversation (Paginated)
 *     tags: [Real-Time Student Chat & Community]
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *     responses:
 *       200: { description: Message history array }
 */
router.get("/messages/:conversationId", (req, res, next) => chatController.getMessages(req, res, next));

/**
 * @swagger
 * /api/v1/chat/messages/{messageId}:
 *   patch:
 *     summary: Edit Sent Message Content
 *     tags: [Real-Time Student Chat & Community]
 *     parameters:
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text]
 *             properties:
 *               text: { type: string, example: "Updated message text 🚀" }
 *     responses:
 *       200: { description: Message updated successfully }
 *   delete:
 *     summary: Soft Delete Sent Message
 *     tags: [Real-Time Student Chat & Community]
 *     parameters:
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Message marked as deleted }
 */
router.patch("/messages/:messageId", (req, res, next) => chatController.editMessage(req, res, next));
router.delete("/messages/:messageId", (req, res, next) => chatController.deleteMessage(req, res, next));

/**
 * @swagger
 * /api/v1/chat/search:
 *   get:
 *     summary: Search Messages Across All Conversations by Keyword
 *     tags: [Real-Time Student Chat & Community]
 *     parameters:
 *       - in: query
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string }
 *         example: "admission"
 *     responses:
 *       200: { description: Search results array }
 */
router.get("/search", (req, res, next) => chatController.searchConversations(req, res, next));


// ==========================================
// 3. USER PRESENCE & LAST SEEN
// ==========================================

/**
 * @swagger
 * /api/v1/chat/presence/{userId}:
 *   get:
 *     summary: Check Online / Offline Presence & Last Seen Timestamp
 *     tags: [Real-Time Student Chat & Community]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User presence and last seen data }
 */
router.get("/presence/:userId", (req, res, next) => chatController.getUserPresence(req, res, next));


// ==========================================
// 4. BLOCK & REPORT OPERATIONS
// ==========================================

/**
 * @swagger
 * /api/v1/chat/block:
 *   post:
 *     summary: Block a User from Direct Messaging
 *     tags: [Real-Time Student Chat & Community]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, targetUserId]
 *             properties:
 *               userId: { type: string, example: "user_101" }
 *               targetUserId: { type: string, example: "user_999" }
 *               reason: { type: string, example: "Spamming" }
 *     responses:
 *       200: { description: User blocked successfully }
 */
router.post("/block", (req, res, next) => chatController.blockUser(req, res, next));

/**
 * @swagger
 * /api/v1/chat/unblock:
 *   post:
 *     summary: Unblock a Previously Blocked User
 *     tags: [Real-Time Student Chat & Community]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, targetUserId]
 *             properties:
 *               userId: { type: string, example: "user_101" }
 *               targetUserId: { type: string, example: "user_999" }
 *     responses:
 *       200: { description: User unblocked successfully }
 */
router.post("/unblock", (req, res, next) => chatController.unblockUser(req, res, next));

/**
 * @swagger
 * /api/v1/chat/blocked:
 *   get:
 *     summary: Get List of Blocked Users for Student
 *     tags: [Real-Time Student Chat & Community]
 *     parameters:
 *       - in: query
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of blocked users }
 */
router.get("/blocked", (req, res, next) => chatController.getBlockedUsers(req, res, next));

/**
 * @swagger
 * /api/v1/chat/report:
 *   post:
 *     summary: Report Inappropriate Message or User
 *     tags: [Real-Time Student Chat & Community]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reporter_id, reported_user_id, reason]
 *             properties:
 *               reporter_id: { type: string, example: "user_101" }
 *               reported_user_id: { type: string, example: "user_999" }
 *               message_id: { type: string }
 *               conversation_id: { type: string }
 *               reason: { type: string, example: "Inappropriate language" }
 *               details: { type: string, example: "Used offensive language in group chat" }
 *     responses:
 *       201: { description: Report submitted successfully }
 */
router.post("/report", (req, res, next) => chatController.reportUserOrMessage(req, res, next));

module.exports = router;
