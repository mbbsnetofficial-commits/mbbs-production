"use strict";

const McatTopic = require("../../models/mcat-models/McatTopic");

const CANONICAL_MCAT_SECTIONS = [
    {
        id: "chem_phys",
        key: "chem_phys",
        sectionNumber: 1,
        name: "Chemical and Physical Foundations of Biological Systems",
        shortName: "Chem/Phys",
        fullName: "Section 1: Chemical and Physical Foundations of Biological Systems",
        description: "Tests mechanics, thermodynamics, fluid dynamics, electrochemistry, optics, organic chemistry, inorganic reactions, and quantitative biological modeling.",
        topicStart: 1,
        topicEnd: 82,
        topicCount: 82,
        chapters: ["Chemical and Physical Foundations of Biological Systems"]
    },
    {
        id: "cars",
        key: "cars",
        sectionNumber: 2,
        name: "Critical Analysis and Reasoning Skills (CARS)",
        shortName: "CARS",
        fullName: "Section 2: Critical Analysis and Reasoning Skills",
        description: "Tests reading comprehension, rhetorical analysis, logic evaluation, argument breakdown, and perspective synthesis across humanities and social studies.",
        topicStart: 83,
        topicEnd: 100,
        topicCount: 18,
        chapters: [
            "Critical Analysis and Reasoning Skills",
            "Critical Analysis and Reasoning Skills (CARS)"
        ]
    },
    {
        id: "bio_biochem",
        key: "bio_biochem",
        sectionNumber: 3,
        name: "Biological and Biochemical Foundations of Living Systems",
        shortName: "Bio/Biochem",
        fullName: "Section 3: Biological and Biochemical Foundations of Living Systems",
        description: "Tests molecular biology, genetics, metabolism, enzymology, cellular physiology, organ systems, and microbiology.",
        topicStart: 101,
        topicEnd: 168,
        topicCount: 68,
        chapters: ["Biological and Biochemical Foundations of Living Systems"]
    },
    {
        id: "psych_soc",
        key: "psych_soc",
        sectionNumber: 4,
        name: "Psychological, Social, and Biological Foundations of Behavior",
        shortName: "Psych/Soc",
        fullName: "Section 4: Psychological, Social, and Biological Foundations of Behavior",
        description: "Tests cognitive psychology, neurobiology of behavior, sociocultural determinants of health, personality theory, learning, and demographics.",
        topicStart: 169,
        topicEnd: 231,
        topicCount: 63,
        chapters: ["Psychological, Social, and Biological Foundations of Behavior"]
    }
];

class McatTopicRepository {
    /**
     * Get the 4 canonical MCAT sections
     */
    getSections() {
        return CANONICAL_MCAT_SECTIONS;
    }

    /**
     * Map a topic ID to its canonical section object
     */
    getSectionByTopicId(topicId) {
        const id = Number(topicId);
        if (id >= 1 && id <= 82) return CANONICAL_MCAT_SECTIONS[0];
        if (id >= 83 && id <= 100) return CANONICAL_MCAT_SECTIONS[1];
        if (id >= 101 && id <= 168) return CANONICAL_MCAT_SECTIONS[2];
        if (id >= 169 && id <= 231) return CANONICAL_MCAT_SECTIONS[3];
        return null;
    }

    /**
     * Map a section query string (e.g. "chem_phys", "cars", or full name) to a canonical section object
     */
    normalizeSection(sectionInput) {
        if (!sectionInput) return null;
        const normalized = String(sectionInput).trim().toLowerCase().replace(/[\s\-_]+/g, "_");

        return (
            CANONICAL_MCAT_SECTIONS.find(
                s =>
                    s.key === normalized ||
                    s.id === normalized ||
                    s.shortName.toLowerCase().replace(/[\s\-_/]+/g, "_") === normalized ||
                    s.name.toLowerCase().replace(/[\s\-_]+/g, "_") === normalized
            ) || null
        );
    }

    /**
     * Find topics with optional section key / chapter filtering
     */
    async findTopics(sectionFilter = null) {
        const query = {};

        if (sectionFilter) {
            const canonicalSection = this.normalizeSection(sectionFilter);
            if (canonicalSection) {
                query.id = { $gte: canonicalSection.topicStart, $lte: canonicalSection.topicEnd };
            } else {
                query.$or = [
                    { chapter: new RegExp(sectionFilter, "i") },
                    { section: new RegExp(sectionFilter, "i") }
                ];
            }
        }

        const topics = await McatTopic.find(query).sort({ id: 1 }).lean();

        // Augment with canonical section mapping
        return topics.map(t => {
            const section = this.getSectionByTopicId(t.id);
            return {
                ...t,
                section_key: section ? section.key : null,
                section_name: section ? section.name : t.chapter,
                section: section ? section.name : t.chapter
            };
        });
    }

    /**
     * Find topics by an array of numeric IDs
     */
    async findTopicsByIds(topicIds) {
        if (!Array.isArray(topicIds) || topicIds.length === 0) {
            return [];
        }

        const numericIds = topicIds.map(Number).filter(n => !isNaN(n));
        const topics = await McatTopic.find({ id: { $in: numericIds } }).lean();

        return topics.map(t => {
            const section = this.getSectionByTopicId(t.id);
            return {
                ...t,
                section_key: section ? section.key : null,
                section_name: section ? section.name : t.chapter,
                section: section ? section.name : t.chapter
            };
        });
    }

    /**
     * Find single topic by numeric ID
     */
    async findTopicById(topicId) {
        const id = Number(topicId);
        if (isNaN(id)) return null;

        const topic = await McatTopic.findOne({ id }).lean();
        if (!topic) return null;

        const section = this.getSectionByTopicId(topic.id);
        return {
            ...topic,
            section_key: section ? section.key : null,
            section_name: section ? section.name : topic.chapter,
            section: section ? section.name : topic.chapter
        };
    }
}

module.exports = new McatTopicRepository();
