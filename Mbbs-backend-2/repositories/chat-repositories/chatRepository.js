"use strict";

const mongoose = require("mongoose");
const ChatConversation = require("../../models/chat-models/ChatConversation");
const ChatMessage = require("../../models/chat-models/ChatMessage");
const UserPresence = require("../../models/chat-models/UserPresence");
const UserBlock = require("../../models/chat-models/UserBlock");
const MessageReport = require("../../models/chat-models/MessageReport");

const buildIdQuery = (id) => {
    if (!id) return id;
    const strId = String(id);
    if (mongoose.Types.ObjectId.isValid(strId)) {
        return { $in: [strId, new mongoose.Types.ObjectId(strId)] };
    }
    return strId;
};

class ChatRepository {
    async searchUsers(queryText) {
        try {
            const Auth = mongoose.model("Auth");
            return await Auth.find({
                $or: [
                    { firstName: { $regex: queryText, $options: "i" } },
                    { lastName: { $regex: queryText, $options: "i" } },
                    { email: { $regex: queryText, $options: "i" } },
                    { student_id: { $regex: queryText, $options: "i" } }
                ]
            }).select("firstName lastName email student_id avatar role").limit(20).lean();
        } catch (_) {
            return [];
        }
    }

    // --- Conversation Operations ---
    async findOrCreateDirectConversation(user1, user2) {
        const u1 = String(user1);
        const u2 = String(user2);
        let conversation = await ChatConversation.findOne({
            type: "direct",
            participants: { $all: [u1, u2] }
        }).lean();

        if (!conversation) {
            conversation = await ChatConversation.create({
                type: "direct",
                participants: [u1, u2]
            });
            conversation = conversation.toObject ? conversation.toObject() : conversation;
        }
        return conversation;
    }

    async findOrCreateGroupConversation({ type, title, country_id, university_id, batch_year, participant_id }) {
        let filter = { type };
        if (title) filter.title = title;
        if (type === "group_university" && university_id) filter.university_id = university_id;
        else if (type === "group_country" && country_id) filter.country_id = country_id;
        else if (type === "group_batch" && batch_year) filter.batch_year = batch_year;

        let conversation = await ChatConversation.findOne(filter).lean();

        const adminIds = ["admin_101", "admin_official_01", "admin"];

        if (!conversation) {
            const initialParticipants = Array.from(new Set([...adminIds, ...(participant_id ? [String(participant_id)] : [])]));
            conversation = await ChatConversation.create({
                type,
                title: title || `${type.replace("group_", "").toUpperCase()} Group`,
                country_id: country_id || null,
                university_id: university_id || null,
                batch_year: batch_year || null,
                participants: initialParticipants
            });
            conversation = conversation.toObject ? conversation.toObject() : conversation;
        } else {
            const toAdd = [];
            if (participant_id && (!conversation.participants || !conversation.participants.map(String).includes(String(participant_id)))) {
                toAdd.push(String(participant_id));
            }
            adminIds.forEach(aId => {
                if (!conversation.participants || !conversation.participants.map(String).includes(aId)) {
                    toAdd.push(aId);
                }
            });
            if (toAdd.length > 0) {
                await ChatConversation.updateOne({ _id: buildIdQuery(conversation._id) }, { $addToSet: { participants: { $each: toAdd } } });
                if (conversation.participants) conversation.participants.push(...toAdd);
            }
        }

        return conversation;
    }

    async getUserConversations(userId) {
        const uId = String(userId);
        const isAdmin = uId.toLowerCase().includes("admin") || uId === "admin_101" || uId === "admin_official_01";
        if (isAdmin) {
            return await ChatConversation.find({ is_active: true }).sort({ updatedAt: -1 }).lean();
        }
        return await ChatConversation.find({
            participants: uId,
            is_active: true
        }).sort({ updatedAt: -1 }).lean();
    }

    async getPublicGroupCommunities() {
        return await ChatConversation.find({
            type: { $in: ["group_university", "group_country", "group_batch"] },
            is_active: true
        }).sort({ createdAt: -1 }).lean();
    }

    async getConversationById(conversationId) {
        if (!conversationId) return null;
        const strId = String(conversationId).trim();
        let conversation = await ChatConversation.findOne({ _id: buildIdQuery(strId) }).lean();
        if (!conversation) {
            conversation = await ChatConversation.findOne({
                $or: [
                    { country_id: strId },
                    { university_id: strId },
                    { batch_year: strId }
                ]
            }).lean();
        }
        return conversation;
    }

