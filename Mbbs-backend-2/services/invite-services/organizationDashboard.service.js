"use strict";

const organizationInviteRepository = require("../../repositories/invite-repositories/organizationInvite.repository");
const organizationStudentRepository = require("../../repositories/invite-repositories/organizationStudent.repository");
const organizationNotificationRepository = require("../../repositories/invite-repositories/organizationNotification.repository");

class OrganizationDashboardService {
    /**
     * Compute comprehensive dashboard summary metrics for the organization
     */
    async getDashboardSummary(organizationId) {
        const [totalStudents, metrics, recentActivityObj] = await Promise.all([
            organizationStudentRepository.countTotalStudents(),
            organizationInviteRepository.getDashboardMetrics(organizationId),
            organizationNotificationRepository.getNotifications(organizationId, { page: 1, limit: 10 })
        ]);

        const counts = metrics.counts || {};

        return {
            totalStudents,
            studentsViewed: metrics.viewedCount || 0,
            invitesSent: counts.totalSent || 0,
            pendingInvites: counts.pending || 0,
            acceptedInvites: counts.accepted || 0,
            declinedInvites: counts.declined || 0,
            recentInvites: metrics.recentInvites || [],
            recentActivity: recentActivityObj.items || []
        };
    }
}

module.exports = new OrganizationDashboardService();
