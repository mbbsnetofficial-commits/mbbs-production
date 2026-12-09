"use strict";

const express = require("express");
const router = express.Router();

const { protect } = require("../../middleware/authMiddleware");
const { requireStudentContext } = require("../../middleware/invite-middleware/inviteOwnership.middleware");
const {
    validateInviteIdParam,
    validateInviteQueryParams,
    validateDeclineBody
} = require("../../middleware/invite-middleware/inviteValidation.middleware");
const studentInviteController = require("../../controllers/invite-controllers/studentInvite.controller");

// All invite endpoints require valid authentication and student context
router.use(protect, requireStudentContext);

/**
 * @route   GET /api/v1/student/invites/summary
 * @desc    Get student invite status summary counts
 * @access  Private (Student)
 */
router.get("/summary", studentInviteController.getInviteSummary.bind(studentInviteController));

/**
 * @route   GET /api/v1/student/invites
 * @desc    Get paginated invites belonging to the student with optional status filter
 * @access  Private (Student)
 */
router.get("/", validateInviteQueryParams, studentInviteController.getInvites.bind(studentInviteController));

/**
 * @route   GET /api/v1/student/invites/:inviteId
 * @desc    Get single invite details (strictly owned)
 * @access  Private (Student)
 */
router.get("/:inviteId", validateInviteIdParam, studentInviteController.getInviteById.bind(studentInviteController));

/**
 * @route   POST /api/v1/student/invites/:inviteId/view
 * @desc    Mark invite as viewed
 * @access  Private (Student)
 */
router.post("/:inviteId/view", validateInviteIdParam, studentInviteController.viewInvite.bind(studentInviteController));

/**
 * @route   POST /api/v1/student/invites/:inviteId/accept
 * @desc    Accept university invitation
 * @access  Private (Student)
 */
router.post("/:inviteId/accept", validateInviteIdParam, studentInviteController.acceptInvite.bind(studentInviteController));

/**
 * @route   POST /api/v1/student/invites/:inviteId/decline
 * @desc    Decline university invitation
 * @access  Private (Student)
 */
router.post("/:inviteId/decline", validateInviteIdParam, validateDeclineBody, studentInviteController.declineInvite.bind(studentInviteController));

/**
 * @route   GET /api/v1/student/invites/:inviteId/history
 * @desc    Get invite activity history
 * @access  Private (Student)
 */
router.get("/:inviteId/history", validateInviteIdParam, studentInviteController.getInviteHistory.bind(studentInviteController));

module.exports = router;
