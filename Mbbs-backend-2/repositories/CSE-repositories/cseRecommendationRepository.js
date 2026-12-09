"use strict";

const CseRecommendationSession = require("../../models/CSE-models/cseRecommendationSession");

class CseRecommendationRepository {
    async createSession(sessionData) {
        return await CseRecommendationSession.create(sessionData);
    }

    async findBySessionId(sessionId) {
        return await CseRecommendationSession.findOne({ session_id: sessionId })
            .populate("country_id", "name country_code flag_icon")
            .populate({
                path: "recommended_universities.university_id",
                populate: { path: "country_id", select: "name country_code flag_icon" }
            })
            .lean();
    }
}

module.exports = new CseRecommendationRepository();
