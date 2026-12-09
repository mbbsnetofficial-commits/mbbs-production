"use strict";

const IsatPreviousYear = require("../../models/isat-models/IsatPreviousYear");

class IsatPreviousYearRepository {
    /**
     * Find all previous year practice test papers (summary without embedding all 100 questions in list)
     */
    async findAllPapers({ isActive = true } = {}) {
        const query = {};
        if (isActive !== null && isActive !== undefined) {
            query.is_active = isActive;
        }

        return await IsatPreviousYear.find(query, {
            name: 1,
            question_count: 1,
            exam_type: 1,
            is_active: 1,
            uploaded_at: 1,
            source_filename: 1
        })
            .sort({ name: 1 })
            .lean();
    }

    /**
     * Find single paper by string identifier (_id, name, year, or slug)
     */
    async findPaperById(paperId) {
        if (!paperId) return null;

        const rawStr = String(paperId._id || paperId.paperId || paperId.id || paperId).trim();
        if (!rawStr) return null;

        const mongoose = require("mongoose");

        if (mongoose.Types.ObjectId.isValid(rawStr)) {
            const paper = await IsatPreviousYear.findOne({
                $or: [
                    { _id: rawStr },
                    { _id: new mongoose.Types.ObjectId(rawStr) }
                ]
            }).lean();
            if (paper) return paper;
        }

        let paper = await IsatPreviousYear.findOne({ name: rawStr }).lean();
        if (paper) return paper;

        const normalizedName = rawStr.replace(/[\s-]+/g, "_").toUpperCase();
        paper = await IsatPreviousYear.findOne({ name: new RegExp(`^${normalizedName}$`, "i") }).lean();
        if (paper) return paper;

        const yearMatch = rawStr.match(/\b(20\d{2})\b/);
        if (yearMatch) {
            paper = await IsatPreviousYear.findOne({ name: new RegExp(yearMatch[1], "i") }).lean();
            if (paper) return paper;
        }

        return await IsatPreviousYear.findOne({ name: new RegExp(rawStr.replace(/[^a-zA-Z0-9]/g, ".*"), "i") }).lean();
    }
}

module.exports = new IsatPreviousYearRepository();
