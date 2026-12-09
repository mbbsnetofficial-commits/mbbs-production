"use strict";

const McatQuestion = require("../../models/mcat-models/McatQuestion");
const mcatTopicRepository = require("./mcatTopic.repository");

class McatQuestionRepository {
    /**
     * Build MongoDB query from discovery / test filter parameters
     */
    _buildFilterQuery(filters = {}) {
        const query = {};

        // Section filter
        if (filters.section) {
            const canonicalSection = mcatTopicRepository.normalizeSection(filters.section);
            if (canonicalSection) {
                query.topic_id = { $gte: canonicalSection.topicStart, $lte: canonicalSection.topicEnd };
            }
        }

        // Multiple sections filter
        if (Array.isArray(filters.sections) && filters.sections.length > 0) {
            const topicRangeConditions = [];
            for (const s of filters.sections) {
                const canonical = mcatTopicRepository.normalizeSection(s);
                if (canonical) {
                    topicRangeConditions.push({
                        topic_id: { $gte: canonical.topicStart, $lte: canonical.topicEnd }
                    });
                }
            }
            if (topicRangeConditions.length > 0) {
                query.$or = topicRangeConditions;
            }
        }

        // Single topic filter
        if (filters.topicId) {
            const tid = Number(filters.topicId);
            if (!isNaN(tid)) {
                query.topic_id = tid;
            }
        }

        // Multiple topic IDs filter
        if (Array.isArray(filters.topicIds) && filters.topicIds.length > 0) {
            const validIds = filters.topicIds.map(Number).filter(n => !isNaN(n));
            if (validIds.length > 0) {
                query.topic_id = { $in: validIds };
            }
        }

        // Difficulty filter
        if (filters.difficulty && filters.difficulty.toUpperCase() !== "ALL" && filters.difficulty.toUpperCase() !== "MIXED") {
            query.difficulty = new RegExp(`^${filters.difficulty}$`, "i");
        }

        // Question Type filter
        if (filters.questionType) {
            query.question_type = new RegExp(`^${filters.questionType}$`, "i");
        }

        // Free text search in question or explanation
        if (filters.search && typeof filters.search === "string" && filters.search.trim() !== "") {
            const searchRegex = new RegExp(filters.search.trim(), "i");
            query.$or = [
                { question: searchRegex },
                { explanation: searchRegex }
            ];
        }

        return query;
    }

