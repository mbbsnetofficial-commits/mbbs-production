"use strict";

const express = require("express");
const router = express.Router();

const { protect } = require("../../middleware/authMiddleware");
const { requireStudentContext } = require("../../middleware/invite-middleware/inviteOwnership.middleware");
const { validateProfileBody } = require("../../middleware/invite-middleware/inviteValidation.middleware");
const { handleProfilePhotoUpload } = require("../../middleware/invite-middleware/imageUpload.middleware");
const studentProfileController = require("../../controllers/invite-controllers/studentProfile.controller");

// All profile endpoints require valid authentication and student context
router.use(protect, requireStudentContext);

/**
 * @route   GET /api/v1/student/profile
 * @desc    Get authenticated student profile
 * @access  Private (Student)
 */
router.get("/", studentProfileController.getProfile.bind(studentProfileController));

/**
 * @route   POST /api/v1/student/profile
 * @desc    Create student profile
 * @access  Private (Student)
 */
router.post("/", validateProfileBody, studentProfileController.createProfile.bind(studentProfileController));

/**
 * @route   PUT /api/v1/student/profile
 * @desc    Update student profile (partial updates supported)
 * @access  Private (Student)
 */
router.put("/", validateProfileBody, studentProfileController.updateProfile.bind(studentProfileController));

/**
 * @route   GET /api/v1/student/profile/completion
 * @desc    Get student profile completion percentage and breakdown
 * @access  Private (Student)
 */
router.get("/completion", studentProfileController.getCompletion.bind(studentProfileController));

/**
 * @route   POST /api/v1/student/profile/upload
 * @desc    Upload any student image directly to Cloudinary
 * @access  Private (Student)
 */
router.post("/upload", handleProfilePhotoUpload, studentProfileController.uploadPhoto.bind(studentProfileController));
router.post("/photo", handleProfilePhotoUpload, studentProfileController.uploadPhoto.bind(studentProfileController));
router.put("/photo", handleProfilePhotoUpload, studentProfileController.uploadPhoto.bind(studentProfileController));

const { handleDocumentUpload } = require("../../middleware/invite-middleware/imageUpload.middleware");

/**
 * @route   GET /api/v1/student/profile/documents
 * @desc    Get all essential documents with status
 * @access  Private (Student)
 */
router.get("/documents", studentProfileController.getDocuments.bind(studentProfileController));

/**
 * @route   POST /api/v1/student/profile/documents/:documentType
 * @desc    Upload document (passport, tenthCertificate, twelfthMarksheet, neetScorecard)
 * @access  Private (Student)
 */
router.post("/documents/:documentType", handleDocumentUpload, studentProfileController.uploadDocument.bind(studentProfileController));
router.post("/document", handleDocumentUpload, studentProfileController.uploadDocument.bind(studentProfileController));

/**
 * @route   DELETE /api/v1/student/profile/documents/:documentType
 * @desc    Delete document
 * @access  Private (Student)
 */
router.delete("/documents/:documentType", studentProfileController.deleteDocument.bind(studentProfileController));
router.delete("/document", studentProfileController.deleteDocument.bind(studentProfileController));

/**
 * @route   PUT /api/v1/student/profile/visibility
 * @route   PATCH /api/v1/student/profile/visibility
 * @desc    Toggle University Discovery Visibility (Discoverable / Paused)
 * @access  Private (Student)
 */
router.put("/visibility", studentProfileController.updateVisibility.bind(studentProfileController));
router.patch("/visibility", studentProfileController.updateVisibility.bind(studentProfileController));

module.exports = router;
