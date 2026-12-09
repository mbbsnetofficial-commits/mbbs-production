"use strict";

const gamsatTestService = require("../../services/gamsat-services/gamsatTest.service");
const gamsatTopicService = require("../../services/gamsat-services/gamsatTopic.service");
const gamsatQuestionService = require("../../services/gamsat-services/gamsatQuestion.service");

class GamsatTestController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query?.studentId || req.body?.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/gamsat/test/sections
     */
    async getSections(req, res, next) {
        try {
            const sections = await gamsatTopicService.getSections();
            return res.status(200).json({
                success: true,
                data: sections
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/gamsat/test/topics
     */
    async getTopics(req, res, next) {
        try {
            const { section } = req.query;
            const topics = await gamsatTopicService.getTopics(section);
            return res.status(200).json({
                success: true,
                data: topics
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/gamsat/test/filters
     */
    async getFilters(req, res, next) {
        try {
            const filters = await gamsatTopicService.getFilters();
            return res.status(200).json({
                success: true,
                data: filters
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/gamsat/test/questions
     */
    async getQuestions(req, res, next) {
        try {
            const { section, topicId, topicIds, difficulty, questionType, search, page, limit } = req.query;
            const parsedTopicIds = topicIds ? (Array.isArray(topicIds) ? topicIds : String(topicIds).split(",")) : null;

            const result = await gamsatQuestionService.discoverQuestions(
                { section, topicId, topicIds: parsedTopicIds, difficulty, questionType, search },
                { page, limit }
            );

            return res.status(200).json({
                success: true,
                data: result.items,
                pagination: result.pagination
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/gamsat/test/custom/save & /api/v1/gamsat/custom/save
     */
    async saveCustomTest(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const body = req.body || {};
            const name = body.name || body.testName || body.title || "GAMSAT Custom Practice Test";
            const sections = body.sections || (body.section ? [body.section] : (body.sectionKey ? [body.sectionKey] : []));
            const topicIds = body.topicIds || body.topic_ids || body.topics || body.selectedTopics || [];
            const questionCount = body.questionCount || body.totalQuestions || body.numberOfQuestions || body.count || body.numQuestions || 25;
            const difficulty = body.difficulty || body.difficultyLevel || "MIXED";
            const durationMinutes = body.durationMinutes || body.duration || body.timeLimit || body.timeLimitMinutes || null;

            const savedConfig = await gamsatTestService.saveCustomTest(studentId, {
                name,
                sections,
                topicIds,
                questionCount,
                difficulty,
                durationMinutes
            });

            return res.status(201).json({
                success: true,
                message: "GAMSAT custom test configuration validated and created successfully",
                data: savedConfig
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "VALIDATION_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/gamsat/test/start & /api/v1/gamsat/start
     */
    async startTest(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const body = req.body || {};
            const rawTestType = body.testType || body.test_type || body.type || (body.isCustom || body.is_custom ? "CUSTOM_TEST" : "PRACTICE_TEST");
            let testType = rawTestType;
            const upperType = String(rawTestType || "").trim().toUpperCase();
            if (upperType === "CUSTOM" || upperType === "CUSTOM_TEST") {
                testType = "CUSTOM_TEST";
            } else if (upperType === "BUILTIN" || upperType === "BUILT_IN" || upperType === "BUILT-IN") {
                testType = "BUILT-IN";
            }
            // Accept both camelCase and snake_case — frontend sends snake_case for built-in tests
            const testId = body.testId || body.test_id || body.builtin_test_id || body.customTestId || body.id;
            const name = body.name || body.testName || body.test_name || body.title;
            const sections = body.sections || (body.section ? [body.section] : (body.sectionKey ? [body.sectionKey] : []));
            const topicIds = body.topicIds || body.topic_ids || body.topics || body.selectedTopics || [];
            const questionCount = body.questionCount || body.totalQuestions || body.total_questions || body.numberOfQuestions || body.count || body.numQuestions || null;
            const difficulty = body.difficulty || body.difficultyLevel || "MIXED";
            const durationMinutes = body.durationMinutes || body.duration_minutes || body.duration || body.timeLimit || body.timeLimitMinutes || null;

            const session = await gamsatTestService.startTest(studentId, {
                testType,
                testId,
                name,
                sections,
                topicIds,
                questionCount,
                difficulty,
                durationMinutes
            });

            return res.status(201).json({
                success: true,
                message: "GAMSAT Test Session started successfully",
                data: session
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "START_TEST_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * GET /api/v1/gamsat/test/sessions/:sessionId
     */
    async getSession(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;

            const session = await gamsatTestService.getActiveSession(sessionId, studentId);

            return res.status(200).json({
                success: true,
                data: session
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "SESSION_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * PATCH /api/v1/gamsat/test/sessions/:sessionId
     */
    async autosave(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;
            const { questionId, answer, selected_option, timeSpent, time_spent, isFlagged, is_flagged, currentQuestionIndex } = req.body || {};

            const result = await gamsatTestService.autosave(sessionId, studentId, {
                questionId: questionId || req.body.id,
                answer: answer !== undefined ? answer : selected_option,
                timeSpent: timeSpent !== undefined ? timeSpent : time_spent,
                isFlagged: isFlagged !== undefined ? isFlagged : is_flagged,
                currentQuestionIndex
            });

            return res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "AUTOSAVE_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/gamsat/test/submit
     */
    async submitTest(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId, answers } = req.body || {};

            const targetSessionId = sessionId || req.params.sessionId;
            if (!targetSessionId) {
                return res.status(400).json({
                    success: false,
                    error: {
                        code: "MISSING_SESSION_ID",
                        message: "sessionId is required."
                    }
                });
            }

            const result = await gamsatTestService.submitTest(targetSessionId, studentId, { answers });

            return res.status(200).json({
                success: true,
                message: "GAMSAT test submitted and graded successfully",
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "SUBMISSION_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * GET /api/v1/gamsat/test/sessions/:sessionId/result
     */
    async getResult(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;

            const result = await gamsatTestService.getTestResult(sessionId, studentId);

            return res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "RESULT_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * GET /api/v1/gamsat/test/history
     */
    async getHistory(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { status, testType, page, limit, startDate, endDate } = req.query;

            const targetLimit = limit ? Number(limit) : 100;
            const result = await gamsatTestService.getTestHistory(studentId, {
                status,
                testType,
                page,
                limit: targetLimit,
                startDate,
                endDate
            });

            return res.status(200).json({
                success: true,
                data: result.items,
                pagination: {
                    page: Number(page) || 1,
                    limit: targetLimit,
                    total: result.total,
                    totalPages: Math.ceil(result.total / targetLimit) || 1
                }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/gamsat/tests/builtin
     */
    async getBuiltInTests(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const tests = await gamsatTestService.getBuiltInTests(studentId);
            return res.status(200).json({
                success: true,
                data: tests
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new GamsatTestController();
