"use strict";

const cseFinderService = require("../../services/CSE-services/cseFinderService");
const expertLeadService = require("../../services/CSE-services/expertLeadService");

class CseFinderController {
    // Helper to resolve student/guest identifier
    getStudentIdentifier(req) {
        if (req.user && (req.user.id || req.user.student_id || req.user._id)) {
            return String(req.user.id || req.user.student_id || req.user._id);
        }
        const fromBody = req.body && (req.body.student_id || req.body.studentId || req.body.session_id || req.body.sessionId);
        const fromQuery = req.query && (req.query.student_id || req.query.studentId || req.query.session_id || req.query.sessionId);
        const fromHeaders = req.headers["x-student-id"] || req.headers["x-session-id"];

        return String(fromBody || fromQuery || fromHeaders || "guest_student_session");
    }

    // 1. GET /api/v1/cse/countries -> LOAD COUNTRIES (With Search Query Support)
    async getCountries(req, res, next) {
        try {
            const searchQuery = req.query.search || req.query.name || req.query.q || null;
            const countries = await cseFinderService.getCountries(searchQuery);
            res.status(200).json({
                status: "success",
                count: countries.length,
                data: countries
            });
        } catch (error) {
            next(error);
        }
    }

    // 2. GET or POST /api/v1/cse/countries/:countryId/questions -> LOAD COUNTRY-SPECIFIC QUESTIONS
    async getCountryQuestions(req, res, next) {
        try {
            const countryId = req.params.countryId ||
                (req.body && (req.body.country_id || req.body.countryId || req.body.country)) ||
                (req.query && (req.query.country_id || req.query.countryId || req.query.country || req.query.search));

            const result = await cseFinderService.getQuestionsByCountry(countryId);
            res.status(200).json({
                status: "success",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // 3. POST /api/v1/cse/recommendations -> SUBMIT ANSWERS & CREATE RECOMMENDATION SESSION
    async submitAnswersAndRecommend(req, res, next) {
        try {
            const body = req.body || {};
            const countryTarget = body.country_id || body.countryId || body.country || body.country_name || body.countryCode;

            // Sanitize answers input
            const answersInput = body.answers || body;
            const sanitizedAnswers = {
                pcb_percentage: Number(answersInput.pcb_percentage || answersInput.pcb || 50),
                neet_score: Number(answersInput.neet_score || answersInput.neet || 200),
                budget_usd: Number(answersInput.budget_usd || answersInput.budget || answersInput.budget_inr || 25000),
                preferred_language: answersInput.preferred_language || "English",
                preferred_intake: answersInput.preferred_intake || "September"
            };

            const payload = {
                country_id: countryTarget || "default",
                answers: sanitizedAnswers,
                student_info: body.student_info || {}
            };

            const studentId = req.user ? req.user._id : null;
            const result = await cseFinderService.generateRecommendations(payload, studentId);

            res.status(201).json({
                status: "success",
                message: "Recommendation session created successfully",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // 4. GET /api/v1/cse/recommendations/:sessionId -> RETRIEVE SESSION
    async getRecommendationSession(req, res, next) {
        try {
            const { sessionId } = req.params;
            const session = await cseFinderService.getSessionById(sessionId);
            res.status(200).json({
                status: "success",
                data: session
            });
        } catch (error) {
            next(error);
        }
    }

    // 5. GET /api/v1/cse/universities/:identifier -> VIEW COMPLETE UNIVERSITY DETAILS
    async getUniversityDetails(req, res, next) {
        try {
            const { identifier } = req.params;
            const result = await cseFinderService.getUniversityDetails(identifier);
            res.status(200).json({
                status: "success",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // 6. POST /api/v1/cse/saved-universities -> SAVE / LIKE A UNIVERSITY
    async saveUniversity(req, res, next) {
        try {
            const studentId = this.getStudentIdentifier(req);
            const body = req.body || {};
            const universityId = body.university_id || body.universityId || body.id;
            const sessionId = body.session_id || body.sessionId || null;
            const notes = body.notes || "";

            const savedItem = await cseFinderService.saveUniversity(studentId, universityId, sessionId, notes);

            res.status(201).json({
                status: "success",
                message: "University saved to your liked shortlist successfully",
                data: savedItem
            });
        } catch (error) {
            next(error);
        }
    }

    // 7. DELETE /api/v1/cse/saved-universities/:universityId -> REMOVE / UNLIKE A SAVED UNIVERSITY
    async removeSavedUniversity(req, res, next) {
        try {
            const studentId = this.getStudentIdentifier(req);
            const universityId = req.params.universityId || req.body?.university_id || req.query?.university_id;

            const result = await cseFinderService.removeSavedUniversity(studentId, universityId);

            res.status(200).json({
                status: "success",
                message: "University removed from your saved list",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // 8. GET /api/v1/cse/saved-universities -> GET ALL SAVED / LIKED UNIVERSITIES
    async getSavedUniversities(req, res, next) {
        try {
            const studentId = this.getStudentIdentifier(req);
            const result = await cseFinderService.getSavedUniversities(studentId);

            res.status(200).json({
                status: "success",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // 9. POST /api/v1/cse/seed -> SEED DATABASE
    async seedDatabase(req, res, next) {
        try {
            const result = await cseFinderService.seedInitialData();
            res.status(201).json(result);
        } catch (error) {
            next(error);
        }
    }

    // 10. POST /api/v1/cse/expert-leads -> SUBMIT CALLBACK PHONE NUMBER
    async submitExpertLead(req, res, next) {
        try {
            const { phone, country_code, countryCode, source, notes } = req.body || {};
            const ip_address = req.ip || req.headers["x-forwarded-for"] || "";
            const user_agent = req.headers["user-agent"] || "";

            const lead = await expertLeadService.createLead({
                phone,
                country_code: country_code || countryCode || "+91",
                source: source || "landing-expert-callback-banner",
                ip_address,
                user_agent,
                notes
            });

            res.status(201).json({
                status: "success",
                message: "Expert callback request submitted successfully. Our country specialist will reach out shortly.",
                data: {
                    id: lead._id,
                    phone: lead.phone,
                    country_code: lead.country_code,
                    full_phone: lead.full_phone,
                    status: lead.status,
                    created_at: lead.created_at
                }
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CseFinderController();

