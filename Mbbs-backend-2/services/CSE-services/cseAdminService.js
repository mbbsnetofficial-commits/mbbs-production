"use strict";

const mongoose = require("mongoose");
const CseCountry = require("../../models/CSE-models/cseCountry");
const CseUniversity = require("../../models/CSE-models/cseUniversity");
const CseCourse = require("../../models/CSE-models/cseCourse");
const CseQuestion = require("../../models/CSE-models/cseQuestion");
const { parseCsvToObjects } = require("../../utilities/CSE-utilities/cseCsvParser");

class CseAdminService {

    // Helper: Normalize input items from JSON Array or CSV string
    _normalizeInputData(data, csvText) {
        if (Array.isArray(data)) {
            return data;
        }
        if (typeof data === "object" && data !== null && !csvText) {
            return [data];
        }
        if (csvText && typeof csvText === "string") {
            return parseCsvToObjects(csvText);
        }
        if (typeof data === "string") {
            return parseCsvToObjects(data);
        }
        return [];
    }

    // ==========================================
    // 1. COUNTRY ADMIN MANAGEMENT
    // ==========================================
    async getCountries() {
        return await CseCountry.find().lean();
    }

    async getUniversities() {
        return await CseUniversity.find().populate("country_id", "name country_code").lean();
    }

    async getCourses() {
        return await CseCourse.find().populate("university_id", "name").lean();
    }

    async getQuestions() {
        return await CseQuestion.find().populate("country_id", "name country_code").lean();
    }

    async createCountry(countryData) {
        return await CseCountry.create(countryData);
    }

    async updateCountry(identifier, updateData) {
        const query = mongoose.Types.ObjectId.isValid(identifier)
            ? { _id: identifier }
            : { $or: [{ _id: String(identifier) }, { country_code: String(identifier).toUpperCase() }, { slug: String(identifier).toLowerCase() }] };

        const country = await CseCountry.findOneAndUpdate(query, { $set: updateData }, { returnDocument: "after", runValidators: false }).lean();
        if (!country) {
            const error = new Error("Country not found for update.");
            error.statusCode = 404;
            throw error;
        }
        return country;
    }

    async deleteCountry(identifier) {
        const query = mongoose.Types.ObjectId.isValid(identifier)
            ? { _id: identifier }
            : { $or: [{ _id: String(identifier) }, { country_code: String(identifier).toUpperCase() }] };

        const deleted = await CseCountry.findOneAndDelete(query).lean();
        if (!deleted) {
            const error = new Error("Country not found for deletion.");
            error.statusCode = 404;
            throw error;
        }
        return deleted;
    }

    async bulkImportCountries({ items, csv_data }) {
        const records = this._normalizeInputData(items, csv_data);
        if (!records || records.length === 0) {
            const error = new Error("No valid country records provided for bulk import.");
            error.statusCode = 400;
            throw error;
        }

        const bulkOperations = records.map(record => {
            const countryCode = String(record.country_code || record.code || "").trim().toUpperCase();
            const filter = countryCode
                ? { country_code: countryCode }
                : (record._id ? { _id: record._id } : { name: record.name });

            return {
                updateOne: {
                    filter,
                    update: { $set: record },
                    upsert: true
                }
            };
        });

        const result = await CseCountry.bulkWrite(bulkOperations);
        return {
            total_processed: records.length,
            upserted_count: result.upsertedCount || 0,
            modified_count: result.modifiedCount || 0,
            matched_count: result.matchedCount || 0
        };
    }

