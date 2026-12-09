"use strict";

const mongoose = require("mongoose");
const CseUniversity = require("../../models/CSE-models/cseUniversity");

class CseUniversityRepository {
    async findByCountry(countryId, countryCode = null) {
        if (!countryId) {
            return await CseUniversity.find({
                $or: [{ is_active: true }, { is_active: { $exists: false } }]
            }).lean();
        }

        const countryConditions = [
            { country_id: countryId },
            { country_id: String(countryId) },
            { countryId: countryId },
            { countryId: String(countryId) },
            { country: countryId }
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

        let universities = await CseUniversity.find({
            $and: [
                { $or: countryConditions },
                { $or: [{ is_active: true }, { is_active: { $exists: false } }] }
            ]
        }).lean();

        // Fallback to active universities if no country-specific matching universities exist
        if (!universities || universities.length === 0) {
            universities = await CseUniversity.find({
                $or: [{ is_active: true }, { is_active: { $exists: false } }]
            }).lean();
        }

        return universities;
    }

    async findByIdOrSlug(identifier) {
        if (!identifier) return null;

        const orConditions = [
            { slug: String(identifier).toLowerCase() },
            { _id: identifier },
            { _id: String(identifier) }
        ];

        if (mongoose.Types.ObjectId.isValid(identifier)) {
            orConditions.push({ _id: new mongoose.Types.ObjectId(identifier) });
        }

        return await CseUniversity.findOne({
            $or: orConditions
        }).populate("country_id", "name country_code flag_icon currency").lean();
    }

    async create(universityData) {
        return await CseUniversity.create(universityData);
    }
}

module.exports = new CseUniversityRepository();
