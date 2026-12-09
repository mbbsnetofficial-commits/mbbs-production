"use strict";

const isatTopicRepository = require("../../repositories/isat-repositories/isatTopic.repository");
const isatQuestionRepository = require("../../repositories/isat-repositories/isatQuestion.repository");

class IsatTopicService {
    /**
     * Get sections list
     */
    async getSections() {
        return await isatTopicRepository.getSections();
    }

    /**
     * Get topics with optional section filter
     */
    async getTopics(section = null) {
        let topics;
        if (section) {
            topics = await isatTopicRepository.findTopicsBySection(section);
        } else {
            topics = await isatTopicRepository.findAllTopics();
        }

        return topics.map(t => ({
            id: t.id,
            name: t.name,
            subject: t.subject || "isat",
            icon: t.icon || "📖",
            chapter: t.chapter,
            section: t.chapter
        }));
    }

    /**
     * Get dynamic test filters supported by the database
     */
    async getFilters() {
        const [sections, allTopics] = await Promise.all([
            isatTopicRepository.getSections(),
            isatTopicRepository.findAllTopics()
        ]);

        return {
            sections: sections.map(s => ({ key: s.key, name: s.name })),
            topics: allTopics.map(t => ({
                id: t.id,
                name: t.name,
                chapter: t.chapter,
                section: t.chapter
            })),
            difficulties: ["ALL", "Easy", "Medium", "Hard"],
            testTypes: [
                { key: "FULL_TEST", name: "ISAT Full Test", defaultQuestions: 100, defaultDurationMinutes: 180 },
                { key: "SECTIONAL_TEST", name: "Sectional Practice Test", defaultQuestions: 50, defaultDurationMinutes: 90 },
                { key: "TOPIC_TEST", name: "Topic Focus Test", defaultQuestions: 20, defaultDurationMinutes: 36 },
                { key: "CUSTOM_TEST", name: "Custom Practice Test", defaultQuestions: 20, defaultDurationMinutes: 36 }
            ],
            questionCountOptions: [10, 20, 30, 50, 100]
        };
    }
}

module.exports = new IsatTopicService();
