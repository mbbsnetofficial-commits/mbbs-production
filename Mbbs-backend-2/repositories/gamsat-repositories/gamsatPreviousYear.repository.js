"use strict";

const GamsatPreviousYear = require("../../models/gamsat-models/GamsatPreviousYear");

class GamsatPreviousYearRepository {
    /**
     * Find all previous year practice test papers
     */
    async findAllPapers({ isActive = true } = {}) {
        const query = {};
        if (isActive !== null && isActive !== undefined) {
            query.is_active = isActive;
        }

        return await GamsatPreviousYear.find(query, {
            id: 1,
            name: 1,
            question_count: 1,
            exam_type: 1,
            is_active: 1,
            uploaded_at: 1,
            source_filename: 1
        })
            .sort({ id: 1, name: 1 })
            .lean();
    }

    /**
     * Find single paper by string identifier (_id, numeric id, name, slug, year, or index)
     */
    async findPaperById(paperId) {
        if (!paperId) return null;

        const rawStr = String(paperId._id || paperId.paperId || paperId.id || paperId).trim();
        if (!rawStr) return null;

        const mongoose = require("mongoose");

        // 1. Direct exact name match
        let paper = await GamsatPreviousYear.findOne({ name: rawStr }).lean();
        if (paper) return paper;

        // 2. Normalized name (spaces or hyphens to underscores, case-insensitive)
        const normalizedName = rawStr.replace(/[\s-]+/g, "_").toUpperCase();
        paper = await GamsatPreviousYear.findOne({ name: new RegExp(`^${normalizedName}$`, "i") }).lean();
        if (paper) return paper;

        // 3. Match by 4-digit year (e.g. "2019", "gamsat-2019", "2019 style", "year 2019")
        const yearMatch = rawStr.match(/\b(20\d{2})\b/);
        if (yearMatch) {
            const year = yearMatch[1];
            paper = await GamsatPreviousYear.findOne({ name: new RegExp(year, "i") }).lean();
            if (paper) return paper;
        }

        // 4. Match by MongoDB _id (string or ObjectId)
        if (mongoose.Types.ObjectId.isValid(rawStr)) {
            paper = await GamsatPreviousYear.findOne({
                $or: [
                    { _id: rawStr },
                    { _id: new mongoose.Types.ObjectId(rawStr) }
                ]
            }).lean();
            if (paper) return paper;
        }

        // 5. Match by numeric ID
        const num = Number(rawStr);
        if (!isNaN(num)) {
            // Direct id match (e.g. 11 for 2019, 12 for 2020)
            paper = await GamsatPreviousYear.findOne({ id: num }).lean();
            if (paper) return paper;

            // Ordinal index match (e.g. 1 -> 2019, 2 -> 2020... 7 -> 2025)
            if (num >= 1 && num <= 10) {
                paper = await GamsatPreviousYear.findOne({ id: num + 10 }).lean();
                if (paper) return paper;
            }
        }

        // 6. Loose regex fallback
        paper = await GamsatPreviousYear.findOne({ name: new RegExp(rawStr.replace(/[^a-zA-Z0-9]/g, ".*"), "i") }).lean();
        return paper;
    }
}

module.exports = new GamsatPreviousYearRepository();