    /**
     * Paginated Question discovery for students (Masking correct_answer)
     */
    async findQuestions(filters = {}, { page = 1, limit = 20, maskAnswers = true } = {}) {
        const query = this._buildFilterQuery(filters);
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const projection = {
            id: 1,
            question: 1,
            stimulus: 1,
            option_a: 1,
            option_b: 1,
            option_c: 1,
            option_d: 1,
            difficulty: 1,
            question_type: 1,
            topic_id: 1,
            section: 1
        };

        if (!maskAnswers) {
            projection.correct_answer = 1;
            projection.explanation = 1;
        }

        const [items, total] = await Promise.all([
            McatQuestion.find(query, projection)
                .sort({ id: 1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            McatQuestion.countDocuments(query)
        ]);

        // Augment items with section metadata and formatted options object
        const formattedItems = items.map(q => {
            const section = mcatTopicRepository.getSectionByTopicId(q.topic_id);
            return {
                id: q.id,
                question: q.question,
                stimulus: q.stimulus,
                options: {
                    A: q.option_a,
                    B: q.option_b,
                    C: q.option_c,
                    D: q.option_d
                },
                option_a: q.option_a,
                option_b: q.option_b,
                option_c: q.option_c,
                option_d: q.option_d,
                difficulty: q.difficulty,
                question_type: q.question_type,
                topic_id: q.topic_id,
                section_key: section ? section.key : null,
                section: section ? section.name : (q.section || "General"),
                ...(maskAnswers ? {} : {
                    correct_answer: q.correct_answer,
                    correctAnswer: q.correct_answer,
                    explanation: q.explanation
                })
            };
        });

        return {
            items: formattedItems,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                totalPages: Math.ceil(total / limitNum) || 1
            }
        };
    }

    /**
     * Sample questions for the official 230-question MCAT Full-Length Mock Exam
     * 59 from Chem/Phys, 53 from CARS, 59 from Bio/Biochem, 59 from Psych/Soc = 230 Total
     */
    async sampleMcatFullMockQuestions({ difficulty = "MIXED" } = {}) {
        const diffMatch = {};
        if (difficulty && difficulty.toUpperCase() !== "ALL" && difficulty.toUpperCase() !== "MIXED") {
            diffMatch.difficulty = new RegExp(`^${difficulty}$`, "i");
        }

        const [chemPhys, cars, bioBiochem, psychSoc] = await Promise.all([
            McatQuestion.aggregate([
                { $match: { ...diffMatch, topic_id: { $gte: 1, $lte: 82 } } },
                { $sample: { size: 59 } }
            ]),
            McatQuestion.aggregate([
                { $match: { ...diffMatch, topic_id: { $gte: 83, $lte: 100 } } },
                { $sample: { size: 53 } }
            ]),
            McatQuestion.aggregate([
                { $match: { ...diffMatch, topic_id: { $gte: 101, $lte: 168 } } },
                { $sample: { size: 59 } }
            ]),
            McatQuestion.aggregate([
                { $match: { ...diffMatch, topic_id: { $gte: 169, $lte: 231 } } },
                { $sample: { size: 59 } }
            ])
        ]);

        return [...chemPhys, ...cars, ...bioBiochem, ...psychSoc];
    }

    /**
     * Sample questions for the 233-question practice datasets
     * 59 from Chem/Phys, 53 from CARS, 59 from Bio/Biochem, 62 from Psych/Soc = 233 Total
     */
    async sampleMcatPracticePaperQuestions({ difficulty = "MIXED" } = {}) {
        const diffMatch = {};
        if (difficulty && difficulty.toUpperCase() !== "ALL" && difficulty.toUpperCase() !== "MIXED") {
            diffMatch.difficulty = new RegExp(`^${difficulty}$`, "i");
        }

        const [chemPhys, cars, bioBiochem, psychSoc] = await Promise.all([
            McatQuestion.aggregate([
                { $match: { ...diffMatch, topic_id: { $gte: 1, $lte: 82 } } },
                { $sample: { size: 59 } }
            ]),
            McatQuestion.aggregate([
                { $match: { ...diffMatch, topic_id: { $gte: 83, $lte: 100 } } },
                { $sample: { size: 53 } }
            ]),
            McatQuestion.aggregate([
                { $match: { ...diffMatch, topic_id: { $gte: 101, $lte: 168 } } },
                { $sample: { size: 59 } }
            ]),
            McatQuestion.aggregate([
                { $match: { ...diffMatch, topic_id: { $gte: 169, $lte: 231 } } },
                { $sample: { size: 62 } }
            ])
        ]);

        return [...chemPhys, ...cars, ...bioBiochem, ...psychSoc];
    }

    /**
     * Sample questions randomly for a live practice test or mock exam
     */
    async sampleTestQuestions({ topicIds = [], sections = [], difficulty = "MIXED", count = 50 } = {}) {
        const countNum = parseInt(count, 10) || 50;

        // If a full-length 230-question test is requested with all sections
        if (countNum === 230 && (!sections || sections.length === 0 || sections.length === 4) && (!topicIds || topicIds.length === 0)) {
            return await this.sampleMcatFullMockQuestions({ difficulty });
        }

        const query = {};

        if (Array.isArray(topicIds) && topicIds.length > 0) {
            const validIds = topicIds.map(Number).filter(n => !isNaN(n));
            if (validIds.length > 0) {
                query.topic_id = { $in: validIds };
            }
        } else if (Array.isArray(sections) && sections.length > 0) {
            const topicRangeConditions = [];
            for (const s of sections) {
                const canonical = mcatTopicRepository.normalizeSection(s);
                if (canonical) {
                    topicRangeConditions.push({
                        topic_id: { $gte: canonical.topicStart, $lte: canonical.topicEnd }
                    });
                }
            }
            if (topicRangeConditions.length > 0) {
                query.$or = topicRangeConditions;
            }
        }

        if (difficulty && difficulty.toUpperCase() !== "ALL" && difficulty.toUpperCase() !== "MIXED") {
            query.difficulty = new RegExp(`^${difficulty}$`, "i");
        }

        const limitNum = Math.min(233, Math.max(1, countNum));

        // Use MongoDB $sample aggregation for random question selection
        const sampled = await McatQuestion.aggregate([
            { $match: query },
            { $sample: { size: limitNum } }
        ]);

        // Fallback if collection or match has fewer items than requested
        if (sampled.length < limitNum) {
            const existingIds = sampled.map(q => q.id);
            const additional = await McatQuestion.aggregate([
                { $match: { id: { $nin: existingIds } } },
                { $sample: { size: limitNum - sampled.length } }
            ]);
            sampled.push(...additional);
        }

        return sampled.slice(0, limitNum);
    }

    /**
     * Count available questions matching filters
     */
    async countQuestions(filters = {}) {
        const query = this._buildFilterQuery(filters);
        return await McatQuestion.countDocuments(query);
    }

    /**
     * Find questions by an array of numeric question IDs
     */
    async findQuestionsByIds(questionIds) {
        if (!Array.isArray(questionIds) || questionIds.length === 0) {
            return [];
        }
        const numericIds = questionIds.map(Number).filter(n => !isNaN(n));
        return await McatQuestion.find({ id: { $in: numericIds } }).lean();
    }
}

module.exports = new McatQuestionRepository();
