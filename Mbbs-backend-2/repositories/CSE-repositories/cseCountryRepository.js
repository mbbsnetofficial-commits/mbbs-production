"use strict";

const mongoose = require("mongoose");
const CseCountry = require("../../models/CSE-models/cseCountry");

class CseCountryRepository {
    async findAllActive(queryText = null) {
        const filter = {
            $or: [
                { is_active: true },
                { is_active: { $exists: false } }
            ]
        };

        if (queryText && String(queryText).trim() !== "") {
            const regex = new RegExp(String(queryText).trim(), "i");
            return await CseCountry.find({
                $and: [
                    filter,
                    {
                        $or: [
                            { name: regex },
                            { slug: regex },
                            { country_code: regex },
                            { code: regex }
                        ]
                    }
                ]
            }).sort({ name: 1 }).lean();
        }

        return await CseCountry.find(filter).sort({ name: 1 }).lean();
    }

    async findById(id) {
        if (!id) return null;

        const strId = String(id).trim();

        const orConditions = [
            { _id: id },
            { _id: strId },
            { id: id },
            { id: strId },
            { country_code: strId.toUpperCase() },
            { code: strId.toUpperCase() },
            { slug: strId.toLowerCase() },
            { name: { $regex: new RegExp("^" + strId + "$", "i") } },
            { name: { $regex: new RegExp(strId, "i") } }
        ];

        if (mongoose.Types.ObjectId.isValid(strId)) {
            orConditions.push({ _id: new mongoose.Types.ObjectId(strId) });
        }

        return await CseCountry.findOne({
            $or: orConditions
        }).lean();
    }

    async findByCode(code) {
        if (!code) return null;
        return await CseCountry.findOne({
            $or: [
                { country_code: String(code).toUpperCase() },
                { code: String(code).toUpperCase() }
            ]
        }).lean();
    }

    async create(countryData) {
        return await CseCountry.create(countryData);
    }
}

module.exports = new CseCountryRepository();
