"use strict";

const crypto = require("crypto");
const cseCountryRepository = require("../../repositories/CSE-repositories/cseCountryRepository");
const cseQuestionRepository = require("../../repositories/CSE-repositories/cseQuestionRepository");
const cseUniversityRepository = require("../../repositories/CSE-repositories/cseUniversityRepository");
const cseCourseRepository = require("../../repositories/CSE-repositories/cseCourseRepository");
const cseRecommendationRepository = require("../../repositories/CSE-repositories/cseRecommendationRepository");
const cseSavedUniversityRepository = require("../../repositories/CSE-repositories/cseSavedUniversityRepository");
const { calculateUniversityMatch } = require("../../utilities/CSE-utilities/cseScoringEngine");

class CseFinderService {
    // 1. LOAD COUNTRIES (With Search Query Support)
    async getCountries(queryText = null) {
        return await cseCountryRepository.findAllActive(queryText);
    }

    // 2. LOAD COUNTRY-SPECIFIC QUESTIONS (Fallback to all active questions if empty)
    async getQuestionsByCountry(countryId) {
        let country = null;
        if (countryId && String(countryId).trim() !== "" && String(countryId) !== "undefined" && String(countryId) !== "null") {
            country = await cseCountryRepository.findById(countryId);
        }

        const countryCode = country ? (country.country_code || country.code) : null;
        let questions = await cseQuestionRepository.findByCountry(countryId, countryCode);

        // Fallback: If no country-specific questions exist, load all active default questions
        if (!questions || questions.length === 0) {
            questions = await cseQuestionRepository.findByCountry(null, null);
        }

        return {
            country: country || { _id: countryId || "default", name: "International Medical Education" },
            questions: questions || []
        };
    }

    // 3. SUBMIT ANSWERS -> RECOMMENDATION SESSION & RANKING
    async generateRecommendations(data, studentId = null) {
        const countryTarget = data.country_id || data.countryId || data.country || data.country_name || data.countryCode;
        const answers = data.answers || data;

        let country = null;
        if (countryTarget) {
            country = await cseCountryRepository.findById(countryTarget);
        }

        const countryCode = country ? (country.country_code || country.code) : (typeof countryTarget === "string" ? countryTarget : null);

        // Fetch Universities of Selected Country
        let universities = await cseUniversityRepository.findByCountry(countryTarget, countryCode);

        // Fallback: If no universities found for target country, fetch all active universities
        if (!universities || universities.length === 0) {
            universities = await cseUniversityRepository.findAllActive();
        }

        if (!country) {
            country = {
                _id: countryTarget || "default",
                name: (typeof countryTarget === "string" ? countryTarget : "Selected Medical Country"),
                country_code: countryCode || "DEST"
            };
        }

        // Evaluate Student Answers against University Requirements & Rank
        const rankedEvaluations = calculateUniversityMatch(answers, universities);

        // Format recommended universities payload
        const recommendedUniversitiesPayload = rankedEvaluations.map(item => ({
            university_id: item.university._id,
            rank: item.rank,
            match_score: item.match_score,
            is_eligible: item.is_eligible,
            eligibility_status: item.eligibility_status,
            match_reasons: item.match_reasons,
            total_package_usd: item.total_package_usd
        }));

        // Generate unique Session ID
        const sessionId = `REC-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

        // Save Recommendation Session
        try {
            await cseRecommendationRepository.createSession({
                session_id: sessionId,
                student_id: studentId,
                student_info: data.student_info || {},
                country_id: country._id,
                answers,
                recommended_universities: recommendedUniversitiesPayload,
                total_matches_count: rankedEvaluations.length
            });
        } catch (_) {}

        return {
            session_id: sessionId,
            country: country.name || "Selected Country",
            total_universities_evaluated: universities.length,
            universities_that_fit: rankedEvaluations.map(item => ({
                rank: item.rank,
                match_score: item.match_score,
                is_eligible: item.is_eligible,
                eligibility_status: item.eligibility_status,
                match_reasons: item.match_reasons,
                total_package_usd: item.total_package_usd,
                university: {
                    id: item.university._id,
                    name: item.university.name,
                    city: item.university.city,
                    country: item.university.country_name || country.name,
                    image_url: item.university.cover_image || item.university.logo || "",
                    tuition_fee_per_year_usd: item.university.tuition_fee_per_year_usd || 0,
                    hostel_fee_per_year_usd: item.university.hostel_fee_per_year_usd || 0,
                    world_ranking: item.university.world_ranking || null,
                    country_ranking: item.university.country_ranking || null,
                    slug: item.university.slug || ""
                }
            }))
        };
    }

    // 4. RETRIEVE SAVED SESSION
    async getSessionById(sessionId) {
        const session = await cseRecommendationRepository.findBySessionId(sessionId);
        if (!session) {
            const error = new Error("Recommendation session not found or expired.");
            error.statusCode = 404;
            throw error;
        }
        return session;
    }

    // 5. VIEW UNIVERSITY DETAILS & COURSES
    async getUniversityDetails(identifier) {
        const university = await cseUniversityRepository.findByIdentifier(identifier);
        if (!university) {
            const error = new Error("University profile not found.");
            error.statusCode = 404;
            throw error;
        }

        const courses = await cseCourseRepository.findByUniversity(university._id);

        return {
            university,
            courses
        };
    }

    // 6. SAVE / LIKE A UNIVERSITY
    async saveUniversity(studentId, universityId, sessionId = null, notes = "") {
        if (!universityId) {
            const error = new Error("university_id is required.");
            error.statusCode = 400;
            throw error;
        }

        // Fetch university details for rich snapshot
        let univInfo = {};
        try {
            const university = await cseUniversityRepository.findByIdentifier(universityId);
            if (university) {
                univInfo = {
                    name: university.name || "",
                    country_name: university.country_name || "",
                    city: university.city || "",
                    image_url: university.cover_image || university.logo || "",
                    tuition_fee_per_year_usd: university.tuition_fee_per_year_usd || 0,
                    hostel_fee_per_year_usd: university.hostel_fee_per_year_usd || 0,
                    world_ranking: university.world_ranking || null,
                    slug: university.slug || ""
                };
            }
        } catch (_) {}

        const savedItem = await cseSavedUniversityRepository.save(
            studentId,
            universityId,
            sessionId,
            univInfo,
            notes
        );

        return savedItem;
    }

    // 7. REMOVE / UNLIKE A SAVED UNIVERSITY
    async removeSavedUniversity(studentId, universityId) {
        if (!universityId) {
            const error = new Error("university_id is required.");
            error.statusCode = 400;
            throw error;
        }

        const removed = await cseSavedUniversityRepository.remove(studentId, universityId);
        return {
            success: true,
            removed,
            university_id: universityId
        };
    }

    // 8. GET ALL SAVED / LIKED UNIVERSITIES FOR A STUDENT
    async getSavedUniversities(studentId) {
        const list = await cseSavedUniversityRepository.findByStudent(studentId);
        return {
            count: list.length,
            saved_universities: list
        };
    }
}

module.exports = new CseFinderService();
