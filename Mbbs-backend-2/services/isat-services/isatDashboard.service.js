"use strict";

const isatTestSessionRepository = require("../../repositories/isat-repositories/isatTestSession.repository");
const isatStreakRepository = require("../../repositories/isat-repositories/isatStreak.repository");
const isatTopicRepository = require("../../repositories/isat-repositories/isatTopic.repository");

class IsatDashboardService {
    /**
     * Get ISAT summary for student dashboard
     */
    async getSummary(studentIdentifier) {
        const [dashStats, streakRecord] = await Promise.all([
            isatTestSessionRepository.getStudentDashboardStats(studentIdentifier),
            isatStreakRepository.getStreakByStudent(studentIdentifier)
        ]);

        return {
            totalPracticeTime: dashStats.totalPracticeTime || 0,
            averageRawScore: dashStats.averageRawScore || 0,
            completedTests: dashStats.completedTests || 0,
            currentStreak: streakRecord.currentStreak || 0,
            longestStreak: streakRecord.longestStreak || 0,
            totalTests: dashStats.totalTests || 0,
            averageAccuracy: dashStats.averageAccuracy || 0
        };
    }

    /**
     * Get comprehensive ISAT Learning Report for MBBS.NET UI
     */
    async getLearningReport(studentIdentifier, { status = null, testType = null, page = 1, limit = 20, startDate = null, endDate = null } = {}) {
        const [summary, history] = await Promise.all([
            this.getSummary(studentIdentifier),
            isatTestSessionRepository.findStudentHistory(studentIdentifier, {
                status,
                testType,
                page: Number(page) || 1,
                limit: Number(limit) || 20,
                startDate,
                endDate
            })
        ]);

        // Transform tests table into frontend-ready Learning Report rows
        const testsTable = (history.items || []).map(s => {
            const isCompleted = s.status === "COMPLETED" || s.status === "Completed";
            const isInProgress = s.status === "IN_PROGRESS" || s.status === "In Progress";

            let action = "START";
            if (isCompleted) action = "REVIEW";
            else if (isInProgress) action = "CONTINUE";

            const rawScore = s.result ? s.result.rawScore : null;
            const maxScore = s.total_questions || 100;
            const scoreDisplay = isCompleted ? `${rawScore} / ${maxScore}` : "--";
            const accuracyDisplay = isCompleted && s.result ? `${s.result.accuracy}%` : "--";
            const timeSpentSec = s.result ? s.result.timeSpent : 0;

            return {
                id: s.sessionId,
                sessionId: s.sessionId,
                dateModified: s.submitted_at || s.started_at || s.createdAt,
                testName: s.test_name || s.name || "ISAT Practice Test",
                type: s.test_type || "CUSTOM_TEST",
                level: s.difficulty || "MIXED",
                difficulty: s.difficulty || "MIXED",
                status: isCompleted ? "COMPLETED" : (isInProgress ? "IN_PROGRESS" : "NOT_STARTED"),
                progress: isCompleted ? 100 : (isInProgress ? 50 : 0),
                timeSpent: timeSpentSec,
                timeSpentFormatted: `${Math.floor(timeSpentSec / 60)}m ${timeSpentSec % 60}s`,
                score: scoreDisplay,
                rawScore: rawScore,
                accuracy: accuracyDisplay,
                action
            };
        });

        return {
            kpi: {
                totalPracticeTime: summary.totalPracticeTime,
                totalPracticeTimeFormatted: `${Math.floor(summary.totalPracticeTime / 60)} mins`,
                averageScore: summary.averageRawScore,
                completedTests: summary.completedTests,
                currentStreak: summary.currentStreak,
                averageAccuracy: summary.averageAccuracy
            },
            tests: testsTable,
            pagination: {
                page: Number(page) || 1,
                limit: Number(limit) || 20,
                total: history.total,
                totalPages: Math.ceil(history.total / (Number(limit) || 20)) || 1
            }
        };
    }

    /**
     * Get learning report filters supported by the database
     */
    async getLearningReportFilters() {
        const allTopics = await isatTopicRepository.findAllTopics();
        return {
            statuses: [
                { key: "ALL", name: "All Statuses" },
                { key: "COMPLETED", name: "Completed" },
                { key: "IN_PROGRESS", name: "In Progress" }
            ],
            testTypes: [
                { key: "ALL", name: "All Test Types" },
                { key: "FULL_TEST", name: "ISAT Full Tests" },
                { key: "SECTIONAL_TEST", name: "Sectional Practice" },
                { key: "CUSTOM_TEST", name: "Custom Tests" },
                { key: "PREVIOUS_YEAR", name: "Previous Year Practice Papers" }
            ],
            sections: [
                { key: "CRITICAL_REASONING", name: "Critical Reasoning" },
                { key: "QUANTITATIVE_REASONING", name: "Quantitative Reasoning" }
            ],
            topics: allTopics.map(t => ({
                id: t.id,
                name: t.name,
                chapter: t.chapter
            })),
            difficulties: ["ALL", "Easy", "Medium", "Hard", "MIXED"]
        };
    }
}

module.exports = new IsatDashboardService();
