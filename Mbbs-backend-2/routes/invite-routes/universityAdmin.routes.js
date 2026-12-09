"use strict";

const express = require("express");
const router = express.Router();
const universityAuthController = require("../../controllers/invite-controllers/universityAuth.controller");
const { requireAdminAuth } = require("../../middleware/invite-middleware/universityAuth.middleware");

// Admin authentication / key check middleware
router.use(requireAdminAuth);

/**
 * @swagger
 * /api/v1/admin/universities:
 *   post:
 *     summary: Admin - Provision New University Account
 *     description: Creates an onboarded university organization with salted scrypt credentials and portal access.
 *     tags: [University Admin Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [organizationId, name, email, password]
 *             properties:
 *               organizationId:
 *                 type: string
 *                 example: "ORG_TSMU_001"
 *               name:
 *                 type: string
 *                 example: "Tbilisi State Medical University"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admissions@tsmu.edu"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "InitialPassword123!"
 *               code:
 *                 type: string
 *                 example: "TSMU"
 *               country:
 *                 type: string
 *                 example: "Georgia"
 *               city:
 *                 type: string
 *                 example: "Tbilisi"
 *               role:
 *                 type: string
 *                 enum: [UNIVERSITY_ADMIN, UNIVERSITY_USER]
 *                 default: UNIVERSITY_ADMIN
 *     responses:
 *       201:
 *         description: University organization provisioned successfully
 *       400:
 *         description: Validation error
 *       409:
 *         description: Organization ID or email already exists
 */
router.post("/", universityAuthController.adminProvisionUniversity.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/admin/universities/{universityId}/password:
 *   patch:
 *     summary: Admin - Change / Reset University Password
 *     description: Sets a new password hash for a university and invalidates all active sessions.
 *     tags: [University Admin Management]
 *     parameters:
 *       - in: path
 *         name: universityId
 *         required: true
 *         schema:
 *           type: string
 *         example: "ORG_TSMU_001"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [password]
 *             properties:
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "NewAdminGeneratedPassword2026!"
 *     responses:
 *       200:
 *         description: Password updated and sessions invalidated
 *       404:
 *         description: University not found
 */
router.patch("/:universityId/password", universityAuthController.adminChangePassword.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/admin/universities/{universityId}/status:
 *   patch:
 *     summary: Admin - Update University Account Status & Portal Access
 *     description: Toggles university status (ACTIVE / SUSPENDED) and portal access permission.
 *     tags: [University Admin Management]
 *     parameters:
 *       - in: path
 *         name: universityId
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
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, SUSPENDED, PENDING]
 *               isPortalAccessEnabled:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Status updated successfully
 *       404:
 *         description: University not found
 */
router.patch("/:universityId/status", universityAuthController.adminUpdateStatus.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/admin/universities/requests:
 *   get:
 *     summary: Admin - List University Access Requests
 *     description: Retrieves paginated access requests submitted by universities, with optional status/country/search filtering.
 *     tags: [University Admin Management]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, APPROVED, REJECTED]
 *         description: Filter by status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by university name, email, contact person, or city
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
 *     responses:
 *       200:
 *         description: List of access requests retrieved successfully
 */
router.get("/requests", universityAuthController.adminListAccessRequests.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/admin/universities/requests/{requestId}:
 *   get:
 *     summary: Admin - View Single Access Request Details
 *     description: Retrieves complete details of an access request submitted by a university.
 *     tags: [University Admin Management]
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Access request details retrieved
 *       404:
 *         description: Access request not found
 */
router.get("/requests/:requestId", universityAuthController.adminGetAccessRequestById.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/admin/universities/requests/{requestId}/approve:
 *   post:
 *     summary: Admin - Approve Access Request & Issue Portal Credentials
 *     description: Approves a pending university access request, auto-provisions the OrganizationProfile, generates a secure password/credentials, and returns them for admin dispatch.
 *     tags: [University Admin Management]
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               organizationId:
 *                 type: string
 *                 example: "ORG_TSMU_001"
 *               initialPassword:
 *                 type: string
 *                 example: "SecureTempPassword123!"
 *               code:
 *                 type: string
 *                 example: "TSMU"
 *     responses:
 *       200:
 *         description: Access request approved and credentials provisioned
 *       400:
 *         description: Request is not in PENDING status
 *       404:
 *         description: Access request not found
 *       409:
 *         description: Organization ID or email conflict
 */
router.post("/requests/:requestId/approve", universityAuthController.adminApproveAccessRequest.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/admin/universities/requests/{requestId}/reject:
 *   post:
 *     summary: Admin - Reject University Access Request
 *     description: Rejects a pending access request with an optional documented reason.
 *     tags: [University Admin Management]
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 example: "Official accreditation documentation could not be verified."
 *     responses:
 *       200:
 *         description: Access request rejected
 *       400:
 *         description: Request is not in PENDING status
 *       404:
 *         description: Access request not found
 */
router.post("/requests/:requestId/reject", universityAuthController.adminRejectAccessRequest.bind(universityAuthController));

module.exports = router;
