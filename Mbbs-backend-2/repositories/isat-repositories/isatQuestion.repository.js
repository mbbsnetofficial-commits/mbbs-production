"use strict";

const IsatQuestion = require("../../models/isat-models/IsatQuestion");
const isatTopicRepository = require("./isatTopic.repository");

class IsatQuestionRepository {
    /**
     * Build mongo filter from criteria
     */
    async buildFilter({ section, topicId, topicIds, difficulty, search }) {
        const query = {};

        if (topicId) {
            query.topic_id = Number(topicId);
        } else if (topicIds && topicIds.length > 0) {
            query.topic_id = { $in: topicIds.map(Number) };
        } else if (section) {
            // If section is provided without specific topicIds, resolve all topic IDs for that section
            const topics = await isatTopicRepository.findTopicsBySection(section);
            if (topics && topics.length > 0) {
                query.topic_id = { $in: topics.map(t => t.id) };
            }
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
            IsatQuestion.find(query, projection)
                .sort({ id: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            IsatQuestion.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Count questions matching filter criteria
     */
    async countQuestionsByFilter(filters = {}) {
        const query = await this.buildFilter(filters);
        return await IsatQuestion.countDocuments(query);
    }

    /**
     * Sample questions randomly or balanced for test generation
     */
    async sampleQuestionsForTest({ topicIds = [], section = null, difficulty = null, count = 100 }) {
        const query = await this.buildFilter({ section, topicIds, difficulty });

        const pipeline = [
            { $match: query },
            { $sample: { size: Number(count) } }
        ];

        return await IsatQuestion.aggregate(pipeline);
    }

    /**
     * Find single question by numeric ID
     */
    async findQuestionById(questionId) {
        return await IsatQuestion.findOne({ id: Number(questionId) }).lean();
    }

    /**
     * Find questions by array of numeric IDs
     */
    async findQuestionsByIds(questionIds = []) {
        if (!questionIds || questionIds.length === 0) return [];
        return await IsatQuestion.find({ id: { $in: questionIds.map(Number) } }).lean();
    }
}

module.exports = new IsatQuestionRepository();
