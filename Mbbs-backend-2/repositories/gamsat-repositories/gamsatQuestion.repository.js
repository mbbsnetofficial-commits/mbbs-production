"use strict";

const GamsatQuestion = require("../../models/gamsat-models/GamsatQuestion");
const gamsatTopicRepository = require("./gamsatTopic.repository");

class GamsatQuestionRepository {
    /**
     * Build mongo filter from criteria
     */
    async buildFilter({ section, topicId, topicIds, difficulty, questionType, search, year, paper, paper_name, paperId, paper_id }) {
        const query = {};

        if (topicId) {
            query.topic_id = Number(topicId);
        } else if (topicIds && topicIds.length > 0) {
            query.topic_id = { $in: topicIds.map(Number) };
        } else if (section) {
            // Resolve topic IDs for that section/chapter
            const topics = await gamsatTopicRepository.findTopicsBySection(section);
            if (topics && topics.length > 0) {
                query.topic_id = { $in: topics.map(t => t.id) };
            }
        }

        if (year) {
            query.year = Number(year);
        }

        const paperFilter = paper || paper_name;
        if (paperFilter) {
            query.paper = new RegExp(`^${paperFilter}$`, "i");
        }

        const paperIdFilter = paperId || paper_id;
        if (paperIdFilter) {
            query.paper_id = paperIdFilter;
        }

        if (questionType) {
            query.question_type = new RegExp(`^${questionType}$`, "i");
        }

        if (difficulty && difficulty !== "ALL" && difficulty !== "MIXED") {
            query.difficulty = new RegExp(`^${difficulty}$`, "i");
        }

        if (search) {
            query.$or = [
                { question: new RegExp(search, "i") },
                { question_type: new RegExp(search, "i") }
            ];
        }

        return query;
    }

    /**
     * Get questions with pagination (optionally masking correct_answer for student discovery)
     */
    async findQuestions(filters = {}, { page = 1, limit = 20, maskAnswer = true } = {}) {
        const query = await this.buildFilter(filters);
        const skip = (page - 1) * limit;

        const projection = maskAnswer ? { correct_answer: 0, explanation: 0 } : {};

        const [items, total] = await Promise.all([
            GamsatQuestion.find(query, projection)
                .sort({ id: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            GamsatQuestion.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Count questions matching filter criteria
     */
    async countQuestionsByFilter(filters = {}) {
        const query = await this.buildFilter(filters);
        return await GamsatQuestion.countDocuments(query);
    }

    /**
     * Sample questions randomly or balanced for test generation
     */
    async sampleQuestionsForTest({ topicIds = [], section = null, difficulty = null, questionType = null, count = 137 }) {
        const query = await this.buildFilter({ section, topicIds, difficulty, questionType });

        const pipeline = [
            { $match: query },
            { $sample: { size: Number(count) } }
        ];

        return await GamsatQuestion.aggregate(pipeline);
    }

    /**
     * Find single question by numeric ID
     */
    async findQuestionById(questionId) {
        return await GamsatQuestion.findOne({ id: Number(questionId) }).lean();
    }

    /**
     * Find questions by array of numeric IDs
     */
    async findQuestionsByIds(questionIds = []) {
        if (!questionIds || questionIds.length === 0) return [];
        return await GamsatQuestion.find({ id: { $in: questionIds.map(Number) } }).lean();
    }
}

module.exports = new GamsatQuestionRepository();
