"use strict";

const mcatTopicRepository = require("../../repositories/mcat-repositories/mcatTopic.repository");
const mcatQuestionRepository = require("../../repositories/mcat-repositories/mcatQuestion.repository");

class McatTopicService {
    /**
     * Get all 4 MCAT sections
     */
    async getSections() {
        return mcatTopicRepository.getSections();
    }

    /**
     * Get topics with optional section query
     */
    async getTopics(section = null) {
        return await mcatTopicRepository.findTopics(section);
    }

    /**
     * Get dynamic MCAT test generation filters
     */
    async getFilters() {
        const [sections, topics] = await Promise.all([
            mcatTopicRepository.getSections(),
            mcatTopicRepository.findTopics()
        ]);

        return {
            sections: sections.map(s => ({
                id: s.id,
                key: s.key,
                sectionNumber: s.sectionNumber,
                name: s.name,
                shortName: s.shortName,
                fullName: s.fullName,
                topicStart: s.topicStart,
                topicEnd: s.topicEnd,
                topicCount: s.topicCount
            })),
            topics: topics.map(t => ({
                id: t.id,
                name: t.name,
                chapter: t.chapter,
                section: t.section,
                section_key: t.section_key
            })),
            difficulties: ["ALL", "Easy", "Medium", "Hard"],
            questionTypes: [
                "Application",
                "Calculation",
                "Clinical Context",
                "Conceptual",
                "Data Interpretation",
                "Experimental Design",
                "Mechanism",
                "Passage-Based",
                "Reasoning"
            ],
            testTypes: [
                {
                    key: "FULL_TEST",
                    name: "MCAT Full-Length Mock Exam",
                    description: "Full exam with 230 questions across all 4 MCAT sections",
                    defaultQuestions: 230,
                    defaultDurationMinutes: 375
                },
                {
                    key: "SECTIONAL_TEST",
                    name: "MCAT Sectional Practice Test",
                    description: "Single-section timed test (53 to 59 questions)",
                    defaultQuestions: 59,
                    defaultDurationMinutes: 95
                },
                {
                    key: "TOPIC_TEST",
                    name: "Topic Focus Test",
                    description: "Targeted practice on specific MCAT topics",
                    defaultQuestions: 25,
                    defaultDurationMinutes: 45
                },
                {
                    key: "CUSTOM_TEST",
                    name: "Custom Practice Test",
                    description: "Customizable question counts, sections, topics, and difficulties",
                    defaultQuestions: 50,
                    defaultDurationMinutes: 75
                }
            ],
            questionCountOptions: [10, 20, 30, 50, 59, 100, 230, 233],
            durations: [15, 30, 45, 60, 75, 90, 95, 180, 270, 375]
        };
    }
}

module.exports = new McatTopicService();
