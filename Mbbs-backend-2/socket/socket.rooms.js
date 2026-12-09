"use strict";

const chatRepository = require("../repositories/chat-repositories/chatRepository");

/**
 * Socket.IO Room Management Module for One-to-One, University, Country, and Batch Groups.
 */
class SocketRoomsManager {
    // Helper to format room names cleanly
    getConversationRoomName(conversationId) {
        return `conversation:${conversationId}`;
    }

    getUserPersonalRoomName(userId) {
        return `user:${userId}`;
    }

    getUniversityRoomName(universityId) {
        return `group:university:${universityId}`;
    }

    getCountryRoomName(countryId) {
        return `group:country:${countryId}`;
    }

    getBatchRoomName(batchYear) {
        return `group:batch:${batchYear}`;
    }

    // Auto-join default user and active rooms upon socket connection
    async joinUserDefaultRooms(socket) {
        if (!socket.user || !socket.user.id) return;
        const userId = String(socket.user.id);

        // Join personal user room for direct notifications
        socket.join(this.getUserPersonalRoomName(userId));

        // Auto-join user's active conversations
        try {
            const conversations = await chatRepository.getUserConversations(userId);
            conversations.forEach(conv => {
                socket.join(this.getConversationRoomName(conv._id));
            });
        } catch (err) {
            console.error("Error joining user rooms:", err.message);
        }
    }

    // Join specific conversation room
    joinConversationRoom(socket, conversationId) {
        if (!conversationId) return;
        socket.join(this.getConversationRoomName(conversationId));
    }

    // Leave conversation room
    leaveConversationRoom(socket, conversationId) {
        if (!conversationId) return;
        socket.leave(this.getConversationRoomName(conversationId));
    }
}

module.exports = new SocketRoomsManager();
