"use strict";

const express = require("express");
const router = express.Router();

const { protect } = require("../../middleware/authMiddleware");
const { requireOrganizationContext } = require("../../middleware/invite-middleware/organizationAuth.middleware");
const {
    validateObjectIdParam,
    validatePaginationParams,
    validateCreateInviteBody,
    validateTemplateBody
} = require("../../middleware/invite-middleware/organizationValidation.middleware");

// Controllers
const organizationDashboardController = require("../../controllers/invite-controllers/organizationDashboard.controller");
const organizationStudentController = require("../../controllers/invite-controllers/organizationStudent.controller");
const organizationInviteController = require("../../controllers/invite-controllers/organizationInvite.controller");
const organizationTemplateController = require("../../controllers/invite-controllers/organizationTemplate.controller");
const organizationNotificationController = require("../../controllers/invite-controllers/organizationNotification.controller");
const organizationProfileController = require("../../controllers/invite-controllers/organizationProfile.controller");

// Apply authentication and organization context globally to all organization routes
router.use(protect, requireOrganizationContext);

/**
 * @swagger
 * tags:
 *   name: University / Organization Invite Portal
 *   description: Official Endpoints for University / Organization Discovery, Invites, Templates, Notifications & Profile
 */

/**
 * @swagger
 * /api/v1/organization/dashboard/summary:
 *   get:
 *     summary: Retrieve University Dashboard Summary & KPI Statistics
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard summary data retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
    "/dashboard/summary",
    organizationDashboardController.getSummary.bind(organizationDashboardController)
);

/**
 * @swagger
 * /api/v1/organization/students:
 *   get:
 *     summary: Discover and Filter Students for Admission Invitations
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: course
 *         schema:
 *           type: string
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *       - in: query
 *         name: entranceExam
 *         schema:
 *           type: string
 *       - in: query
 *         name: profileCompletion
 *         schema:
 *           type: number
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, profileCompletion, neetScore, pcbPercentage]
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Students retrieved successfully
 */
router.get(
    "/students",
    validatePaginationParams,
    organizationStudentController.getStudents.bind(organizationStudentController)
);

/**
 * @swagger
 * /api/v1/organization/students/{studentId}:
 *   get:
 *     summary: Retrieve Single Student Profile for Organization Review
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: studentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Student profile retrieved
 *       404:
 *         description: Student not found
 */
router.get(
    "/students/:studentId",
    organizationStudentController.getStudentById.bind(organizationStudentController)
);

/**
 * @swagger
 * /api/v1/organization/invites:
 *   post:
 *     summary: Send Admission Invitation to a Student
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - studentId
 *             properties:
 *               studentId:
 *                 type: string
 *               templateId:
 *                 type: string
 *               subject:
 *                 type: string
 *               message:
 *                 type: string
 *               expiresAt:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Invitation sent successfully
 *       404:
 *         description: Student or Template not found
 *       409:
 *         description: Active invite already exists (Conflict)
 */
router.post(
    "/invites",
    validateCreateInviteBody,
    organizationInviteController.createInvite.bind(organizationInviteController)
);

/**
 * @swagger
 * /api/v1/organization/invites:
 *   get:
 *     summary: Retrieve Organization's Sent Invitations
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, VIEWED, ACCEPTED, DECLINED, CANCELLED, EXPIRED]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Organization invites retrieved
 */
router.get(
    "/invites",
    validatePaginationParams,
    organizationInviteController.getInvites.bind(organizationInviteController)
);

/**
 * @swagger
 * /api/v1/organization/invites/{inviteId}:
 *   get:
 *     summary: Retrieve Specific Invitation Details & History
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: inviteId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Invitation details retrieved
 *       404:
 *         description: Invite not found
 */
router.get(
    "/invites/:inviteId",
    validateObjectIdParam("inviteId"),
    organizationInviteController.getInviteById.bind(organizationInviteController)
);

/**
 * @swagger
 * /api/v1/organization/invites/{inviteId}/cancel:
 *   post:
 *     summary: Cancel an Active Invitation
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: inviteId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Invitation cancelled successfully
 *       404:
 *         description: Invite not found
 *       409:
 *         description: Cannot cancel accepted or declined invite
 */
