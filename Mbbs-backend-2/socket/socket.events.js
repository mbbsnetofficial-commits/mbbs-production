"use strict";

const chatService = require("../services/chat-services/chatService");
const chatRepository = require("../repositories/chat-repositories/chatRepository");
const socketRooms = require("./socket.rooms");

/**
 * Socket.IO Real-Time Event Handlers covering all 17 chat requirements.
 */
const registerSocketEvents = (io, socket) => {
    const userId = String(socket.user.id);
    const userName = socket.user.name || "Student";

    // 1. Connection & Online Presence Tracking
    chatRepository.setPresenceOnline(userId, socket.id).then(presence => {
        // Broadcast user online event to all personal rooms
        socket.broadcast.emit("user_status_change", {
            user_id: userId,
            is_online: true,
            last_seen_at: new Date()
        });
    });

    // Auto-join user rooms
    socketRooms.joinUserDefaultRooms(socket);

    // 2. Join Conversation Room Event
    socket.on("join_conversation", async (data, callback) => {
        try {
            const conversationId = typeof data === "string" ? data : data.conversation_id;
            socketRooms.joinConversationRoom(socket, conversationId);
            if (callback) callback({ status: "success", conversation_id: conversationId });
        } catch (err) {
            if (callback) callback({ status: "error", message: err.message });
        }
    });

    // 3. Leave Conversation Room Event
    socket.on("leave_conversation", (data) => {
        const conversationId = typeof data === "string" ? data : data.conversation_id;
        socketRooms.leaveConversationRoom(socket, conversationId);
    });

    // 4. Send Real-Time Text / Emoji / Reply Message Event
    socket.on("send_message", async (data, callback) => {
        try {
            // Case A: If data is already a full saved message object from REST API
            if (data && data._id && data.conversation_id) {
                const roomName = socketRooms.getConversationRoomName(data.conversation_id);
                socket.to(roomName).emit("receive_message", data);
                if (callback) callback({ status: "success", data });
                return;
            }

            // Case B: Direct socket message payload
            const { conversation_id, text, reply_to, sender_id, sender_info } = data;
            if (!text || text.trim() === "") {
                if (callback) return callback({ status: "error", message: "Text cannot be empty." });
                return;
            }

            const effectiveSenderId = sender_id || userId;
            const effectiveSenderInfo = sender_info || { name: userName, email: socket.user.email || "" };

            const message = await chatService.sendMessage({
                conversation_id,
                sender_id: effectiveSenderId,
                sender_info: effectiveSenderInfo,
                text: text.trim(),
                reply_to
            });

            const roomName = socketRooms.getConversationRoomName(conversation_id);

            // Broadcast message to room members (EXCLUDING the sender socket to prevent echo)
            socket.to(roomName).emit("receive_message", message);

            // Auto-emit delivered status to sender
            socket.emit("message_delivered", {
                message_id: message._id,
                conversation_id,
                user_id: effectiveSenderId,
                delivered_at: new Date()
            });

            if (callback) callback({ status: "success", data: message });
        } catch (err) {
            if (callback) callback({ status: "error", message: err.message });
        }
    });

    // 5. Typing Indicator Events (typing_start & typing_stop)
    socket.on("typing_start", (data) => {
        const conversationId = typeof data === "string" ? data : data.conversation_id;
        const roomName = socketRooms.getConversationRoomName(conversationId);
        socket.to(roomName).emit("user_typing", {
            conversation_id: conversationId,
            user_id: userId,
            user_name: userName,
            is_typing: true
        });
    });

    socket.on("typing_stop", (data) => {
        const conversationId = typeof data === "string" ? data : data.conversation_id;
        const roomName = socketRooms.getConversationRoomName(conversationId);
        socket.to(roomName).emit("user_typing", {
            conversation_id: conversationId,
            user_id: userId,
            user_name: userName,
            is_typing: false
        });
    });

    // 6. Edit Message Real-Time Event
    socket.on("edit_message", async (data, callback) => {
        try {
            const { message_id, text } = data;
            const updated = await chatService.editMessage(message_id, userId, text);
            const roomName = socketRooms.getConversationRoomName(updated.conversation_id);

            io.to(roomName).emit("message_updated", updated);
            if (callback) callback({ status: "success", data: updated });
        } catch (err) {
            if (callback) callback({ status: "error", message: err.message });
        }
    });

    // 7. Delete Message Real-Time Event
    socket.on("delete_message", async (data, callback) => {
        try {
            const { message_id } = data;
            const deleted = await chatService.deleteMessage(message_id, userId);
            const roomName = socketRooms.getConversationRoomName(deleted.conversation_id);

            io.to(roomName).emit("message_deleted", {
                message_id: deleted._id,
                conversation_id: deleted.conversation_id,
                text: "This message was deleted",
                is_deleted: true
            });
            if (callback) callback({ status: "success", data: deleted });
        } catch (err) {
            if (callback) callback({ status: "error", message: err.message });
        }
    });

    // 8. Mark Message / Conversation Seen Event
    socket.on("mark_seen", async (data) => {
        try {
            const conversationId = typeof data === "string" ? data : data.conversation_id;
            await chatRepository.markSeen(conversationId, userId);
            const roomName = socketRooms.getConversationRoomName(conversationId);

            io.to(roomName).emit("conversation_seen", {
                conversation_id: conversationId,
                seen_by_user_id: userId,
                seen_at: new Date()
            });
        } catch (err) {
            console.error("Mark seen socket error:", err.message);
        }
    });

    // 9. Disconnect & Offline Presence Event
    socket.on("disconnect", async () => {
        const presence = await chatRepository.setPresenceOffline(userId, socket.id);
        if (!presence || !presence.is_online) {
            socket.broadcast.emit("user_status_change", {
                user_id: userId,
                is_online: false,
                last_seen_at: new Date()
            });
        }
    });
};

module.exports = {
    registerSocketEvents
};
