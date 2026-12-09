"use strict";

const IsatTopic = require("../../models/isat-models/IsatTopic");

class IsatTopicRepository {
    /**
     * Get all active topics
     */
    async findAllTopics(filter = {}) {
        return await IsatTopic.find(filter).sort({ id: 1 }).lean();
    }

    /**
     * Get topics by section / chapter
     */
    async findTopicsBySection(section) {
        if (!section) {
            return await this.findAllTopics();
        }

        // Normalize section string (support "CRITICAL_REASONING", "Critical Reasoning", "CR", etc.)
        let chapterQuery;
        const normalized = String(section).toUpperCase().replace(/[\s_-]+/g, "");

        if (normalized === "CRITICALREASONING" || normalized === "CR") {
            chapterQuery = /^Critical\s*Reasoning$/i;
        } else if (normalized === "QUANTITATIVEREASONING" || normalized === "QR") {
            chapterQuery = /^Quantitative\s*Reasoning$/i;
        } else {
            chapterQuery = new RegExp(section, "i");
        }

        return await IsatTopic.find({ chapter: chapterQuery }).sort({ id: 1 }).lean();
    }

    /**
     * Find topics by numeric IDs array
     */
    async findTopicsByIds(topicIds = []) {
        if (!topicIds || topicIds.length === 0) return [];
        return await IsatTopic.find({ id: { $in: topicIds } }).lean();
    }

    /**
     * Get all distinct sections / chapters
     */
    async getSections() {
        const distinctChapters = await IsatTopic.distinct("chapter");
        // Canonical ISAT sections
        return [
            {
                key: "CRITICAL_REASONING",
                name: "Critical Reasoning",
                description: "Evaluates ability to analyze arguments, identify assumptions, draw logical inferences, and make reasoned decisions."
            },
            {
                key: "QUANTITATIVE_REASONING",
                name: "Quantitative Reasoning",
                description: "Evaluates ability to solve numerical problems, interpret graphs, tables, statistics, probability, and apply mathematical logic."
            }
        ];
    }
}

module.exports = new IsatTopicRepository();