router.post(
    "/invites/:inviteId/cancel",
    validateObjectIdParam("inviteId"),
    organizationInviteController.cancelInvite.bind(organizationInviteController)
);

/**
 * @swagger
 * /api/v1/organization/templates:
 *   get:
 *     summary: Retrieve Reusable Invitation Templates
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Templates list retrieved
 */
router.get(
    "/templates",
    validatePaginationParams,
    organizationTemplateController.getTemplates.bind(organizationTemplateController)
);

/**
 * @swagger
 * /api/v1/organization/templates/{templateId}:
 *   get:
 *     summary: Retrieve Specific Template Details
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: templateId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Template details retrieved
 *       404:
 *         description: Template not found
 */
router.get(
    "/templates/:templateId",
    validateObjectIdParam("templateId"),
    organizationTemplateController.getTemplateById.bind(organizationTemplateController)
);

/**
 * @swagger
 * /api/v1/organization/templates:
 *   post:
 *     summary: Create New Reusable Invitation Template
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - subject
 *               - message
 *             properties:
 *               name:
 *                 type: string
 *               subject:
 *                 type: string
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: Template created successfully
 */
router.post(
    "/templates",
    validateTemplateBody,
    organizationTemplateController.createTemplate.bind(organizationTemplateController)
);

/**
 * @swagger
 * /api/v1/organization/templates/{templateId}:
 *   put:
 *     summary: Update Existing Invitation Template
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: templateId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               subject:
 *                 type: string
 *               message:
 *                 type: string
 *     responses:
 *       200:
 *         description: Template updated successfully
 *       404:
 *         description: Template not found
 */
router.put(
    "/templates/:templateId",
    validateObjectIdParam("templateId"),
    organizationTemplateController.updateTemplate.bind(organizationTemplateController)
);

/**
 * @swagger
 * /api/v1/organization/templates/{templateId}:
 *   delete:
 *     summary: Soft Delete / Archive Invitation Template
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: templateId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Template deleted successfully
 *       404:
 *         description: Template not found
 */
router.delete(
    "/templates/:templateId",
    validateObjectIdParam("templateId"),
    organizationTemplateController.deleteTemplate.bind(organizationTemplateController)
);

/**
 * @swagger
 * /api/v1/organization/notifications:
 *   get:
 *     summary: Retrieve Organization Notifications
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: unreadOnly
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Notifications retrieved
 */
router.get(
    "/notifications",
    validatePaginationParams,
    organizationNotificationController.getNotifications.bind(organizationNotificationController)
);

/**
 * @swagger
 * /api/v1/organization/notifications/unread-count:
 *   get:
 *     summary: Retrieve Unread Notification Count
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unread notification count retrieved
 */
router.get(
    "/notifications/unread-count",
    organizationNotificationController.getUnreadCount.bind(organizationNotificationController)
);

/**
 * @swagger
 * /api/v1/organization/notifications/{notificationId}/read:
 *   patch:
 *     summary: Mark Single Notification as Read
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: notificationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Notification marked as read
 *       404:
 *         description: Notification not found
 */
router.patch(
    "/notifications/:notificationId/read",
    validateObjectIdParam("notificationId"),
    organizationNotificationController.markAsRead.bind(organizationNotificationController)
);

/**
 * @swagger
 * /api/v1/organization/notifications/read-all:
 *   patch:
 *     summary: Mark All Organization Notifications as Read
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read
 */
router.patch(
    "/notifications/read-all",
    organizationNotificationController.markAllAsRead.bind(organizationNotificationController)
);

/**
 * @swagger
 * /api/v1/organization/profile:
 *   get:
 *     summary: Retrieve Authenticated Organization Profile
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved
 */
router.get(
    "/profile",
    organizationProfileController.getProfile.bind(organizationProfileController)
);

/**
 * @swagger
 * /api/v1/organization/profile:
 *   put:
 *     summary: Update Authenticated Organization Profile
 *     tags: [University / Organization Invite Portal]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               country:
 *                 type: string
 *               city:
 *                 type: string
 *               logo:
 *                 type: string
 *               description:
 *                 type: string
 *               website:
 *                 type: string
 *               contactEmail:
 *                 type: string
 *               contactPhone:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
router.put(
    "/profile",
    organizationProfileController.updateProfile.bind(organizationProfileController)
);

module.exports = router;