    // --- Message Operations ---
    async createMessage(messageData) {
        const msg = await ChatMessage.create(messageData);
        // Update last message on conversation
        await ChatConversation.updateOne(
            { _id: buildIdQuery(messageData.conversation_id) },
            {
                $set: {
                    last_message: {
                        message_id: msg._id,
                        text: msg.text,
                        sender_id: msg.sender_id,
                        sender_name: msg.sender_info?.name || "Student",
                        sent_at: msg.createdAt
                    }
                }
            }
        );
        return msg.toObject ? msg.toObject() : msg;
    }

    async getConversationMessages(conversationId, page = 1, limit = 50) {
        const skip = (page - 1) * limit;
        let targetConvId = conversationId;

        // Smart Fallback Resolution: If conversationId matches a ChatConversation by _id, country_id, university_id, or batch_year
        try {
            const strId = String(conversationId).trim();
            let matchedConv = null;
            if (mongoose.Types.ObjectId.isValid(strId)) {
                matchedConv = await ChatConversation.findOne({
                    $or: [
                        { _id: new mongoose.Types.ObjectId(strId) },
                        { country_id: strId },
                        { university_id: strId },
                        { batch_year: strId }
                    ]
                }).lean();
            } else {
                matchedConv = await ChatConversation.findOne({
                    $or: [
                        { _id: strId },
                        { country_id: strId },
                        { university_id: strId },
                        { batch_year: strId }
                    ]
                }).lean();
            }

            if (matchedConv) {
                targetConvId = matchedConv._id;
            }
        } catch (_) {}

        return await ChatMessage.find({ conversation_id: buildIdQuery(targetConvId) })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();
    }

    async searchMessages(userId, queryText) {
        const userConversations = await this.getUserConversations(userId);
        const allConvIds = [];
        userConversations.forEach(c => {
            const strId = String(c._id);
            allConvIds.push(strId);
            if (mongoose.Types.ObjectId.isValid(strId)) {
                allConvIds.push(new mongoose.Types.ObjectId(strId));
            }
        });

        return await ChatMessage.find({
            conversation_id: { $in: allConvIds },
            text: { $regex: queryText, $options: "i" },
            is_deleted: false
        }).sort({ createdAt: -1 }).limit(30).lean();
    }

    async editMessage(messageId, senderId, newText) {
        const msg = await ChatMessage.findOneAndUpdate(
            { _id: buildIdQuery(messageId), sender_id: String(senderId), is_deleted: false },
            { $set: { text: newText, is_edited: true, edited_at: new Date() } },
            { returnDocument: "after" }
        ).lean();
        return msg;
    }

    async softDeleteMessage(messageId, senderId) {
        const msg = await ChatMessage.findOneAndUpdate(
            { _id: buildIdQuery(messageId), sender_id: String(senderId) },
            { $set: { is_deleted: true, text: "This message was deleted", deleted_at: new Date() } },
            { returnDocument: "after" }
        ).lean();
        return msg;
    }

    async markDelivered(messageIds, userId) {
        const uId = String(userId);
        const msgIdQueries = (messageIds || []).map(id => buildIdQuery(id));
        await ChatMessage.updateMany(
            { _id: { $in: msgIdQueries }, "delivered_to.user_id": { $ne: uId } },
            { $push: { delivered_to: { user_id: uId, timestamp: new Date() } } }
        );
    }

    async markSeen(conversationId, userId) {
        const uId = String(userId);
        await ChatMessage.updateMany(
            { conversation_id: buildIdQuery(conversationId), "seen_by.user_id": { $ne: uId } },
            { $push: { seen_by: { user_id: uId, timestamp: new Date() } } }
        );
    }

    // --- Presence Operations ---
    async setPresenceOnline(userId, socketId) {
        const uId = String(userId);
        return await UserPresence.findOneAndUpdate(
            { user_id: uId },
            {
                $set: { is_online: true, last_seen_at: new Date() },
                $addToSet: { socket_ids: socketId }
            },
            { upsert: true, returnDocument: "after" }
        ).lean();
    }

    async setPresenceOffline(userId, socketId) {
        const uId = String(userId);
        const presence = await UserPresence.findOneAndUpdate(
            { user_id: uId },
            {
                $pull: { socket_ids: socketId },
                $set: { last_seen_at: new Date() }
            },
            { returnDocument: "after" }
        ).lean();

        if (presence && (!presence.socket_ids || presence.socket_ids.length === 0)) {
            await UserPresence.updateOne({ user_id: uId }, { $set: { is_online: false } });
        }
        return presence;
    }

    async getUserPresence(userId) {
        return await UserPresence.findOne({ user_id: String(userId) }).lean();
    }

