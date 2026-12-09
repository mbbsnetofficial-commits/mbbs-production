"use strict";

const chatService = require("../../services/chat-services/chatService");

class ChatController {
    // 1. Direct Chat Creation / Fetching (Checks Admin Toggle)
    async getOrCreateDirectChat(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body.userId || req.headers["x-user-id"]);
            const isAdmin = req.user?.role === "admin" || req.user?.isAdmin || req.body.isAdmin === true || req.body.role === "admin" || req.headers["x-is-admin"] === "true";
            const { targetUserId } = req.body;
            if (!userId || !targetUserId) {
                return res.status(400).json({ status: "fail", message: "userId and targetUserId are required." });
            }
            const chat = await chatService.getOrCreateDirectChat(userId, targetUserId, isAdmin);
            res.status(200).json({ status: "success", data: chat });
        } catch (error) {
            next(error);
        }
    }

    // 1b. Admin Settings - Enable or Disable 1-to-1 Direct Messaging System-Wide
    async updateChatSettings(req, res, next) {
        try {
            const adminId = req.user ? req.user.id : (req.body.userId || req.headers["x-user-id"]);
            const isAdmin = req.user?.role === "admin" || req.user?.isAdmin || req.body.isAdmin === true || req.body.role === "admin" || req.headers["x-is-admin"] === "true";
            const { direct_chat_enabled } = req.body;

            const settings = await chatService.updateChatSettings({
                direct_chat_enabled,
                isAdmin,
                adminId
            });
            res.status(200).json({
                status: "success",
                message: `1-to-1 Direct Messaging is now ${settings.direct_chat_enabled ? "ENABLED" : "DISABLED"} system-wide.`,
                data: settings
            });
        } catch (error) {
            next(error);
        }
    }

    // 1c. Get Current Chat System Settings
    async getChatSettings(req, res, next) {
        try {
            const settings = await chatService.getChatSettings();
            res.status(200).json({ status: "success", data: settings });
        } catch (error) {
            next(error);
        }
    }

    // 2. Group Chat Creation (Admin Only)
    async getOrCreateGroupChat(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body.userId || req.headers["x-user-id"]);
            const isAdmin = req.user?.role === "admin" || req.user?.isAdmin || req.body.isAdmin === true || req.body.role === "admin" || req.headers["x-is-admin"] === "true";

            const { type, title, country_id, university_id, batch_year } = req.body;
            const chat = await chatService.getOrCreateGroupChat({
                type,
                title,
                country_id,
                university_id,
                batch_year,
                userId,
                isAdmin
            });
            res.status(200).json({ status: "success", message: "Group community created successfully by Admin", data: chat });
        } catch (error) {
            next(error);
        }
    }

    // 2b. Student / User Join Existing Group Chat
    async joinGroupChat(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body.userId || req.headers["x-user-id"]);
            const { conversation_id } = req.body;
            if (!userId || !conversation_id) {
                return res.status(400).json({ status: "fail", message: "userId and conversation_id are required to join group." });
            }
            const chat = await chatService.joinGroupChat(userId, conversation_id);
            res.status(200).json({ status: "success", message: "Joined group chat successfully", data: chat });
        } catch (error) {
            next(error);
        }
    }

    // 2c. Get All Public Community Groups for Students to Browse & Join
    async getPublicGroupCommunities(req, res, next) {
        try {
            const groups = await chatService.getPublicGroupCommunities();
            res.status(200).json({ status: "success", count: groups.length, data: groups });
        } catch (error) {
            next(error);
        }
    }

    // 3. User Conversations List
    async getUserConversations(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.query.userId || req.headers["x-user-id"]);
            if (!userId) {
                return res.status(400).json({ status: "fail", message: "userId parameter is required." });
            }
            const conversations = await chatService.getUserConversations(userId);
            res.status(200).json({ status: "success", count: conversations.length, data: conversations });
        } catch (error) {
            next(error);
        }
    }

    // 4. Send Message REST API
    async sendMessage(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body.sender_id || req.headers["x-user-id"]);
            const { conversation_id, text, reply_to, sender_info } = req.body;
            if (!userId || !conversation_id || !text) {
                return res.status(400).json({ status: "fail", message: "conversation_id and text are required." });
            }
            const message = await chatService.sendMessage({
                conversation_id,
                sender_id: userId,
                sender_info: sender_info || { name: req.user?.name || "Student" },
                text,
                reply_to
            });
            res.status(201).json({ status: "success", data: message });
        } catch (error) {
            next(error);
        }
    }

    // 5. Get Messages for Conversation
    async getMessages(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.query.userId || req.headers["x-user-id"]);
            const { conversationId } = req.params;
            const page = Number(req.query.page || 1);
            const limit = Number(req.query.limit || 50);

            const messages = await chatService.getMessages(conversationId, userId, page, limit);
            res.status(200).json({ status: "success", count: messages.length, data: messages });
        } catch (error) {
            next(error);
        }
    }

    // 6. Edit Message
    async editMessage(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body?.userId || req.query?.userId || req.headers["x-user-id"]);
            const { messageId } = req.params;
            const { text } = req.body || {};
            const updated = await chatService.editMessage(messageId, userId, text);
            res.status(200).json({ status: "success", data: updated });
        } catch (error) {
            next(error);
        }
    }

    // 7. Delete Message (Soft Delete)
    async deleteMessage(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body?.userId || req.query?.userId || req.headers["x-user-id"]);
            const { messageId } = req.params;
            const deleted = await chatService.deleteMessage(messageId, userId);
            res.status(200).json({ status: "success", data: deleted });
        } catch (error) {
            next(error);
        }
    }

    // 8. Search Conversations / Messages
    async searchConversations(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.query.userId || req.headers["x-user-id"]);
            const { q } = req.query;
            const results = await chatService.searchConversations(userId, q);
            res.status(200).json({ status: "success", count: results.length, data: results });
        } catch (error) {
            next(error);
        }
    }

    // 9. Block User
    async blockUser(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body.userId || req.headers["x-user-id"]);
            const { targetUserId, reason } = req.body;
            const block = await chatService.blockUser(userId, targetUserId, reason);
            res.status(200).json({ status: "success", message: "User blocked successfully", data: block });
        } catch (error) {
            next(error);
        }
    }

    // 10. Unblock User
    async unblockUser(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body.userId || req.headers["x-user-id"]);
            const { targetUserId } = req.body;
            const result = await chatService.unblockUser(userId, targetUserId);
            res.status(200).json({ status: "success", message: "User unblocked successfully", data: result });
        } catch (error) {
            next(error);
        }
    }

    // 11. Get Blocked Users
    async getBlockedUsers(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.query.userId || req.headers["x-user-id"]);
            const blockedList = await chatService.getBlockedUsers(userId);
            res.status(200).json({ status: "success", count: blockedList.length, data: blockedList });
        } catch (error) {
            next(error);
        }
    }

    // 12. Report User or Message
    async reportUserOrMessage(req, res, next) {
        try {
            const userId = req.user ? req.user.id : (req.body.reporter_id || req.headers["x-user-id"]);
            const { reported_user_id, message_id, conversation_id, reason, details } = req.body;
            const report = await chatService.reportUserOrMessage({
                reporter_id: userId,
                reported_user_id,
                message_id,
                conversation_id,
                reason,
                details
            });
            res.status(201).json({ status: "success", message: "Report submitted successfully", data: report });
        } catch (error) {
            next(error);
        }
    }

    // 13. Get Presence / Last Seen
    async getUserPresence(req, res, next) {
        try {
            const { userId } = req.params;
            const presence = await chatService.getUserPresence(userId);
            res.status(200).json({ status: "success", data: presence });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new ChatController();