    // ==========================================
    // 2. UNIVERSITY ADMIN MANAGEMENT
    // ==========================================
    async createUniversity(uniData) {
        if (!uniData.slug && uniData.name) {
            uniData.slug = String(uniData.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        }
        return await CseUniversity.create(uniData);
    }

    async updateUniversity(identifier, updateData) {
        const query = mongoose.Types.ObjectId.isValid(identifier)
            ? { _id: identifier }
            : { $or: [{ _id: String(identifier) }, { slug: String(identifier).toLowerCase() }] };

        if (updateData.name && !updateData.slug) {
            updateData.slug = String(updateData.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        }

        const uni = await CseUniversity.findOneAndUpdate(query, { $set: updateData }, { returnDocument: "after", runValidators: false }).lean();
        if (!uni) {
            const error = new Error("University not found for update.");
            error.statusCode = 404;
            throw error;
        }
        return uni;
    }

    async deleteUniversity(identifier) {
        const query = mongoose.Types.ObjectId.isValid(identifier)
            ? { _id: identifier }
            : { $or: [{ _id: String(identifier) }, { slug: String(identifier).toLowerCase() }] };

        const deleted = await CseUniversity.findOneAndDelete(query).lean();
        if (!deleted) {
            const error = new Error("University not found for deletion.");
            error.statusCode = 404;
            throw error;
        }
        return deleted;
    }

    async bulkImportUniversities({ items, csv_data }) {
        const records = this._normalizeInputData(items, csv_data);
        if (!records || records.length === 0) {
            const error = new Error("No valid university records provided for bulk import.");
            error.statusCode = 400;
            throw error;
        }

        const bulkOperations = records.map(record => {
            if (!record.slug && record.name) {
                record.slug = String(record.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            }
            const filter = record.slug
                ? { slug: record.slug }
                : (record._id ? { _id: record._id } : { name: record.name });

            return {
                updateOne: {
                    filter,
                    update: { $set: record },
                    upsert: true
                }
            };
        });

        const result = await CseUniversity.bulkWrite(bulkOperations);
        return {
            total_processed: records.length,
            upserted_count: result.upsertedCount || 0,
            modified_count: result.modifiedCount || 0,
            matched_count: result.matchedCount || 0
        };
    }

    // ==========================================
    // 3. COURSE ADMIN MANAGEMENT
    // ==========================================
    async createCourse(courseData) {
        return await CseCourse.create(courseData);
    }

    async updateCourse(id, updateData) {
        const query = { _id: id };
        const course = await CseCourse.findOneAndUpdate(query, { $set: updateData }, { returnDocument: "after", runValidators: false }).lean();
        if (!course) {
            const error = new Error("Course not found for update.");
            error.statusCode = 404;
            throw error;
        }
        return course;
    }

    async deleteCourse(id) {
        const deleted = await CseCourse.findOneAndDelete({ _id: id }).lean();
        if (!deleted) {
            const error = new Error("Course not found for deletion.");
            error.statusCode = 404;
            throw error;
        }
        return deleted;
    }

    async bulkImportCourses({ items, csv_data }) {
        const records = this._normalizeInputData(items, csv_data);
        if (!records || records.length === 0) {
            const error = new Error("No valid course records provided for bulk import.");
            error.statusCode = 400;
            throw error;
        }

        const bulkOperations = records.map(record => {
            const filter = record._id
                ? { _id: record._id }
                : { university_id: record.university_id, course_name: record.course_name };

            return {
                updateOne: {
                    filter,
                    update: { $set: record },
                    upsert: true
                }
            };
        });

        const result = await CseCourse.bulkWrite(bulkOperations);
        return {
            total_processed: records.length,
            upserted_count: result.upsertedCount || 0,
            modified_count: result.modifiedCount || 0,
            matched_count: result.matchedCount || 0
        };
    }

    // ==========================================
    // 4. COUNTRY QUESTION ADMIN MANAGEMENT
    // ==========================================
    async createQuestion(questionData) {
        return await CseQuestion.create(questionData);
    }

    async updateQuestion(id, updateData) {
        const query = { _id: id };
        const question = await CseQuestion.findOneAndUpdate(query, { $set: updateData }, { returnDocument: "after", runValidators: false }).lean();
        if (!question) {
            const error = new Error("Question not found for update.");
            error.statusCode = 404;
            throw error;
        }
        return question;
    }

    async deleteQuestion(id) {
        const deleted = await CseQuestion.findOneAndDelete({ _id: id }).lean();
        if (!deleted) {
            const error = new Error("Question not found for deletion.");
            error.statusCode = 404;
            throw error;
        }
        return deleted;
    }

    async bulkImportQuestions({ items, csv_data }) {
        const records = this._normalizeInputData(items, csv_data);
        if (!records || records.length === 0) {
            const error = new Error("No valid question records provided for bulk import.");
            error.statusCode = 400;
            throw error;
        }

        const bulkOperations = records.map(record => {
            const filter = record._id
                ? { _id: record._id }
                : { question_key: record.question_key, country_id: record.country_id || null };

            return {
                updateOne: {
                    filter,
                    update: { $set: record },
                    upsert: true
                }
            };
        });

        const result = await CseQuestion.bulkWrite(bulkOperations);
        return {
            total_processed: records.length,
            upserted_count: result.upsertedCount || 0,
            modified_count: result.modifiedCount || 0,
            matched_count: result.matchedCount || 0
        };
    }
}

module.exports = new CseAdminService();
