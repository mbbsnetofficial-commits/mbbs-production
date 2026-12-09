"use strict";

const gamsatQuestionRepository = require("../../repositories/gamsat-repositories/gamsatQuestion.repository");
const gamsatTopicRepository = require("../../repositories/gamsat-repositories/gamsatTopic.repository");

class GamsatQuestionService {
    /**
     * Discover GAMSAT questions with pagination and filters (masking correct answers)
     */
    async discoverQuestions(filters = {}, { page = 1, limit = 20 } = {}) {
        const { items, total } = await gamsatQuestionRepository.findQuestions(filters, {
            page: Math.max(1, parseInt(page, 10) || 1),
            limit: Math.min(100, Math.max(1, parseInt(limit, 10) || 20)),
            maskAnswer: true
        });

        // Attach topic names for convenience
        const allTopics = await gamsatTopicRepository.findAllTopics();
        const topicMap = new Map(allTopics.map(t => [t.id, t]));

        const formatted = items.map(q => {
            const topic = topicMap.get(q.topic_id);
            const chapterName = topic ? topic.chapter : (q.question_type || "General");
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
                topic_name: topic ? topic.name : q.question_type,
                chapter: chapterName,
                section: gamsatTopicRepository.mapChapterToSection(chapterName)
            };
        });

        return {
            items: formatted,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                totalPages: Math.ceil(total / Number(limit)) || 1
            }
        };
    }
}

module.exports = new GamsatQuestionService();
