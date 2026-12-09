"use strict";

const GamsatTestSession = require("../../models/gamsat-models/GamsatTestSession");

class GamsatTestSessionRepository {
    /**
     * Create a new GAMSAT test session
     */
    async createSession(sessionData) {
        const session = new GamsatTestSession(sessionData);
        return await session.save();
    }

    /**
     * Find active or completed session by sessionId and student identifier (Strict Student Isolation)
     */
    async findSessionByIdAndStudent(sessionId, studentIdentifier) {
        if (!sessionId) return null;
        const idStr = String(studentIdentifier);

        return await GamsatTestSession.findOne({
            sessionId,
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        });
    }

    /**
     * Find session by sessionId only (internal / admin utility)
     */
    async findSessionById(sessionId) {
        if (!sessionId) return null;
        return await GamsatTestSession.findOne({ sessionId });
    }

    /**
     * Autosave / update single answer in active test session
     */
    async updateAutosaveAnswer(sessionId, studentIdentifier, { questionId, answer, timeSpent = 0, isFlagged = false, currentQuestionIndex = null }) {
        const idStr = String(studentIdentifier);
        const qId = Number(questionId);

        const session = await GamsatTestSession.findOne({
            sessionId,
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        });

        if (!session) return null;

        const answers = session.answers || [];
        const existingIdx = answers.findIndex(a => Number(a.questionId || a.question_id) === qId);

        if (existingIdx >= 0) {
            answers[existingIdx].answer = answer !== undefined ? (answer ? String(answer).toUpperCase() : null) : answers[existingIdx].answer;
            answers[existingIdx].selected_option = answers[existingIdx].answer;
            if (timeSpent !== undefined && timeSpent !== null) {
                answers[existingIdx].time_spent = Number(timeSpent);
                answers[existingIdx].timeSpent = Number(timeSpent);
            }
            if (isFlagged !== undefined && isFlagged !== null) {
                answers[existingIdx].is_flagged = Boolean(isFlagged);
                answers[existingIdx].isFlagged = Boolean(isFlagged);
            }
        } else {
            answers.push({
                questionId: qId,
                question_id: qId,
                answer: answer ? String(answer).toUpperCase() : null,
                selected_option: answer ? String(answer).toUpperCase() : null,
                time_spent: Number(timeSpent) || 0,
                timeSpent: Number(timeSpent) || 0,
                is_flagged: Boolean(isFlagged),
                isFlagged: Boolean(isFlagged),
                is_correct: false,
                isCorrect: false
            });
        }

        session.answers = answers;
        if (currentQuestionIndex !== null && currentQuestionIndex !== undefined) {
            session.current_question_index = Number(currentQuestionIndex);
        }

        return await session.save();
    }

    /**
     * Complete and save graded result on test session
     */
    async completeSession(sessionId, studentIdentifier, { result, answers, submittedAt = new Date() }) {
        const idStr = String(studentIdentifier);

        return await GamsatTestSession.findOneAndUpdate(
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
    async findStudentHistory(studentIdentifier, { status = null, testType = null, page = 1, limit = 100, startDate = null, endDate = null } = {}) {
        const idStr = String(studentIdentifier);
        const query = {
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        };

        const normalizedStatus = status ? String(status).toUpperCase().trim() : null;

        if (normalizedStatus && normalizedStatus !== "ALL") {
            if (normalizedStatus === "COMPLETED") {
                query.status = { $in: ["COMPLETED", "Completed"] };
            } else if (normalizedStatus === "IN_PROGRESS") {
                query.status = { $in: ["IN_PROGRESS", "In Progress"] };
            }
            // Any other status value is ignored — return all sessions
        }

        if (testType) {
            query.test_type = new RegExp(`^${testType}$`, "i");
        }

        if (startDate || endDate) {
            query.started_at = {};
            if (startDate) query.started_at.$gte = new Date(startDate);
            if (endDate) query.started_at.$lte = new Date(endDate);
        }

        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            GamsatTestSession.find(query, { questions: 0 })
                .sort({ started_at: -1, createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            GamsatTestSession.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Get student KPI summary metrics for dashboard
     */
    async getStudentDashboardStats(studentIdentifier) {
        const idStr = String(studentIdentifier);
        const match = {
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ],
            status: { $in: ["COMPLETED", "Completed"] },
            "result.rawScore": { $exists: true },
            // Exclude phantom sessions: completed with 0 time AND 0 score (accidentally submitted)
            $nor: [
                { "result.timeSpent": { $lte: 0 }, "result.rawScore": { $lte: 0 } },
                { "result.timeSpent": { $exists: false }, "result.rawScore": { $lte: 0 } }
            ]
        };

        const pipeline = [
            { $match: match },
            {
                $group: {
                    _id: null,
                    totalTests: { $sum: 1 },
                    completedTests: { $sum: 1 },
                    totalPracticeTime: { $sum: "$result.timeSpent" },
                    avgRawScore: { $avg: "$result.rawScore" },
                    avgAccuracy: { $avg: "$result.accuracy" },
                    maxRawScore: { $max: "$result.rawScore" }
                }
            }
        ];

        const stats = await GamsatTestSession.aggregate(pipeline);
        if (!stats || stats.length === 0) {
            const totalAttempts = await GamsatTestSession.countDocuments({
                $or: [
                    { student_id: idStr },
                    { userId: studentIdentifier },
                    { userId: idStr }
                ]
            });
            return {
                totalTests: totalAttempts,
                completedTests: 0,
                totalPracticeTime: 0,
                averageRawScore: 0,
                averageAccuracy: 0,
                bestRawScore: 0
            };
        }

        const s = stats[0];
        return {
            totalTests: s.totalTests,
            completedTests: s.completedTests,
            totalPracticeTime: Math.round(s.totalPracticeTime || 0),
            averageRawScore: Math.round((s.avgRawScore || 0) * 10) / 10,
            averageAccuracy: Math.round((s.avgAccuracy || 0) * 10) / 10,
            bestRawScore: Math.round((s.maxRawScore || 0) * 10) / 10
        };
    }

    /**
     * Get all test sessions for a student without pagination limits
     */
    async findAllStudentSessions(studentIdentifier) {
        if (!studentIdentifier || studentIdentifier === "GUEST_STUDENT") return [];
        const idStr = String(studentIdentifier);
        return await GamsatTestSession.find({
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        }, { questions: 0 })
            .sort({ started_at: -1, createdAt: -1 })
            .lean();
    }
}

module.exports = new GamsatTestSessionRepository();