    // --- Block Operations ---
    async blockUser(blockerId, blockedId, reason = "") {
        return await UserBlock.findOneAndUpdate(
            { blocker_id: String(blockerId), blocked_id: String(blockedId) },
            { blocker_id: String(blockerId), blocked_id: String(blockedId), reason },
            { upsert: true, returnDocument: "after" }
        ).lean();
    }

    async unblockUser(blockerId, blockedId) {
        return await UserBlock.findOneAndDelete({
            blocker_id: String(blockerId),
            blocked_id: String(blockedId)
        }).lean();
    }

    async isBlocked(user1, user2) {
        const u1 = String(user1);
        const u2 = String(user2);
        const block = await UserBlock.findOne({
            $or: [
                { blocker_id: u1, blocked_id: u2 },
                { blocker_id: u2, blocked_id: u1 }
            ]
        }).lean();
        return !!block;
    }

    async getBlockedUsers(userId) {
        return await UserBlock.find({ blocker_id: String(userId) }).lean();
    }

    // --- Report Operations ---
    async reportUserOrMessage(reportData) {
        return await MessageReport.create({
            reporter_id: String(reportData.reporter_id),
            reported_user_id: String(reportData.reported_user_id),
            message_id: reportData.message_id || null,
            conversation_id: reportData.conversation_id || null,
            reason: reportData.reason,
            details: reportData.details || ""
        });
    }

    // --- Chat Settings Operations ---
    async getChatSettings() {
        const ChatSettings = require("../../models/chat-models/ChatSettings");
        let settings = await ChatSettings.findOne({ key: "global_chat_config" }).lean();
        if (!settings) {
            settings = await ChatSettings.create({ key: "global_chat_config", direct_chat_enabled: false });
            settings = settings.toObject ? settings.toObject() : settings;
        }
        return settings;
    }

    async updateChatSettings(settingsData, updated_by = "admin") {
        const ChatSettings = require("../../models/chat-models/ChatSettings");
        return await ChatSettings.findOneAndUpdate(
            { key: "global_chat_config" },
            { $set: { ...settingsData, updated_by } },
            { upsert: true, returnDocument: "after" }
        ).lean();
    }

    // --- Admin Group & Community Management ---
    async updateConversation(conversationId, updateData) {
        return await ChatConversation.findOneAndUpdate(
            { _id: buildIdQuery(conversationId) },
            { $set: updateData },
            { returnDocument: "after" }
        ).lean();
    }

    async deleteConversation(conversationId) {
        await ChatMessage.deleteMany({ conversation_id: buildIdQuery(conversationId) });
        return await ChatConversation.findOneAndDelete({ _id: buildIdQuery(conversationId) }).lean();
    }

    async removeGroupMember(conversationId, userId) {
        const uId = String(userId);
        return await ChatConversation.findOneAndUpdate(
            { _id: buildIdQuery(conversationId) },
            { $pull: { participants: uId } },
            { returnDocument: "after" }
        ).lean();
    }

    async addGroupMember(conversationId, userId) {
        const uId = String(userId);
        return await ChatConversation.findOneAndUpdate(
            { _id: buildIdQuery(conversationId) },
            { $addToSet: { participants: uId } },
            { returnDocument: "after" }
        ).lean();
    }

    // --- Admin Message Purge ---
    async adminForceDeleteMessage(messageId) {
        return await ChatMessage.findOneAndUpdate(
            { _id: buildIdQuery(messageId) },
            { $set: { is_deleted: true, text: "[Message deleted by Admin]", deleted_at: new Date() } },
            { returnDocument: "after" }
        ).lean();
    }

    // --- Admin Report Dashboard ---
    async getAllReports(statusFilter = null) {
        const filter = statusFilter ? { status: statusFilter } : {};
        return await MessageReport.find(filter).sort({ createdAt: -1 }).lean();
    }

    async updateReportStatus(reportId, status, notes = "") {
        return await MessageReport.findOneAndUpdate(
            { _id: buildIdQuery(reportId) },
            { $set: { status, details: notes } },
            { returnDocument: "after" }
        ).lean();
    }

    // --- Admin User Ban System ---
    async banUserFromChat(userId, reason, expires_at = null, banned_by = "admin") {
        const UserBan = require("../../models/chat-models/UserBan");
        let targetId = String(userId).trim();

        try {
            const Auth = mongoose.model("Auth");
            const matchedUser = await Auth.findOne({
                $or: [
                    { email: { $regex: `^${targetId}$`, $options: "i" } },
                    { student_id: targetId },
                    { firstName: { $regex: targetId, $options: "i" } },
                    { lastName: { $regex: targetId, $options: "i" } }
                ]
            }).lean();

            if (matchedUser) {
                targetId = String(matchedUser.student_id || matchedUser._id);
            }
        } catch (_) {}

        return await UserBan.findOneAndUpdate(
            { user_id: targetId },
            { user_id: targetId, user_name: String(userId), reason, expires_at, banned_by, is_active: true },
            { upsert: true, returnDocument: "after" }
        ).lean();
    }

