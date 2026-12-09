"use strict";

const mcatTestSessionRepository = require("../../repositories/mcat-repositories/mcatTestSession.repository");
const mcatStreakRepository = require("../../repositories/mcat-repositories/mcatStreak.repository");
const mcatTopicRepository = require("../../repositories/mcat-repositories/mcatTopic.repository");
const McatTestSession = require("../../models/mcat-models/McatTestSession");

class McatDashboardService {
    _formatDuration(totalSeconds = 0) {
        const sec = Math.max(0, parseInt(totalSeconds, 10) || 0);
        const hours = Math.floor(sec / 3600);
        const minutes = Math.floor((sec % 3600) / 60);
        const seconds = sec % 60;

        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        if (minutes > 0) {
            return `${minutes}m ${seconds}s`;
        }
        return `${seconds}s`;
    }

    /**
     * Get Student Dashboard KPI Summary
     */
    async getSummary(studentIdentifier) {
        const [summary, streak] = await Promise.all([
            mcatTestSessionRepository.aggregateStudentSummary(studentIdentifier),
            mcatStreakRepository.getOrCreateStreak(studentIdentifier)
        ]);

        return {
            totalPracticeTime: summary.totalPracticeTime,
            totalPracticeTimeFormatted: this._formatDuration(summary.totalPracticeTime),
            averageRawScore: summary.averageRawScore,
            averageScore: summary.averageRawScore,
            completedTests: summary.completedTests,
            totalTests: summary.totalTests,
            testsTaken: summary.totalTests,
            questionsAttempted: summary.totalQuestionsAttempted,
            questionsAnswered: summary.totalQuestionsAttempted,
            totalQuestionsCorrect: summary.totalQuestionsCorrect,
            averageAccuracy: summary.averageAccuracy,
            currentStreak: streak.currentStreak || 0,
            longestStreak: streak.longestStreak || 0
        };
    }

    /**
     * Get Student Learning Report with 4-section breakdown, weak/strong topics, and test attempts table
     */
    async getLearningReport(studentIdentifier, { status = null, testType = null, page = 1, limit = 20, startDate = null, endDate = null, section = null, timeframe = null, difficulty = null } = {}) {
        const idStr = String(studentIdentifier);

        // Apply timeframe filter
        let fromDate = startDate ? new Date(startDate) : null;
        let toDate = endDate ? new Date(endDate) : null;

        if (timeframe && !startDate) {
            const now = new Date();
            if (timeframe === "7d") fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            else if (timeframe === "30d") fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            else if (timeframe === "90d") fromDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        }

        const [history, summary] = await Promise.all([
            mcatTestSessionRepository.findStudentHistory(studentIdentifier, {
                status,
                testType,
                page,
                limit,
                startDate: fromDate,
                endDate: toDate
            }),
            this.getSummary(studentIdentifier)
        ]);

        // Aggregate 4-section metrics from all completed sessions
        const allCompleted = await McatTestSession.find({
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ],
            status: "COMPLETED"
        }).lean();

        const sectionMap = {
            chem_phys: { name: "Chemical and Physical Foundations of Biological Systems", key: "chem_phys", attempted: 0, correct: 0, totalQuestions: 0 },
            cars: { name: "Critical Analysis and Reasoning Skills", key: "cars", attempted: 0, correct: 0, totalQuestions: 0 },
            bio_biochem: { name: "Biological and Biochemical Foundations of Living Systems", key: "bio_biochem", attempted: 0, correct: 0, totalQuestions: 0 },
            psych_soc: { name: "Psychological, Social, and Biological Foundations of Behavior", key: "psych_soc", attempted: 0, correct: 0, totalQuestions: 0 }
        };

        const topicAggregateMap = new Map();

        for (const test of allCompleted) {
            const res = test.result || {};
            if (res.chem_phys_performance) {
                sectionMap.chem_phys.attempted += res.chem_phys_performance.attempted || 0;
                sectionMap.chem_phys.correct += res.chem_phys_performance.correct || 0;
                sectionMap.chem_phys.totalQuestions += res.chem_phys_performance.questionCount || 0;
            }
            if (res.cars_performance) {
                sectionMap.cars.attempted += res.cars_performance.attempted || 0;
                sectionMap.cars.correct += res.cars_performance.correct || 0;
                sectionMap.cars.totalQuestions += res.cars_performance.questionCount || 0;
            }
            if (res.bio_biochem_performance) {
                sectionMap.bio_biochem.attempted += res.bio_biochem_performance.attempted || 0;
                sectionMap.bio_biochem.correct += res.bio_biochem_performance.correct || 0;
                sectionMap.bio_biochem.totalQuestions += res.bio_biochem_performance.questionCount || 0;
            }
            if (res.psych_soc_performance) {
                sectionMap.psych_soc.attempted += res.psych_soc_performance.attempted || 0;
                sectionMap.psych_soc.correct += res.psych_soc_performance.correct || 0;
                sectionMap.psych_soc.totalQuestions += res.psych_soc_performance.questionCount || 0;
            }

            // Topics
            for (const t of res.topic_performance || []) {
                if (!topicAggregateMap.has(t.topic_id)) {
                    topicAggregateMap.set(t.topic_id, {
                        topicId: t.topic_id,
                        topicName: t.topic_name || t.topic,
                        section: t.section,
                        attempted: 0,
                        correct: 0,
                        totalQuestions: 0
                    });
                }
                const existing = topicAggregateMap.get(t.topic_id);
                existing.attempted += t.attempted || 0;
                existing.correct += t.correct || 0;
                existing.totalQuestions += t.questionCount || 0;
            }
        }

