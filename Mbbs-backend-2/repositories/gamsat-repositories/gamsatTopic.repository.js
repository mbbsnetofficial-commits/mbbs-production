"use strict";

const GamsatTopic = require("../../models/gamsat-models/GamsatTopic");

class GamsatTopicRepository {
    /**
     * Canonical GAMSAT Section definitions mapping to underlying chapters
     */
    static get CANONICAL_SECTIONS() {
        return [
            {
                key: "WRITTEN_COMMUNICATION",
                sectionNumber: 1,
                name: "Written Communication",
                fullName: "Section I: Reasoning in Written Communication",
                description: "Evaluates ability to generate, develop, and express arguments effectively in written form.",
                chapters: ["Written Communication"]
            },
            {
                key: "HUMANITIES_AND_SOCIAL_SCIENCES",
                sectionNumber: 2,
                name: "Humanities & Social Sciences",
                fullName: "Section II: Reasoning in Humanities and Social Sciences",
                description: "Evaluates socio-cultural awareness, ethical reasoning, perspective interpretation, and critical analytical thinking.",
                chapters: [
                    "Reasoning and Critical Thinking",
                    "Ethical and Philosophical Reasoning",
                    "Social and Cultural Reasoning",
                    "Interpretation and Perspective"
                ]
            },
            {
                key: "BIOLOGICAL_AND_PHYSICAL_SCIENCES",
                sectionNumber: 3,
                name: "Biological & Physical Sciences",
                fullName: "Section III: Reasoning in Biological and Physical Sciences",
                description: "Evaluates scientific reasoning and problem solving across biology (40%), chemistry (40%), physics (20%), and quantitative analysis.",
                chapters: [
                    "Biology",
                    "Chemistry",
                    "Physics",
                    "Scientific and Quantitative Reasoning"
                ]
            }
        ];
    }

    /**
     * Map a chapter name to its higher-level GAMSAT section name
     */
    mapChapterToSection(chapter) {
        if (!chapter) return "General";
        for (const sec of GamsatTopicRepository.CANONICAL_SECTIONS) {
            if (sec.chapters.some(c => c.toLowerCase() === String(chapter).toLowerCase())) {
                return sec.name;
            }
        }
        return chapter;
    }

    /**
     * Get all active topics
     */
    async findAllTopics(filter = {}) {
        return await GamsatTopic.find(filter).sort({ id: 1 }).lean();
    }

    /**
     * Get topics by section / chapter
     */
    async findTopicsBySection(section) {
        if (!section) {
            return await this.findAllTopics();
        }

        const normalized = String(section).toUpperCase().replace(/[\s_\-&]+/g, "");

        // Check if matching any canonical section key/name
        for (const sec of GamsatTopicRepository.CANONICAL_SECTIONS) {
            const secKeyNorm = sec.key.replace(/[\s_\-&]+/g, "");
            const secNameNorm = sec.name.toUpperCase().replace(/[\s_\-&]+/g, "");
            const secNumNorm = `SECTION${sec.sectionNumber}`;
            const secRomanNorm = sec.sectionNumber === 1 ? "SECTIONI" : (sec.sectionNumber === 2 ? "SECTIONII" : "SECTIONIII");

            if (
                normalized === secKeyNorm ||
                normalized === secNameNorm ||
                normalized === secNumNorm ||
                normalized === secRomanNorm ||
                normalized.includes(secKeyNorm) ||
                normalized.includes(secNameNorm)
            ) {
                return await GamsatTopic.find({ chapter: { $in: sec.chapters } }).sort({ id: 1 }).lean();
            }
        }

        // Otherwise search chapter directly by regex
        return await GamsatTopic.find({ chapter: new RegExp(section, "i") }).sort({ id: 1 }).lean();
    }

    /**
     * Find topics by numeric IDs array
     */
    async findTopicsByIds(topicIds = []) {
        if (!topicIds || topicIds.length === 0) return [];
        return await GamsatTopic.find({ id: { $in: topicIds.map(Number) } }).lean();
    }

    /**
     * Get all distinct sections / chapters
     */
    async getSections() {
        return GamsatTopicRepository.CANONICAL_SECTIONS;
    }

    /**
     * Get all distinct chapters from DB
     */
    async getChapters() {
        return await GamsatTopic.distinct("chapter");
    }
}

module.exports = new GamsatTopicRepository();