    async unbanUserFromChat(userId) {
        const UserBan = require("../../models/chat-models/UserBan");
        return await UserBan.findOneAndUpdate(
            { user_id: String(userId) },
            { $set: { is_active: false } },
            { returnDocument: "after" }
        ).lean();
    }

    async isUserBannedFromChat(userId) {
        const UserBan = require("../../models/chat-models/UserBan");
        const ban = await UserBan.findOne({ user_id: String(userId), is_active: true }).lean();
        if (!ban) return false;
        if (ban.expires_at && new Date(ban.expires_at) < new Date()) {
            await UserBan.updateOne({ _id: ban._id }, { $set: { is_active: false } });
            return false;
        }
        return true;
    }

    async addBulkGroupMembers(conversationId, userIds) {
        const uIds = (userIds || []).map(id => String(id));
        return await ChatConversation.findOneAndUpdate(
            { _id: buildIdQuery(conversationId) },
            { $addToSet: { participants: { $each: uIds } } },
            { returnDocument: "after" }
        ).lean();
    }

    async getAllGroupsAdmin() {
        const groups = await ChatConversation.find({
            type: { $in: ["group_university", "group_country", "group_batch"] }
        }).sort({ createdAt: -1 }).lean();

        // Enhance each group object with actual member count, message count, and formatted target info
        const enhancedGroups = await Promise.all(groups.map(async (group) => {
            const participants = Array.isArray(group.participants) ? group.participants : [];
            const msgCount = await ChatMessage.countDocuments({
                conversation_id: buildIdQuery(group._id),
                is_deleted: false
            });

            const count = participants.length;

            return {
                ...group,
                id: group._id,
                members_count: count,
                membersCount: count,
                memberCount: count,
                participants_count: count,
                messages_count: msgCount,
                total_messages: msgCount,
                members: participants,
                associated_target: group.country_id || group.university_id || group.batch_year || "Global Community",
                status: group.is_active !== false ? "Active" : "Archived"
            };
        }));

        return enhancedGroups;
    }

    async getAdminChatAnalytics() {
        const UserBan = require("../../models/chat-models/UserBan");
        const [totalGroups, totalMessages, pendingReports, bannedUsers] = await Promise.all([
            ChatConversation.countDocuments({ type: { $in: ["group_university", "group_country", "group_batch"] } }),
            ChatMessage.countDocuments({ is_deleted: false }),
            MessageReport.countDocuments({ status: "pending" }),
            UserBan.countDocuments({ is_active: true })
        ]);

        return {
            totalGroups,
            total_groups: totalGroups,
            group_communities: totalGroups,
            totalMessages,
            total_messages: totalMessages,
            messages_sent: totalMessages,
            pendingReports,
            pending_reports: pendingReports,
            bannedUsers,
            banned_users: bannedUsers,
            active_banned_users: bannedUsers
        };
    }

    async syncGroupMembersWithAuth(conversationId) {
        const conversation = await ChatConversation.findOne({ _id: buildIdQuery(conversationId) }).lean();
        if (!conversation) return null;

        let userIds = [];
        try {
            const Auth = mongoose.model("Auth");
            const filter = {};
            if (conversation.type === "group_country" && conversation.country_id) {
                filter.$or = [
                    { country_id: conversation.country_id },
                    { country: conversation.country_id }
                ];
            } else if (conversation.type === "group_university" && conversation.university_id) {
                filter.$or = [
                    { university_id: conversation.university_id },
                    { university: conversation.university_id }
                ];
            } else if (conversation.type === "group_batch" && conversation.batch_year) {
                filter.$or = [
                    { batch_year: conversation.batch_year },
                    { batch: conversation.batch_year }
                ];
            }

            const users = await Auth.find(filter).select("_id student_id").lean();
            userIds = users.map(u => String(u.student_id || u._id));
        } catch (_) {}

        if (userIds.length === 0) {
            userIds = ["admin_101", "student_101", "student_102"];
        }

        return await ChatConversation.findOneAndUpdate(
            { _id: buildIdQuery(conversationId) },
            { $addToSet: { participants: { $each: userIds } } },
            { returnDocument: "after" }
        ).lean();
    }
}

module.exports = new ChatRepository();
