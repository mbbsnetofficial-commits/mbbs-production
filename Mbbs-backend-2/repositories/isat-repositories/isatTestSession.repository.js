"use strict";

const IsatTestSession = require("../../models/isat-models/IsatTestSession");

class IsatTestSessionRepository {
    /**
     * Create a new test session
     */
    async createSession(sessionData) {
        return await IsatTestSession.create(sessionData);
    }

    /**
     * Find session by sessionId and student ownership
     */
    async findSessionByIdAndStudent(sessionId, studentIdentifier) {
        if (!sessionId) return null;
        
        const query = { sessionId };
        if (studentIdentifier) {
            query.$or = [
                { student_id: String(studentIdentifier) },
                { userId: studentIdentifier },
                { userId: String(studentIdentifier) }
            ];
        }

        return await IsatTestSession.findOne(query).lean();
    }

    /**
     * Update autosave answer in active session
     */
    async updateAutosaveAnswer(sessionId, studentIdentifier, { questionId, answer, timeSpent = 0, isFlagged = false, currentQuestionIndex = null }) {
        const session = await IsatTestSession.findOne({
            sessionId,
            $or: [
                { student_id: String(studentIdentifier) },
                { userId: studentIdentifier },
                { userId: String(studentIdentifier) }
            ],
            status: { $in: ["IN_PROGRESS", "In Progress"] }
        });

        if (!session) return null;

        const qId = Number(questionId);
        
        // Find existing answer index
        const existingIdx = session.answers.findIndex(a => Number(a.questionId || a.question_id) === qId);

        // Find question to verify correctness for autosave record (not exposed to client)
        const matchedQuestion = session.questions.find(q => Number(q.id || q.question_id) === qId);
        const isCorrect = matchedQuestion && answer ? String(matchedQuestion.correct_answer).toUpperCase() === String(answer).toUpperCase() : false;

        const answerObj = {
            questionId: qId,
            question_id: qId,
            selected_option: answer ? String(answer).toUpperCase() : null,
            answer: answer ? String(answer).toUpperCase() : null,
            is_correct: isCorrect,
            isCorrect: isCorrect,
            is_flagged: Boolean(isFlagged),
            isFlagged: Boolean(isFlagged),
            time_spent: Number(timeSpent) || 0,
            timeSpent: Number(timeSpent) || 0
        };

        if (existingIdx >= 0) {
            session.answers[existingIdx] = answerObj;
        } else {
            session.answers.push(answerObj);
        }

        if (currentQuestionIndex !== null && currentQuestionIndex !== undefined) {
            session.current_question_index = Number(currentQuestionIndex);
        }

        session.markModified("answers");
        await session.save();

        return session.toObject();
    }

    /**
     * Submit and complete test session
     */
    async submitSession(sessionId, studentIdentifier, { answers, result, submittedAt = new Date() }) {
        const session = await IsatTestSession.findOne({
            sessionId,
            $or: [
                { student_id: String(studentIdentifier) },
                { userId: studentIdentifier },
                { userId: String(studentIdentifier) }
            ],
            status: { $in: ["IN_PROGRESS", "In Progress"] }
        });

        if (!session) return null;

        if (answers && Array.isArray(answers)) {
            session.answers = answers;
        }

        session.status = "COMPLETED";
        session.submitted_at = submittedAt;
        session.result = result;

        session.markModified("answers");
        session.markModified("result");
        await session.save();

        return session.toObject();
    }

