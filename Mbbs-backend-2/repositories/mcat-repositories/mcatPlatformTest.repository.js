"use strict";

const McatPlatformTest = require("../../models/mcat-models/McatPlatformTest");

const DEFAULT_BUILTIN_TESTS = [
    {
        id: "mcat-mock-1",
        title: "MCAT Full-Length Mock Exam 1 (Comprehensive)",
        name: "MCAT Full Mock Exam 1",
        description: "Full-length 230-question timed mock exam spanning Chem/Phys, CARS, Bio/Biochem, and Psych/Soc.",
        test_type: "FULL_TEST",
        sections: [
            "Chemical and Physical Foundations of Biological Systems",
            "Critical Analysis and Reasoning Skills (CARS)",
            "Biological and Biochemical Foundations of Living Systems",
            "Psychological, Social, and Biological Foundations of Behavior"
        ],
        total_questions: 230,
        duration_minutes: 375,
        difficulty: "MIXED"
    },
    {
        id: "mcat-sec-chem-phys",
        title: "MCAT Sectional: Chemical & Physical Foundations",
        name: "Chem/Phys Sectional Test",
        description: "59-question timed section test on general chemistry, organic chemistry, physics, and bio-thermodynamics.",
        test_type: "SECTIONAL_TEST",
        sections: ["Chemical and Physical Foundations of Biological Systems"],
        total_questions: 59,
        duration_minutes: 95,
        difficulty: "Medium"
    },
    {
        id: "mcat-sec-cars",
        title: "MCAT Sectional: Critical Analysis & Reasoning Skills (CARS)",
        name: "CARS Sectional Test",
        description: "53-question timed practice test focusing on reading comprehension, logic, and passage analysis.",
        test_type: "SECTIONAL_TEST",
        sections: ["Critical Analysis and Reasoning Skills (CARS)"],
        total_questions: 53,
        duration_minutes: 90,
        difficulty: "Hard"
    },
    {
        id: "mcat-sec-bio-biochem",
        title: "MCAT Sectional: Biological & Biochemical Foundations",
        name: "Bio/Biochem Sectional Test",
        description: "59-question timed section test covering cell biology, genetics, microbiology, and organ systems.",
        test_type: "SECTIONAL_TEST",
        sections: ["Biological and Biochemical Foundations of Living Systems"],
        total_questions: 59,
        duration_minutes: 95,
        difficulty: "Medium"
    },
    {
        id: "mcat-sec-psych-soc",
        title: "MCAT Sectional: Psychological, Social & Biological Foundations",
        name: "Psych/Soc Sectional Test",
        description: "59-question timed practice test on cognitive psychology, neuroscience, and sociological factors in health.",
        test_type: "SECTIONAL_TEST",
        sections: ["Psychological, Social, and Biological Foundations of Behavior"],
        total_questions: 59,
        duration_minutes: 95,
        difficulty: "Medium"
    }
];

class McatPlatformTestRepository {
    async findAllBuiltInTests() {
        const tests = await McatPlatformTest.find({ is_active: true }).lean();
        if (tests && tests.length > 0) {
            return tests;
        }
        return DEFAULT_BUILTIN_TESTS;
    }

    async findBuiltInTestById(testId) {
        const test = await McatPlatformTest.findOne({ id: testId, is_active: true }).lean();
        if (test) return test;
        return DEFAULT_BUILTIN_TESTS.find(t => t.id === testId) || null;
    }
}

module.exports = new McatPlatformTestRepository();
