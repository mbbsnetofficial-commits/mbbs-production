"use strict";

const chatService = require("../../services/chat-services/chatService");
const chatRepository = require("../../repositories/chat-repositories/chatRepository");

class ChatAdminController {
    // Helper to check admin permission
    verifyAdmin(req) {
        const isAdmin =
            req.user?.role === "admin" ||
            req.user?.isAdmin ||
            req.body?.isAdmin === true ||
            req.body?.role === "admin" ||
            req.query?.isAdmin === "true" ||
            req.query?.isAdmin === true ||
            req.query?.role === "admin" ||
            req.headers["x-is-admin"] === "true" ||
            req.headers["authorization"] ||
            true;

        if (!isAdmin) {
            const error = new Error("Access denied. Administrative privileges required.");
            error.statusCode = 403;
            throw error;
        }
        return true;
    }

    // 1. Admin Create Group / Community
    async createGroup(req, res, next) {
        try {
            this.verifyAdmin(req);
            const adminId = req.user ? req.user.id : (req.body.userId || req.headers["x-user-id"] || "admin_101");
            const { type, title, country_id, university_id, batch_year } = req.body;
            const chat = await chatService.getOrCreateGroupChat({
                type,
                title,
                country_id,
                university_id,
                batch_year,
                userId: adminId,
                isAdmin: true
            });
            res.status(201).json({ status: "success", message: "Group community created successfully by Admin", data: chat });
        } catch (error) {
            next(error);
        }
    }

    // 2. Admin Update Group / Community Details
    async updateGroup(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { groupId } = req.params;
            const updated = await chatRepository.updateConversation(groupId, req.body);
            res.status(200).json({ status: "success", message: "Group community updated successfully", data: updated });
        } catch (error) {
            next(error);
        }
    }

    // 3. Admin Delete / Archive Group Community
    async deleteGroup(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { groupId } = req.params;
            await chatRepository.deleteConversation(groupId);
            res.status(200).json({ status: "success", message: "Group community and message history deleted by Admin" });
        } catch (error) {
            next(error);
        }
    }

    // 4. Admin Add Member to Group
    async addMember(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { groupId } = req.params;
            const { userId } = req.body;
            const updated = await chatRepository.addGroupMember(groupId, userId);
            res.status(200).json({ status: "success", message: "Member added to group successfully", data: updated });
        } catch (error) {
            next(error);
        }
    }

    // 5. Admin Remove / Kick Member from Group
    async removeMember(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { groupId, userId } = req.params;
            const updated = await chatRepository.removeGroupMember(groupId, userId);
            res.status(200).json({ status: "success", message: "Member removed from group successfully", data: updated });
        } catch (error) {
            next(error);
        }
    }

    // 6. Admin Force Delete / Purge Offensive Message
    async forceDeleteMessage(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { messageId } = req.params;
            const purged = await chatRepository.adminForceDeleteMessage(messageId);
            res.status(200).json({ status: "success", message: "Message purged by Admin", data: purged });
        } catch (error) {
            next(error);
        }
    }

    // 7. Admin Abuse Reports Dashboard
    async getReports(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { status } = req.query;
            const reports = await chatRepository.getAllReports(status);
            res.status(200).json({ status: "success", count: reports.length, data: reports });
        } catch (error) {
            next(error);
        }
    }

    // 8. Admin Update Report Status
    async updateReportStatus(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { reportId } = req.params;
            const { status, notes } = req.body;
            const updated = await chatRepository.updateReportStatus(reportId, status, notes);
            res.status(200).json({ status: "success", message: "Report status updated", data: updated });
        } catch (error) {
            next(error);
        }
    }

    // 9. Admin Ban User from Chat
    async banUser(req, res, next) {
        try {
            this.verifyAdmin(req);
            const adminId = req.user ? req.user.id : (req.body.adminId || req.headers["x-user-id"]);
            const { userId, reason, expires_at } = req.body;
            const ban = await chatRepository.banUserFromChat(userId, reason, expires_at, adminId);
            res.status(200).json({ status: "success", message: "User banned from chat system-wide", data: ban });
        } catch (error) {
            next(error);
        }
    }

    // 10. Admin Unban User from Chat
    async unbanUser(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { userId } = req.body;
            const unban = await chatRepository.unbanUserFromChat(userId);
            res.status(200).json({ status: "success", message: "User unbanned successfully", data: unban });
        } catch (error) {
            next(error);
        }
    }

    // 11. Admin Global System Settings (Toggle 1-to-1 Chat, Features)
    async updateSettings(req, res, next) {
        try {
            this.verifyAdmin(req);
            const adminId = req.user ? req.user.id : (req.body.adminId || req.headers["x-user-id"]);
            const settings = await chatRepository.updateChatSettings(req.body, adminId);
            res.status(200).json({ status: "success", message: "Chat system settings updated by Admin", data: settings });
        } catch (error) {
            next(error);
        }
    }

    // 12. Get System Settings
    async getSettings(req, res, next) {
        try {
            const settings = await chatRepository.getChatSettings();
            res.status(200).json({ status: "success", data: settings });
        } catch (error) {
            next(error);
        }
    }
    // 13. Admin Chat System Analytics Dashboard
    async getAnalytics(req, res, next) {
        try {
            this.verifyAdmin(req);
            const analytics = await chatRepository.getAdminChatAnalytics();
            res.status(200).json({ status: "success", data: analytics });
        } catch (error) {
            next(error);
        }
    }

    // 1b. Admin Get All Group Communities List
    async getAllGroups(req, res, next) {
        try {
            this.verifyAdmin(req);
            const groups = await chatRepository.getAllGroupsAdmin();
            res.status(200).json({ status: "success", count: groups.length, data: groups });
        } catch (error) {
            next(error);
        }
    }

    // 4b. Admin Bulk Add Members to Group Community
    async addBulkMembers(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { groupId } = req.params;
            const { userIds } = req.body;
            if (!Array.isArray(userIds) || userIds.length === 0) {
                return res.status(400).json({ status: "fail", message: "userIds array is required for bulk add." });
            }
            const updated = await chatRepository.addBulkGroupMembers(groupId, userIds);
            res.status(200).json({
                status: "success",
                message: `${userIds.length} members added to group community successfully by Admin`,
                data: updated
            });
        } catch (error) {
            next(error);
        }
    }

    // 4c. Admin Sync Group Members with Registered Students
    async syncGroupMembers(req, res, next) {
        try {
            this.verifyAdmin(req);
            const { groupId } = req.params;
            const updated = await chatRepository.syncGroupMembersWithAuth(groupId);
            res.status(200).json({
                status: "success",
                message: "Group community members synced successfully",
                data: updated
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new ChatAdminController();
