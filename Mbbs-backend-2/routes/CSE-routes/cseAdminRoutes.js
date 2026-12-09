"use strict";

const express = require("express");
const router = express.Router();
const cseAdminController = require("../../controllers/CSE-controllers/cseAdminController");

/**
 * @swagger
 * tags:
 *   name: CSE Admin Portal Management
 *   description: Administrative CRUD & Bulk Upload (JSON / CSV) APIs for Countries, Universities, Courses, and Questions
 */

router.get("/countries", (req, res, next) => cseAdminController.getCountries(req, res, next));
router.get("/universities", (req, res, next) => cseAdminController.getUniversities(req, res, next));
router.get("/courses", (req, res, next) => cseAdminController.getCourses(req, res, next));
router.get("/questions", (req, res, next) => cseAdminController.getQuestions(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/countries:
 *   post:
 *     summary: Admin - Create Single Country Document
 *     tags: [CSE Admin Portal Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [country_code, name]
 *             properties:
 *               country_code: { type: string, example: "DE" }
 *               name: { type: string, example: "Germany" }
 *               currency: { type: string, example: "EUR" }
 *               avg_cost_range: { type: string, example: "€0 - €1,500 / year" }
 *               description: { type: string }
 *     responses:
 *       201: { description: Country created successfully }
 */
router.post("/countries", (req, res, next) => cseAdminController.createCountry(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/countries/bulk:
 *   post:
 *     summary: Admin - Bulk Import / Upsert Countries (JSON Array or CSV Text)
 *     tags: [CSE Admin Portal Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items:
 *                 type: array
 *                 items: { type: object }
 *               csv_data:
 *                 type: string
 *                 example: "country_code,name,currency\n\"IT\",\"Italy\",\"EUR\"\n\"ES\",\"Spain\",\"EUR\""
 *     responses:
 *       200: { description: Bulk countries processed successfully }
 */
router.post("/countries/bulk", (req, res, next) => cseAdminController.bulkImportCountries(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/countries/{id}:
 *   patch:
 *     summary: Admin - Modify / Partial Update Country Details by ID or Code (PATCH Method)
 *     tags: [CSE Admin Portal Management]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         example: "DE"
 *     responses:
 *       200: { description: Country updated successfully }
 *   delete:
 *     summary: Admin - Delete Country by ID or Code
 *     tags: [CSE Admin Portal Management]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Country deleted successfully }
 */
router.patch("/countries/:id", (req, res, next) => cseAdminController.updateCountry(req, res, next));
router.put("/countries/:id", (req, res, next) => cseAdminController.updateCountry(req, res, next));
router.delete("/countries/:id", (req, res, next) => cseAdminController.deleteCountry(req, res, next));


// ==========================================
// 2. UNIVERSITIES ADMIN ROUTES
// ==========================================

/**
 * @swagger
 * /api/v1/cse/admin/universities:
 *   post:
 *     summary: Admin - Create Single University Document
 *     tags: [CSE Admin Portal Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, country_id]
 *             properties:
 *               name: { type: string, example: "Heidelberg University" }
 *               country_id: { type: string, example: "5fc2f9ac4d65247f2c209584" }
 *               city: { type: string, example: "Heidelberg" }
 *               world_rank: { type: number, example: 54 }
 *               annual_tuition_fee_usd: { type: number, example: 1500 }
 *     responses:
 *       201: { description: University created successfully }
 */
router.post("/universities", (req, res, next) => cseAdminController.createUniversity(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/universities/bulk:
 *   post:
 *     summary: Admin - Bulk Import / Upsert Universities (JSON Array or CSV Text)
 *     tags: [CSE Admin Portal Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items:
 *                 type: array
 *                 items: { type: object }
 *               csv_data:
 *                 type: string
 *                 example: "name,country_id,city,world_rank,annual_tuition_fee_usd\n\"LMU Munich\",\"5fc2f9ac4d65247f2c209584\",\"Munich\",45,1200"
 *     responses:
 *       200: { description: Bulk universities processed successfully }
 */
router.post("/universities/bulk", (req, res, next) => cseAdminController.bulkImportUniversities(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/universities/{id}:
 *   patch:
 *     summary: Admin - Modify / Partial Update University Details by ID or Slug (PATCH Method)
 *     tags: [CSE Admin Portal Management]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: University updated successfully }
 *   delete:
 *     summary: Admin - Delete University by ID or Slug
 *     tags: [CSE Admin Portal Management]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: University deleted successfully }
 */
router.patch("/universities/:id", (req, res, next) => cseAdminController.updateUniversity(req, res, next));
router.put("/universities/:id", (req, res, next) => cseAdminController.updateUniversity(req, res, next));
router.delete("/universities/:id", (req, res, next) => cseAdminController.deleteUniversity(req, res, next));


// ==========================================
// 3. COURSES ADMIN ROUTES
// ==========================================

/**
 * @swagger
 * /api/v1/cse/admin/courses:
 *   post:
 *     summary: Admin - Create Single MBBS Course Document
 *     tags: [CSE Admin Portal Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [university_id, course_name]
 *             properties:
 *               university_id: { type: string, example: "09bdf4dd9e6d2872e83618a9" }
 *               course_name: { type: string, example: "MBBS / MD General Medicine" }
 *               duration_years: { type: number, example: 6 }
 *               tuition_fee_per_year_usd: { type: number, example: 4500 }
 *     responses:
 *       201: { description: Course created successfully }
 */
router.post("/courses", (req, res, next) => cseAdminController.createCourse(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/courses/bulk:
 *   post:
 *     summary: Admin - Bulk Import / Upsert Courses (JSON Array or CSV Text)
 *     tags: [CSE Admin Portal Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items: { type: array, items: { type: object } }
 *               csv_data: { type: string }
 *     responses:
 *       200: { description: Bulk courses processed successfully }
 */
router.post("/courses/bulk", (req, res, next) => cseAdminController.bulkImportCourses(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/courses/{id}:
 *   patch:
 *     summary: Admin - Modify / Partial Update Course Details by ID (PATCH Method)
 *     tags: [CSE Admin Portal Management]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Course updated successfully }
 *   delete:
 *     summary: Admin - Delete Course by ID
 *     tags: [CSE Admin Portal Management]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Course deleted successfully }
 */
router.patch("/courses/:id", (req, res, next) => cseAdminController.updateCourse(req, res, next));
router.put("/courses/:id", (req, res, next) => cseAdminController.updateCourse(req, res, next));
router.delete("/courses/:id", (req, res, next) => cseAdminController.deleteCourse(req, res, next));


// ==========================================
// 4. COUNTRY QUESTIONS ADMIN ROUTES
// ==========================================

/**
 * @swagger
 * /api/v1/cse/admin/questions:
 *   post:
 *     summary: Admin - Create Single Country Question Document
 *     tags: [CSE Admin Portal Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [question_key, question_text]
 *             properties:
 *               country_id: { type: string, nullable: true, example: "29a10213243546576879b9c0" }
 *               question_key: { type: string, example: "german_language_level" }
 *               question_text: { type: string, example: "What is your current German language proficiency?" }
 *               type: { type: string, example: "select" }
 *     responses:
 *       201: { description: Question created successfully }
 */
router.post("/questions", (req, res, next) => cseAdminController.createQuestion(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/questions/bulk:
 *   post:
 *     summary: Admin - Bulk Import / Upsert Questions (JSON Array or CSV Text)
 *     tags: [CSE Admin Portal Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items: { type: array, items: { type: object } }
 *               csv_data: { type: string }
 *     responses:
 *       200: { description: Bulk questions processed successfully }
 */
router.post("/questions/bulk", (req, res, next) => cseAdminController.bulkImportQuestions(req, res, next));

/**
 * @swagger
 * /api/v1/cse/admin/questions/{id}:
 *   patch:
 *     summary: Admin - Modify / Partial Update Question Details by ID (PATCH Method)
 *     tags: [CSE Admin Portal Management]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Question updated successfully }
 *   delete:
 *     summary: Admin - Delete Question by ID
 *     tags: [CSE Admin Portal Management]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Question deleted successfully }
 */
router.patch("/questions/:id", (req, res, next) => cseAdminController.updateQuestion(req, res, next));
router.put("/questions/:id", (req, res, next) => cseAdminController.updateQuestion(req, res, next));
router.delete("/questions/:id", (req, res, next) => cseAdminController.deleteQuestion(req, res, next));

/**
 * Expert Callback Leads Management (Admin)
 */
router.get("/expert-leads", (req, res, next) => cseAdminController.getExpertLeads(req, res, next));
router.post("/expert-leads", (req, res, next) => cseAdminController.createExpertLead(req, res, next));
router.get("/expert-leads/:id", (req, res, next) => cseAdminController.getExpertLeadById(req, res, next));
router.patch("/expert-leads/:id", (req, res, next) => cseAdminController.updateExpertLead(req, res, next));
router.put("/expert-leads/:id", (req, res, next) => cseAdminController.updateExpertLead(req, res, next));
router.delete("/expert-leads/:id", (req, res, next) => cseAdminController.deleteExpertLead(req, res, next));

module.exports = router;

