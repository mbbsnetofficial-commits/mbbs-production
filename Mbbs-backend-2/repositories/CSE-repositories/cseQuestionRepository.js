"use strict";

const mongoose = require("mongoose");
const CseQuestion = require("../../models/CSE-models/cseQuestion");

class CseQuestionRepository {
    async findByCountry(countryId, countryCode = null) {
        if (!countryId) {
            return await CseQuestion.find({
                $or: [
                    { country_id: null },
                    { countryId: null },
                    { is_global: true }
                ]
            }).sort({ order: 1 }).lean();
        }

        const countryConditions = [
            { country_id: countryId },
            { country_id: String(countryId) },
            { countryId: countryId },
            { countryId: String(countryId) }
        ];

        if (mongoose.Types.ObjectId.isValid(countryId)) {
            countryConditions.push({ country_id: new mongoose.Types.ObjectId(countryId) });
            countryConditions.push({ countryId: new mongoose.Types.ObjectId(countryId) });
        }

        if (countryCode) {
            countryConditions.push({ country_code: String(countryCode).toUpperCase() });
            countryConditions.push({ country_code: String(countryCode).toLowerCase() });
            countryConditions.push({ countryCode: String(countryCode).toUpperCase() });
        }

        // Fetch questions specific to target country
        let questions = await CseQuestion.find({
            $or: countryConditions
        }).sort({ order: 1 }).lean();

        // Fallback to global questions if no country-specific questions exist
        if (!questions || questions.length === 0) {
            questions = await CseQuestion.find({
                $or: [
                    { country_id: null },
                    { countryId: null },
                    { is_global: true }
                ]
            }).sort({ order: 1 }).lean();
        }

        return questions;
    }

    async create(questionData) {
        return await CseQuestion.create(questionData);
    }
}

module.exports = new CseQuestionRepository();