        const sectionsBreakdown = Object.values(sectionMap).map(s => ({
            id: s.key,
            section: s.key,
            sectionName: s.name,
            totalQuestions: s.totalQuestions,
            attempted: s.attempted,
            correct: s.correct,
            incorrect: Math.max(0, s.attempted - s.correct),
            accuracy: s.attempted > 0 ? parseFloat(((s.correct / s.attempted) * 100).toFixed(1)) : 0
        }));

        const topicsBreakdown = Array.from(topicAggregateMap.values()).map(t => ({
            ...t,
            accuracy: t.attempted > 0 ? parseFloat(((t.correct / t.attempted) * 100).toFixed(1)) : 0
        }));

        // Sort weak and strong topics
        const sortedTopics = [...topicsBreakdown].filter(t => t.attempted >= 1).sort((a, b) => a.accuracy - b.accuracy);
        const weakAreas = sortedTopics.slice(0, 5);
        const strongAreas = [...sortedTopics].reverse().slice(0, 5);

        // Format test attempts table for UI
        const tests = history.items.map(item => {
            const res = item.result || {};
            return {
                id: item.sessionId,
                sessionId: item.sessionId,
                dateModified: item.submitted_at || item.started_at || item.createdAt,
                testName: item.test_name,
                type: item.test_type,
                level: item.difficulty || "MIXED",
                difficulty: item.difficulty || "MIXED",
                status: item.status,
                progress: item.status === "COMPLETED" ? 100 : Math.round(((res.attempted || 0) / (item.total_questions || 1)) * 100),
                timeSpent: res.timeSpent || (item.duration_minutes * 60) || 0,
                timeSpentFormatted: this._formatDuration(res.timeSpent || (item.duration_minutes * 60) || 0),
                score: res.rawScore !== undefined ? `${res.rawScore} / ${item.total_questions}` : "N/A",
                rawScore: res.rawScore !== undefined ? res.rawScore : 0,
                accuracy: res.accuracy !== undefined ? `${res.accuracy}%` : "0%",
                action: item.status === "COMPLETED" ? "REVIEW" : (item.status === "IN_PROGRESS" ? "RESUME" : "VIEW")
            };
        });

        return {
            overall: {
                questionsAttempted: summary.questionsAttempted,
                totalQuestionsCorrect: summary.totalQuestionsCorrect,
                accuracy: summary.averageAccuracy,
                completedTests: summary.completedTests,
                totalPracticeTime: summary.totalPracticeTime,
                totalPracticeTimeFormatted: summary.totalPracticeTimeFormatted
            },
            kpi: {
                totalPracticeTime: summary.totalPracticeTime,
                totalPracticeTimeFormatted: summary.totalPracticeTimeFormatted,
                averageScore: summary.averageRawScore,
                completedTests: summary.completedTests,
                currentStreak: summary.currentStreak,
                averageAccuracy: summary.averageAccuracy
            },
            sections: sectionsBreakdown,
            topics: topicsBreakdown,
            weakAreas,
            strongAreas,
            tests,
            testHistory: tests,
            pagination: history.pagination
        };
    }

    /**
     * Get learning report filters
     */
    async getLearningReportFilters() {
        const [sections, topics] = await Promise.all([
            mcatTopicRepository.getSections(),
            mcatTopicRepository.findTopics()
        ]);

        return {
            sections: sections.map(s => ({
                id: s.id,
                key: s.key,
                name: s.name,
                fullName: s.fullName
            })),
            topics: topics.map(t => ({
                id: t.id,
                name: t.name,
                chapter: t.chapter,
                section: t.section,
                section_key: t.section_key
            })),
            difficulties: ["ALL", "Easy", "Medium", "Hard"],
            timeframes: [
                { key: "7d", label: "Last 7 Days" },
                { key: "30d", label: "Last 30 Days" },
                { key: "90d", label: "Last 90 Days" },
                { key: "all", label: "All Time" }
            ],
            paginationOptions: [10, 20, 50, 100]
        };
    }
}

module.exports = new McatDashboardService();
