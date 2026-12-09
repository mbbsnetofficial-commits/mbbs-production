"use strict";

const gamsatTopicRepository = require("../../repositories/gamsat-repositories/gamsatTopic.repository");
const gamsatQuestionRepository = require("../../repositories/gamsat-repositories/gamsatQuestion.repository");

class GamsatTopicService {
    /**
     * Get sections list
     */
    async getSections() {
        return await gamsatTopicRepository.getSections();
    }

    /**
     * Get topics with optional section filter
     */
    async getTopics(section = null) {
        let topics;
        if (section) {
            topics = await gamsatTopicRepository.findTopicsBySection(section);
        } else {
            topics = await gamsatTopicRepository.findAllTopics();
        }

        return topics.map(t => ({
            id: t.id,
            name: t.name,
            subject: t.subject || "gamsat",
            icon: t.icon || "📖",
            chapter: t.chapter,
            section: gamsatTopicRepository.mapChapterToSection(t.chapter)
        }));
    }

    /**
     * Get dynamic test filters supported by the database
     */
    async getFilters() {
        const [sections, allTopics] = await Promise.all([
            gamsatTopicRepository.getSections(),
            gamsatTopicRepository.findAllTopics()
        ]);

        return {
            sections: sections.map(s => ({
                key: s.key,
                sectionNumber: s.sectionNumber,
                name: s.name,
                fullName: s.fullName,
                description: s.description,
                chapters: s.chapters
            })),
            topics: allTopics.map(t => ({
                id: t.id,
                name: t.name,
                chapter: t.chapter,
                section: gamsatTopicRepository.mapChapterToSection(t.chapter)
            })),
            difficulties: ["ALL", "Easy", "Medium", "Hard"],
            questionTypes: [
                "Biology",
                "Chemistry",
                "Critical Reasoning",
                "Data Interpretation",
                "Ethical Reasoning",
                "Experimental Reasoning",
                "Interpretation",
                "Physics",
                "Written Communication"
            ],
            testTypes: [
                { key: "FULL_TEST", name: "GAMSAT Full Mock Exam", defaultQuestions: 137, defaultDurationMinutes: 270 },
                { key: "SECTIONAL_TEST", name: "Sectional Practice Test", defaultQuestions: 50, defaultDurationMinutes: 100 },
                { key: "TOPIC_TEST", name: "Topic Focus Test", defaultQuestions: 25, defaultDurationMinutes: 50 },
                { key: "CUSTOM_TEST", name: "Custom Practice Test", defaultQuestions: 25, defaultDurationMinutes: 50 }
            ],
            questionCountOptions: [10, 20, 25, 50, 75, 100, 137]
        };
    }
}

module.exports = new GamsatTopicService();
