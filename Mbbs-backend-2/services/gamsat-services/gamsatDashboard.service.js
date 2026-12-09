"use strict";

const gamsatTestSessionRepository = require("../../repositories/gamsat-repositories/gamsatTestSession.repository");
const gamsatStreakRepository = require("../../repositories/gamsat-repositories/gamsatStreak.repository");
const gamsatTopicRepository = require("../../repositories/gamsat-repositories/gamsatTopic.repository");

class GamsatDashboardService {
    /**
     * Get GAMSAT summary for student dashboard
     */
    async getSummary(studentIdentifier) {
        const [dashStats, streakRecord] = await Promise.all([
            gamsatTestSessionRepository.getStudentDashboardStats(studentIdentifier),
            gamsatStreakRepository.getStreakByStudent(studentIdentifier)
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
     * Get comprehensive GAMSAT Learning Report for MBBS.NET UI
     */
    async getLearningReport(studentIdentifier, { status = null, testType = null, page = 1, limit = 50, startDate = null, endDate = null, section = null, timeframe = null, difficulty = null } = {}) {
        let computedStartDate = startDate;
        if (timeframe && !computedStartDate) {
            const now = new Date();
            if (timeframe === "7d") {
                computedStartDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            } else if (timeframe === "30d") {
                computedStartDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            } else if (timeframe === "90d") {
                computedStartDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            }
        }

        const gamsatPreviousYearService = require("./gamsatPreviousYear.service");
        const gamsatTestService = require("./gamsatTest.service");

        const [summary, history, pyqPapers, builtInTests] = await Promise.all([
            this.getSummary(studentIdentifier),
            gamsatTestSessionRepository.findStudentHistory(studentIdentifier, {
                status,
                testType,
                page: Number(page) || 1,
                limit: Number(limit) || 50,
                startDate: computedStartDate,
                endDate
            }),
            gamsatPreviousYearService.getPapers(studentIdentifier),
            gamsatTestService.getBuiltInTests(studentIdentifier)
        ]);

        const testsTable = (history.items || []).map(s => {
            const isCompleted = s.status === "COMPLETED" || s.status === "Completed";
            const isInProgress = s.status === "IN_PROGRESS" || s.status === "In Progress";

            let action = "START";
            if (isCompleted) action = "RETEST";
            else if (isInProgress) action = "CONTINUE";

            const rawScore = s.result ? s.result.rawScore : null;
            const maxScore = s.total_questions || 137;
            const scoreDisplay = isCompleted ? `${rawScore !== null ? rawScore : 0} / ${maxScore}` : "--";
            const accuracyDisplay = isCompleted && s.result ? `${s.result.accuracy}%` : "--";

            // Calculate actual answered questions count and active time spent
            const answersArray = Array.isArray(s.answers) ? s.answers : [];
            const answeredCount = answersArray.filter(a => a && (a.answer || a.selected_option)).length;
            const activeTimeSpent = answersArray.reduce((acc, a) => acc + (Number(a.time_spent || a.timeSpent) || 0), 0);
            const timeSpentSec = isCompleted && s.result ? (s.result.timeSpent || 0) : activeTimeSpent;

            const answeredQuestions = isCompleted ? maxScore : answeredCount;
            const progressPercent = isCompleted ? 100 : (maxScore > 0 ? Math.round((answeredCount / maxScore) * 100) : 0);

            const dateObj = s.submitted_at || s.started_at || s.createdAt;

            let displayType = s.test_type || "CUSTOM TEST";
            const sNameLower = String(s.test_name || s.name || "").toLowerCase();
            const sIdLower = String(s.test_id || "").toLowerCase();

            if (s.test_type === "PREVIOUS_YEAR" || sNameLower.includes("style") || sIdLower.includes("pyq")) {
                displayType = "PREVIOUS YEAR";
            } else if (
                s.test_type === "BUILT-IN" ||
                s.test_type === "BUILT_IN" ||
                s.test_type === "FULL_TEST" ||
                s.test_type === "SECTIONAL_TEST" ||
                sNameLower.includes("mock") ||
                sNameLower.includes("practice test: section") ||
                sNameLower.includes("section i") ||
                sNameLower.includes("section ii") ||
                sNameLower.includes("section iii") ||
                sIdLower.includes("gamsat_mock") ||
                sIdLower.includes("section1_mock") ||
                sIdLower.includes("section2_mock") ||
                sIdLower.includes("section3_mock")
            ) {
                displayType = "BUILT-IN";
            }

            return {
                id: s.sessionId,
                sessionId: s.sessionId,
                testId: s.test_id || null,
                code: s.test_id || (displayType === "BUILT-IN" ? "GM-GAMSAT_MOCK_1" : "GM-TEST"),
                dateModified: dateObj,
                dateModifiedFormatted: dateObj ? new Date(dateObj).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Available",
                testName: s.test_name || s.name || "GAMSAT Practice Test",
                type: displayType,
                level: s.difficulty || "MIXED",
                difficulty: s.difficulty || "MIXED",
                status: isCompleted ? "COMPLETED" : (isInProgress ? "IN_PROGRESS" : "NOT_STARTED"),
                statusLabel: isCompleted ? "Completed" : (isInProgress ? "In Progress" : "Not Started"),
                isCompleted,
                progress: progressPercent,
                answeredQuestions: answeredQuestions,
                answers: s.answers || [],
                sections: s.sections || [],
                durationMinutes: s.duration_minutes || s.duration || null,
                timeSpent: timeSpentSec,
                timeSpentFormatted: `${Math.floor(timeSpentSec / 60)}m ${timeSpentSec % 60}s`,
                score: scoreDisplay,
                rawScore: rawScore,
                totalQuestions: maxScore,
                accuracy: accuracyDisplay,
                action,
                actionLabel: isCompleted ? "Retest" : (isInProgress ? "Continue" : "Start Test"),
                canReview: isCompleted,
                canRetest: true
            };
        });

        // Combined full test catalogue (PYQ + Built-In) with student's current live status
        const allCatalogueTests = [
            ...pyqPapers.map(p => ({
                id: p.sessionId || p._id || p.id,
                testId: p._id || p.id,
                code: p.code || `GM-PYQ-${p.year || "TEST"}`,
                sessionId: p.latestSessionId || null,
                dateModified: p.dateModified || p.uploadedAt,
                dateModifiedFormatted: p.status === "NOT_STARTED" ? "Available" : (p.dateModified ? new Date(p.dateModified).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Available"),
                testName: p.title || p.name,
                type: "PREVIOUS YEAR",
                level: "MIXED",
                difficulty: "MIXED",
                status: p.status,
                statusLabel: p.statusLabel,
                isCompleted: p.isCompleted,
                progress: p.progress,
                timeSpent: p.timeSpent,
                timeSpentFormatted: p.timeSpentFormatted,
                score: p.score,
                rawScore: p.rawScore,
                totalQuestions: p.questionCount,
                accuracy: p.accuracy,
                action: p.action,
                actionLabel: p.action === "RETEST" ? "Retest" : (p.action === "CONTINUE" ? "Continue" : "Start Test"),
                canReview: p.canReview,
                canRetest: p.canRetest
            })),
            ...builtInTests.map(b => ({
                id: b.sessionId || b.id || b._id,
                testId: b.id || b._id,
                code: b.code || `GM-${String(b.id || "TEST").toUpperCase().replace(/-/g, "_")}`,
                sessionId: b.latestSessionId || null,
                dateModified: b.dateModified,
                dateModifiedFormatted: b.status === "NOT_STARTED" ? "Available" : (b.dateModified ? new Date(b.dateModified).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Available"),
                testName: b.title || b.name,
                type: "BUILT-IN",
                level: b.difficulty || "MIXED",
                difficulty: b.difficulty || "MIXED",
                status: b.status,
                statusLabel: b.statusLabel,
                isCompleted: b.isCompleted,
                progress: b.progress,
                timeSpent: b.timeSpent,
                timeSpentFormatted: b.timeSpentFormatted,
                score: b.score,
                rawScore: b.rawScore,
                totalQuestions: b.total_questions || 137,
                accuracy: b.accuracy,
                action: b.action,
                actionLabel: b.action === "RETEST" ? "Retest" : (b.action === "CONTINUE" ? "Continue" : "Start Test"),
                canReview: b.canReview,
                canRetest: b.canRetest
            }))
        ];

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
            availableTests: allCatalogueTests,
            allTests: allCatalogueTests,
            pagination: {
                page: Number(page) || 1,
                limit: Number(limit) || 50,
                total: history.total,
                totalPages: Math.ceil(history.total / (Number(limit) || 50)) || 1
            }
        };
    }

    /**
     * Get learning report filters supported by the database
     */
    async getLearningReportFilters() {
        const [sections, allTopics] = await Promise.all([
            gamsatTopicRepository.getSections(),
            gamsatTopicRepository.findAllTopics()
        ]);

        return {
            sections: sections.map(s => ({ key: s.key, name: s.name, fullName: s.fullName })),
            topics: allTopics.map(t => ({
                id: t.id,
                name: t.name,
                chapter: t.chapter,
                section: gamsatTopicRepository.mapChapterToSection(t.chapter)
            })),
            difficulties: ["ALL", "Easy", "Medium", "Hard"],
            timeframes: [
                { key: "7d", label: "Last 7 Days" },
                { key: "30d", label: "Last 30 Days" },
                { key: "90d", label: "Last 90 Days" },
                { key: "all", label: "All Time" }
            ]
        };
    }
}

module.exports = new GamsatDashboardService();
