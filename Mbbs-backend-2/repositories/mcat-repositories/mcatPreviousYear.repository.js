"use strict";

const McatPreviousYear = require("../../models/mcat-models/McatPreviousYear");

class McatPreviousYearRepository {
    /**
     * Find all previous year practice test papers
     */
    async findAllPapers({ isActive = true } = {}) {
        const query = {};
        if (isActive !== null && isActive !== undefined) {
            query.is_active = isActive;
        }

        return await McatPreviousYear.find(query, {
            id: 1,
            name: 1,
            question_count: 1,
            exam_type: 1,
            is_active: 1,
            uploaded_at: 1,
            source_filename: 1,
            institution_id: 1,
            uploaded_by_id: 1,
            source_kind: 1,
            is_previous_year: 1
        })
            .sort({ id: 1, name: 1 })
            .lean();
    }

    /**
     * Find single paper by identifier (_id, numeric id, name, year, or index)
     */
    async findPaperById(paperId) {
        if (!paperId) return null;

        const rawStr = String(paperId._id || paperId.paperId || paperId.id || paperId).trim();
        if (!rawStr) return null;

        const mongoose = require("mongoose");

        let paper = await McatPreviousYear.findOne({ name: rawStr }).lean();
        if (paper) return paper;

        const normalizedName = rawStr.replace(/[\s-]+/g, "_").toUpperCase();
        paper = await McatPreviousYear.findOne({ name: new RegExp(`^${normalizedName}$`, "i") }).lean();
        if (paper) return paper;

        const yearMatch = rawStr.match(/\b(20\d{2})\b/);
        if (yearMatch) {
            paper = await McatPreviousYear.findOne({ name: new RegExp(yearMatch[1], "i") }).lean();
            if (paper) return paper;
        }

        if (mongoose.Types.ObjectId.isValid(rawStr)) {
            paper = await McatPreviousYear.findOne({
                $or: [
                    { _id: rawStr },
                    { _id: new mongoose.Types.ObjectId(rawStr) }
                ]
            }).lean();
            if (paper) return paper;
        }

        const num = Number(rawStr);
        if (!isNaN(num)) {
            paper = await McatPreviousYear.findOne({ id: num }).lean();
            if (paper) return paper;
        }

        return await McatPreviousYear.findOne({ name: new RegExp(rawStr.replace(/[^a-zA-Z0-9]/g, ".*"), "i") }).lean();
    }
}

module.exports = new McatPreviousYearRepository();
