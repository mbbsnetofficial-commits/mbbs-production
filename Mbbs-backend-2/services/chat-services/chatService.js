"use strict";

const chatRepository = require("../../repositories/chat-repositories/chatRepository");

class ChatService {
    // 1. One-to-One Chat Creation / Fetching (Controlled by Admin Toggle)
    async getOrCreateDirectChat(userId, targetUserId, isAdmin = false) {
        if (!isAdmin) {
            const settings = await chatRepository.getChatSettings();
            if (!settings.direct_chat_enabled) {
                const error = new Error("1-to-1 Direct Messaging is currently disabled by Admin. Only Community Group Chats are available.");
                error.statusCode = 403;
                throw error;
            }
        }

        if (String(userId) === String(targetUserId)) {
            const error = new Error("You cannot start a direct chat with yourself.");
            error.statusCode = 400;
            throw error;
        }

        const isBlocked = await chatRepository.isBlocked(userId, targetUserId);
        if (isBlocked) {
            const error = new Error("Cannot open conversation. One of the users is blocked.");
            error.statusCode = 403;
            throw error;
        }

        return await chatRepository.findOrCreateDirectConversation(userId, targetUserId);
    }

    // 1b. Admin Settings - Enable or Disable 1-to-1 Direct Messaging System-Wide
    async updateChatSettings({ direct_chat_enabled, isAdmin, adminId }) {
        if (!isAdmin) {
            const error = new Error("Access denied. Only administrators can configure chat settings.");
            error.statusCode = 403;
            throw error;
        }
        return await chatRepository.updateChatSettings(direct_chat_enabled, adminId || "admin");
    }

    async getChatSettings() {
        return await chatRepository.getChatSettings();
    }

    // 2. Group Chats (Admin-Only Group Creation)
    async getOrCreateGroupChat({ type, title, country_id, university_id, batch_year, userId, isAdmin }) {
        if (!isAdmin) {
            const error = new Error("Access denied. Only administrators can create new group chats or communities.");
            error.statusCode = 403;
            throw error;
        }

        if (!["group_university", "group_country", "group_batch"].includes(type)) {
            const error = new Error("Invalid group chat type.");
            error.statusCode = 400;
            throw error;
        }
        return await chatRepository.findOrCreateGroupConversation({
            type,
            title,
            country_id,
            university_id,
            batch_year,
            participant_id: userId
        });
    }

    // 2b. Student / User Join Group Chat
    async joinGroupChat(userId, conversation_id) {
        const conversation = await chatRepository.getConversationById(conversation_id);
        if (!conversation || conversation.type === "direct") {
            const error = new Error("Group conversation not found.");
            error.statusCode = 404;
            throw error;
        }

        return await chatRepository.findOrCreateGroupConversation({
            type: conversation.type,
            title: conversation.title,
            country_id: conversation.country_id,
            university_id: conversation.university_id,
            batch_year: conversation.batch_year,
            participant_id: userId
        });
    }

    // 2c. Get All Public Community Groups for Students to Browse & Join
    async getPublicGroupCommunities() {
        return await chatRepository.getPublicGroupCommunities();
    }

    // 3. User Conversations List
    async getUserConversations(userId) {
        return await chatRepository.getUserConversations(userId);
    }

    // 4. Send Message (Text, Emojis, Replies)
    async sendMessage({ conversation_id, sender_id, sender_info, text, reply_to }) {
        // Check if user is banned by admin from chat
        const isBanned = await chatRepository.isUserBannedFromChat(sender_id);
        if (isBanned) {
            const error = new Error("Access denied. You have been banned from sending messages by Admin.");
            error.statusCode = 403;
            throw error;
        }

        const conversation = await chatRepository.getConversationById(conversation_id);
        if (!conversation) {
            const error = new Error("Conversation not found.");
            error.statusCode = 404;
            throw error;
        }

        // Check blocks for direct chats
        if (conversation.type === "direct") {
            const otherParticipant = conversation.participants.find(p => String(p) !== String(sender_id));
            if (otherParticipant) {
                const blocked = await chatRepository.isBlocked(sender_id, otherParticipant);
                if (blocked) {
                    const error = new Error("Cannot send message. Communication is blocked.");
                    error.statusCode = 403;
                    throw error;
                }
            }
        }

        return await chatRepository.createMessage({
            conversation_id,
            sender_id: String(sender_id),
            sender_info: sender_info || {},
            text,
            reply_to: reply_to || { message_id: null, text: "", sender_name: "" }
        });
    }

    // 5. Load Messages for a Conversation
    async getMessages(conversationId, userId, page = 1, limit = 50) {
        const conversation = await chatRepository.getConversationById(conversationId);
        if (!conversation) {
            const error = new Error("Conversation not found.");
            error.statusCode = 404;
            throw error;
        }

        const messages = await chatRepository.getConversationMessages(conversationId, page, limit);

        // Auto mark seen for user
        await chatRepository.markSeen(conversationId, userId);

        return messages.reverse(); // Return in chronological order
    }

    // 6. Edit Message
    async editMessage(messageId, userId, newText) {
        if (!newText || newText.trim() === "") {
            const error = new Error("Message text cannot be empty.");
            error.statusCode = 400;
            throw error;
        }
        const updated = await chatRepository.editMessage(messageId, userId, newText);
        if (!updated) {
            const error = new Error("Message not found or unauthorized to edit.");
            error.statusCode = 404;
            throw error;
        }
        return updated;
    }

    // 7. Delete Message (Soft Delete)
    async deleteMessage(messageId, userId) {
        const deleted = await chatRepository.softDeleteMessage(messageId, userId);
        if (!deleted) {
            const error = new Error("Message not found or unauthorized to delete.");
            error.statusCode = 404;
            throw error;
        }
        return deleted;
    }

    // 8. Search Messages / Conversations
    async searchConversations(userId, queryText) {
        if (!queryText || queryText.trim() === "") return [];
        return await chatRepository.searchMessages(userId, queryText.trim());
    }

    // 9. Block User
    async blockUser(userId, targetUserId, reason) {
        if (String(userId) === String(targetUserId)) {
            const error = new Error("You cannot block yourself.");
            error.statusCode = 400;
            throw error;
        }
        return await chatRepository.blockUser(userId, targetUserId, reason);
    }

    // 10. Unblock User
    async unblockUser(userId, targetUserId) {
        return await chatRepository.unblockUser(userId, targetUserId);
    }

    // 11. Get Blocked Users
    async getBlockedUsers(userId) {
        return await chatRepository.getBlockedUsers(userId);
    }

    // 12. Report User / Message
    async reportUserOrMessage({ reporter_id, reported_user_id, message_id, conversation_id, reason, details }) {
        return await chatRepository.reportUserOrMessage({
            reporter_id,
            reported_user_id,
            message_id,
            conversation_id,
            reason,
            details
        });
    }

    // 13. Get Presence / Last Seen
    async getUserPresence(userId) {
        return await chatRepository.getUserPresence(userId);
    }

    // 14. Search Users by Name / Email / Student ID
    async searchUsers(queryText) {
        if (!queryText || queryText.trim() === "") return [];
        return await chatRepository.searchUsers(queryText.trim());
    }
}

module.exports = new ChatService();
