"use strict";

const express = require("express");
const router = express.Router();

const { protect } = require("../../middleware/authMiddleware");
const { authenticateUniversity } = require("../../middleware/invite-middleware/universityAuth.middleware");
const {
    validateObjectIdParam,
    validatePaginationParams,
    validateCreateInviteBody,
    validateTemplateBody
} = require("../../middleware/invite-middleware/organizationValidation.middleware");

// Existing Controllers reused without duplication
const organizationDashboardController = require("../../controllers/invite-controllers/organizationDashboard.controller");
const organizationStudentController = require("../../controllers/invite-controllers/organizationStudent.controller");
const organizationInviteController = require("../../controllers/invite-controllers/organizationInvite.controller");
const organizationTemplateController = require("../../controllers/invite-controllers/organizationTemplate.controller");
const organizationNotificationController = require("../../controllers/invite-controllers/organizationNotification.controller");
const organizationProfileController = require("../../controllers/invite-controllers/organizationProfile.controller");
const universityAuthController = require("../../controllers/invite-controllers/universityAuth.controller");

// Apply authentication and university context verification to all university routes
router.use(protect, authenticateUniversity);

// ==========================================
// 1. UNIVERSITY DASHBOARD
// ==========================================
router.get(
    "/dashboard/summary",
    organizationDashboardController.getSummary.bind(organizationDashboardController)
);

// ==========================================
// 2. UNIVERSITY STUDENT DISCOVERY
// ==========================================
router.get(
    "/students",
    validatePaginationParams,
    organizationStudentController.getStudents.bind(organizationStudentController)
);

router.get(
    "/students/:studentId",
    organizationStudentController.getStudentById.bind(organizationStudentController)
);

// ==========================================
// 3. UNIVERSITY INVITES
// ==========================================
router.post(
    "/invites",
    validateCreateInviteBody,
    organizationInviteController.createInvite.bind(organizationInviteController)
);

router.get(
    "/invites",
    validatePaginationParams,
    organizationInviteController.getInvites.bind(organizationInviteController)
);

router.get(
    "/invites/:inviteId",
    validateObjectIdParam("inviteId"),
    organizationInviteController.getInviteById.bind(organizationInviteController)
);

router.post(
    "/invites/:inviteId/cancel",
    validateObjectIdParam("inviteId"),
    organizationInviteController.cancelInvite.bind(organizationInviteController)
);

// ==========================================
// 4. UNIVERSITY TEMPLATES
// ==========================================
router.get(
    "/templates",
    validatePaginationParams,
    organizationTemplateController.getTemplates.bind(organizationTemplateController)
);

router.get(
    "/templates/:templateId",
    validateObjectIdParam("templateId"),
    organizationTemplateController.getTemplateById.bind(organizationTemplateController)
);

router.post(
    "/templates",
    validateTemplateBody,
    organizationTemplateController.createTemplate.bind(organizationTemplateController)
);

router.put(
    "/templates/:templateId",
    validateObjectIdParam("templateId"),
    organizationTemplateController.updateTemplate.bind(organizationTemplateController)
);

router.delete(
    "/templates/:templateId",
    validateObjectIdParam("templateId"),
    organizationTemplateController.deleteTemplate.bind(organizationTemplateController)
);

// ==========================================
// 5. UNIVERSITY NOTIFICATIONS
// ==========================================
router.get(
    "/notifications",
    validatePaginationParams,
    organizationNotificationController.getNotifications.bind(organizationNotificationController)
);

router.get(
    "/notifications/unread-count",
    organizationNotificationController.getUnreadCount.bind(organizationNotificationController)
);

router.patch(
    "/notifications/:notificationId/read",
    validateObjectIdParam("notificationId"),
    organizationNotificationController.markAsRead.bind(organizationNotificationController)
);

router.patch(
    "/notifications/read-all",
    organizationNotificationController.markAllAsRead.bind(organizationNotificationController)
);

// ==========================================
// 6. UNIVERSITY PROFILE
// ==========================================
router.get(
    "/profile",
    organizationProfileController.getProfile.bind(organizationProfileController)
);

router.put(
    "/profile",
    organizationProfileController.updateProfile.bind(organizationProfileController)
);

// ==========================================
// 7. UNIVERSITY ACCOUNT SECURITY / CHANGE PASSWORD
// ==========================================
router.post(
    "/auth/change-password",
    universityAuthController.changePassword.bind(universityAuthController)
);

router.post(
    "/change-password",
    universityAuthController.changePassword.bind(universityAuthController)
);

router.post(
    "/profile/change-password",
    universityAuthController.changePassword.bind(universityAuthController)
);

module.exports = router;