    /**
     * Find student test history with pagination and filters
     */
    async findStudentHistory(studentIdentifier, { status = null, testType = null, page = 1, limit = 20, startDate = null, endDate = null } = {}) {
        const query = {
            $or: [
                { student_id: String(studentIdentifier) },
                { userId: studentIdentifier },
                { userId: String(studentIdentifier) }
            ]
        };

        if (status) {
            if (status.toUpperCase() === "COMPLETED") {
                query.status = { $in: ["COMPLETED", "Completed"] };
            } else if (status.toUpperCase() === "IN_PROGRESS") {
                query.status = { $in: ["IN_PROGRESS", "In Progress"] };
            } else {
                query.status = status;
            }
        }

        if (testType) {
            query.test_type = testType;
        }

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            IsatTestSession.find(query, {
                sessionId: 1,
                test_name: 1,
                name: 1,
                test_type: 1,
                difficulty: 1,
                total_questions: 1,
                duration_minutes: 1,
                status: 1,
                started_at: 1,
                submitted_at: 1,
                createdAt: 1,
                result: 1
            })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            IsatTestSession.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Get leaderboard for ISAT practice test attempts
     */
    async getLeaderboard({ testId = null, limit = 50 } = {}) {
        const match = {
            status: { $in: ["COMPLETED", "Completed"] },
            "result.rawScore": { $exists: true }
        };

        if (testId) {
            match.$or = [{ test_id: testId }, { test_name: testId }, { sessionId: testId }];
        }

        const pipeline = [
            { $match: match },
            {
                $group: {
                    _id: "$student_id",
                    student_id: { $first: "$student_id" },
                    testsCompleted: { $sum: 1 },
                    bestRawScore: { $max: "$result.rawScore" },
                    avgRawScore: { $avg: "$result.rawScore" },
                    avgAccuracy: { $avg: "$result.accuracy" },
                    totalPracticeTime: { $sum: "$result.timeSpent" },
                    lastTestDate: { $max: "$submitted_at" }
                }
            },
            {
                $project: {
                    _id: 0,
                    student_id: 1,
                    testsCompleted: 1,
                    bestRawScore: { $round: ["$bestRawScore", 1] },
                    avgRawScore: { $round: ["$avgRawScore", 1] },
                    avgAccuracy: { $round: ["$avgAccuracy", 1] },
                    totalPracticeTime: 1,
                    lastTestDate: 1
                }
            },
            { $sort: { bestRawScore: -1, avgAccuracy: -1, testsCompleted: -1 } },
            { $limit: Number(limit) }
        ];

        return await IsatTestSession.aggregate(pipeline);
    }

    /**
     * Get single student rank and leaderboard stats
     */
    async getStudentLeaderboardStats(studentIdentifier) {
        const allRanks = await this.getLeaderboard({ limit: 1000 });
        const idStr = String(studentIdentifier);
        const index = allRanks.findIndex(r => String(r.student_id) === idStr);

        if (index === -1) {
            return {
                rank: null,
                totalParticipants: allRanks.length,
                stats: null
            };
        }

        return {
            rank: index + 1,
            totalParticipants: allRanks.length,
            stats: allRanks[index]
        };
    }

    /**
     * Get aggregate dashboard stats for student
     */
    async getStudentDashboardStats(studentIdentifier) {
        const sessions = await IsatTestSession.find({
            $or: [
                { student_id: String(studentIdentifier) },
                { userId: studentIdentifier },
                { userId: String(studentIdentifier) }
            ]
        }).lean();

        const totalTests = sessions.length;
        const completedSessions = sessions.filter(s => s.status === "COMPLETED" || s.status === "Completed");
        const completedTests = completedSessions.length;

        let totalPracticeTime = 0;
        let sumRawScore = 0;
        let sumAccuracy = 0;

        for (const s of completedSessions) {
            if (s.result) {
                totalPracticeTime += Number(s.result.timeSpent || 0);
                sumRawScore += Number(s.result.rawScore || 0);
                sumAccuracy += Number(s.result.accuracy || 0);
            }
        }

        const averageRawScore = completedTests > 0 ? Math.round((sumRawScore / completedTests) * 10) / 10 : 0;
        const averageAccuracy = completedTests > 0 ? Math.round((sumAccuracy / completedTests) * 10) / 10 : 0;

        return {
            totalTests,
            completedTests,
            totalPracticeTime,
            averageRawScore,
            averageAccuracy
        };
    }
}

module.exports = new IsatTestSessionRepository();
