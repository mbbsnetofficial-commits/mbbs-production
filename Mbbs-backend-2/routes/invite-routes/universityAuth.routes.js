"use strict";

const express = require("express");
const router = express.Router();
const universityAuthController = require("../../controllers/invite-controllers/universityAuth.controller");
const { requireAdminAuth, authenticateUniversity } = require("../../middleware/invite-middleware/universityAuth.middleware");
const { protect } = require("../../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   - name: University Authentication & Access
 *     description: Authentication, Login, and Password Recovery Endpoints for University Organizations
 *   - name: University Admin Management
 *     description: MBBS.net Administrative APIs for University Onboarding, Password Resets & Access Control
 */

// ==========================================
// 1. UNIVERSITY AUTHENTICATION ROUTES
// ==========================================

/**
 * @swagger
 * /api/v1/university/auth/login:
 *   post:
 *     summary: University Portal Login
 *     description: Authenticates a provisioned university organization using email and password, returning an access JWT.
 *     tags: [University Authentication & Access]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admissions@tsmu.edu"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "Tbilisi@Medical2026!"
 *     responses:
 *       200:
 *         description: University login successful
 *       400:
 *         description: Missing email or password
 *       401:
 *         description: Invalid credentials
 *       403:
 *         description: Account suspended or portal access disabled
 */
router.post("/login", universityAuthController.login.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/university/auth/request-access:
 *   post:
 *     summary: University Request Portal Access
 *     description: Public endpoint allowing university representatives to submit an onboarding access request. The application is queued for administrator verification.
 *     tags: [University Authentication & Access]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [universityName, officialEmail, contactPersonName, contactPhone, country, city]
 *             properties:
 *               universityName:
 *                 type: string
 *                 example: "Tbilisi State Medical University"
 *               officialEmail:
 *                 type: string
 *                 format: email
 *                 example: "admissions@tsmu.edu"
 *               contactPersonName:
 *                 type: string
 *                 example: "Dr. George K."
 *               contactPhone:
 *                 type: string
 *                 example: "+995 32 254 2445"
 *               country:
 *                 type: string
 *                 example: "Georgia"
 *               city:
 *                 type: string
 *                 example: "Tbilisi"
 *               code:
 *                 type: string
 *                 example: "TSMU"
 *               website:
 *                 type: string
 *                 example: "https://tsmu.edu"
 *               notes:
 *                 type: string
 *                 example: "Requesting access for the International Student Admission Division."
 *     responses:
 *       201:
 *         description: Access request submitted successfully and pending admin verification
 *       400:
 *         description: Missing required fields or invalid email
 *       409:
 *         description: University already exists or request already pending
 */
router.post("/request-access", universityAuthController.requestAccess.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/university/auth/forgot-password:
 *   post:
 *     summary: Request Password Reset Token
 *     description: Generates a single-use secure reset token with 1-hour expiration.
 *     tags: [University Authentication & Access]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admissions@tsmu.edu"
 *     responses:
 *       200:
 *         description: Password reset request processed
 */
router.post("/forgot-password", universityAuthController.forgotPassword.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/university/auth/reset-password:
 *   post:
 *     summary: Reset University Password using Token
 *     description: Verifies reset token, updates password hash, and invalidates all previous sessions.
 *     tags: [University Authentication & Access]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, newPassword]
 *             properties:
 *               token:
 *                 type: string
 *                 example: "a8f3b2c1e4d567890123456789abcdef"
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: "NewSecurePassword2026!"
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid or expired reset token, or weak password
 */
router.post("/reset-password", universityAuthController.resetPassword.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/university/auth/logout:
 *   post:
 *     summary: University Logout - Revoke Active Session
 *     description: Immediately revokes the current university session, invalidating the access token before its expiry.
 *     tags: [University Authentication & Access]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful, session revoked
 *       401:
 *         description: Invalid token or session already revoked
 */
router.post("/logout", protect, universityAuthController.logout.bind(universityAuthController));

/**
 * @swagger
 * /api/v1/university/auth/change-password:
 *   post:
 *     summary: Change University Password
 *     description: Authenticated university changes own password with current and new password validation.
 *     tags: [University Authentication & Access]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Incorrect current password or invalid new password
 */
router.post("/change-password", protect, authenticateUniversity, universityAuthController.changePassword.bind(universityAuthController));

module.exports = router;
