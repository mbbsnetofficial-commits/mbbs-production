"use strict";

const McatTestSession = require("../../models/mcat-models/McatTestSession");

class McatTestSessionRepository {
    /**
     * Create a new test session record
     */
    async createSession(sessionData) {
        return await McatTestSession.create(sessionData);
    }

    /**
     * Find session by sessionId and student identifier (Strict isolation)
     */
    async findSessionById(sessionId, studentIdentifier) {
        if (!sessionId) return null;
        const idStr = String(studentIdentifier);

        return await McatTestSession.findOne({
            sessionId,
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        });
    }

    /**
     * Find session by sessionId only (internal admin or verification)
     */
    async findSessionByOnlyId(sessionId) {
        return await McatTestSession.findOne({ sessionId });
    }

    /**
     * Autosave a single question answer in a live session
     */
    async updateAutosaveAnswer(sessionId, studentIdentifier, { questionId, answer, timeSpent = 0, isFlagged = false, currentQuestionIndex = 0 }) {
        const idStr = String(studentIdentifier);
        const session = await McatTestSession.findOne({
            sessionId,
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        });

        if (!session) return null;

        const qIdNum = Number(questionId);
        const existingIdx = session.answers.findIndex(a => a.questionId === qIdNum);

        if (existingIdx >= 0) {
            if (answer !== undefined) session.answers[existingIdx].selected_option = answer;
            if (timeSpent !== undefined) session.answers[existingIdx].time_spent_seconds = Number(timeSpent) || 0;
            if (isFlagged !== undefined) session.answers[existingIdx].is_flagged = Boolean(isFlagged);
            session.answers[existingIdx].answered_at = new Date();
        } else {
            session.answers.push({
                questionId: qIdNum,
                selected_option: answer || null,
                is_flagged: Boolean(isFlagged),
                time_spent_seconds: Number(timeSpent) || 0,
                answered_at: new Date()
            });
        }

        if (currentQuestionIndex !== undefined) {
            session.current_question_index = Number(currentQuestionIndex) || 0;
        }

        await session.save();
        return session;
    }

    /**
     * Complete and grade session
     */
    async completeSession(sessionId, studentIdentifier, { submittedAt = new Date(), answers = [], result = {} }) {
        const idStr = String(studentIdentifier);
        return await McatTestSession.findOneAndUpdate(
            {
                sessionId,
                $or: [
                    { student_id: idStr },
                    { userId: studentIdentifier },
                    { userId: idStr }
                ]
            },
            {
                $set: {
                    status: "COMPLETED",
                    submitted_at: submittedAt,
                    answers,
                    result
                }
            },
            { returnDocument: "after" }
        );
    }

    /**
     * Get student test history with pagination and filters
     */
    async findStudentHistory(studentIdentifier, { status = null, testType = null, page = 1, limit = 20, startDate = null, endDate = null } = {}) {
        const idStr = String(studentIdentifier);
        const query = {
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        };

        if (status) {
            query.status = status.toUpperCase();
        }
        if (testType) {
            query.test_type = testType.toUpperCase();
        }
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [items, total] = await Promise.all([
            McatTestSession.find(query, {
                sessionId: 1,
                test_name: 1,
                test_type: 1,
                total_questions: 1,
                duration_minutes: 1,
                status: 1,
                started_at: 1,
                submitted_at: 1,
                result: 1,
                createdAt: 1
            })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            McatTestSession.countDocuments(query)
        ]);

        return {
            items,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                totalPages: Math.ceil(total / limitNum) || 1
            }
        };
    }

    /**
     * Aggregate Dashboard Summary KPIs for an individual student
     */
    async aggregateStudentSummary(studentIdentifier) {
        const idStr = String(studentIdentifier);
        const completedTests = await McatTestSession.find({
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ],
            status: "COMPLETED"
        }).lean();

        if (!completedTests || completedTests.length === 0) {
            return {
                totalPracticeTime: 0,
                averageRawScore: 0,
                completedTests: 0,
                totalTests: 0,
                averageAccuracy: 0,
                totalQuestionsAttempted: 0,
                totalQuestionsCorrect: 0
            };
        }

        let totalPracticeTime = 0;
        let totalScore = 0;
        let totalAccuracy = 0;
        let totalQuestionsAttempted = 0;
        let totalQuestionsCorrect = 0;

        for (const test of completedTests) {
            const res = test.result || {};
            totalPracticeTime += res.timeSpent || (test.duration_minutes * 60) || 0;
            totalScore += res.rawScore || 0;
            totalAccuracy += res.accuracy || 0;
            totalQuestionsAttempted += res.attempted || 0;
            totalQuestionsCorrect += res.correct || 0;
        }

        return {
            totalPracticeTime,
            averageRawScore: parseFloat((totalScore / completedTests.length).toFixed(1)),
            completedTests: completedTests.length,
            totalTests: completedTests.length,
            averageAccuracy: parseFloat((totalAccuracy / completedTests.length).toFixed(1)),
            totalQuestionsAttempted,
            totalQuestionsCorrect
        };
    }
}

module.exports = new McatTestSessionRepository();
