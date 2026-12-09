"use strict";

const isatTestService = require("../../services/isat-services/isatTest.service");
const isatTopicService = require("../../services/isat-services/isatTopic.service");
const isatQuestionService = require("../../services/isat-services/isatQuestion.service");

class IsatTestController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query.studentId || req.body.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/isat/test/sections
     */
    async getSections(req, res, next) {
        try {
            const sections = await isatTopicService.getSections();
            return res.status(200).json({
                success: true,
                data: sections
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/isat/test/topics
     */
    async getTopics(req, res, next) {
        try {
            const { section } = req.query;
            const topics = await isatTopicService.getTopics(section);
            return res.status(200).json({
                success: true,
                data: topics
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/isat/test/filters
     */
    async getFilters(req, res, next) {
        try {
            const filters = await isatTopicService.getFilters();
            return res.status(200).json({
                success: true,
                data: filters
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/isat/test/questions
     */
    async getQuestions(req, res, next) {
        try {
            const { section, topicId, topicIds, difficulty, search, page, limit } = req.query;
            const parsedTopicIds = topicIds ? (Array.isArray(topicIds) ? topicIds : String(topicIds).split(",")) : null;

            const result = await isatQuestionService.discoverQuestions(
                { section, topicId, topicIds: parsedTopicIds, difficulty, search },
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
     * POST /api/v1/isat/test/custom/save
     */
    async saveCustomTest(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { name, sections, topicIds, questionCount, difficulty, durationMinutes } = req.body || {};

            const savedConfig = await isatTestService.saveCustomTest(studentId, {
                name,
                sections,
                topicIds,
                questionCount,
                difficulty,
                durationMinutes
            });

            return res.status(201).json({
                success: true,
                message: "Custom test configuration validated and created successfully",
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
     * POST /api/v1/isat/test/start
     */
    async startTest(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { testType, testId, name, sections, topicIds, questionCount, difficulty, durationMinutes } = req.body || {};

            const session = await isatTestService.startTest(studentId, {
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
                message: "ISAT Test Session started successfully",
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
     * GET /api/v1/isat/test/sessions/:sessionId
     */
    async getSession(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;

            const session = await isatTestService.getActiveSession(sessionId, studentId);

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
     * PATCH /api/v1/isat/test/sessions/:sessionId
     */
    async autosave(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;
            const { questionId, answer, selected_option, timeSpent, time_spent, isFlagged, is_flagged, currentQuestionIndex } = req.body || {};

            const result = await isatTestService.autosave(sessionId, studentId, {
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
     * POST /api/v1/isat/test/submit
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

            const result = await isatTestService.submitTest(targetSessionId, studentId, { answers });

            return res.status(200).json({
                success: true,
                message: "Test submitted and graded successfully",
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
     * GET /api/v1/isat/test/sessions/:sessionId/result
     */
    async getResult(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;

            const result = await isatTestService.getTestResult(sessionId, studentId);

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
     * GET /api/v1/isat/test/history
     */
    async getHistory(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { status, testType, page, limit, startDate, endDate } = req.query;

            const result = await isatTestService.getTestHistory(studentId, {
                status,
                testType,
                page,
                limit,
                startDate,
                endDate
            });

            return res.status(200).json({
                success: true,
                data: result.items,
                pagination: {
                    page: Number(page) || 1,
                    limit: Number(limit) || 20,
                    total: result.total,
                    totalPages: Math.ceil(result.total / (Number(limit) || 20)) || 1
                }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/isat/tests/builtin
     */
    async getBuiltInTests(req, res, next) {
        try {
            const tests = await isatTestService.getBuiltInTests();
            return res.status(200).json({
                success: true,
                data: tests
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new IsatTestController();
