"use strict";

const mcatTopicService = require("../../services/mcat-services/mcatTopic.service");
const mcatQuestionService = require("../../services/mcat-services/mcatQuestion.service");
const mcatTestService = require("../../services/mcat-services/mcatTest.service");

class McatTestController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query?.studentId || req.body?.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/mcat/test/sections
     */
    async getSections(req, res, next) {
        try {
            const sections = await mcatTopicService.getSections();
            return res.status(200).json({
                success: true,
                data: sections
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/mcat/test/topics
     */
    async getTopics(req, res, next) {
        try {
            const { section } = req.query;
            const topics = await mcatTopicService.getTopics(section);
            return res.status(200).json({
                success: true,
                data: topics
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/mcat/test/filters
     */
    async getFilters(req, res, next) {
        try {
            const filters = await mcatTopicService.getFilters();
            return res.status(200).json({
                success: true,
                data: filters
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/mcat/test/questions
     */
    async getQuestions(req, res, next) {
        try {
            const { section, topicId, topicIds, difficulty, questionType, search, page, limit } = req.query;
            const parsedTopicIds = topicIds ? (Array.isArray(topicIds) ? topicIds : String(topicIds).split(",")) : [];

            const result = await mcatQuestionService.discoverQuestions(
                {
                    section,
                    topicId,
                    topicIds: parsedTopicIds,
                    difficulty,
                    questionType,
                    search
                },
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
     * GET /api/v1/mcat/test/builtin
     */
    async getBuiltInTests(req, res, next) {
        try {
            const tests = await mcatTestService.getBuiltInTests();
            return res.status(200).json({
                success: true,
                data: tests
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/mcat/test/custom/save
     */
    async saveCustomTest(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { name, sections, topicIds, questionCount, difficulty, durationMinutes } = req.body || {};

            const savedConfig = await mcatTestService.saveCustomTest(studentId, {
                name,
                sections,
                topicIds,
                questionCount,
                difficulty,
                durationMinutes
            });

            return res.status(201).json({
                success: true,
                message: "MCAT custom test configuration validated and created successfully",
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
     * POST /api/v1/mcat/test/start
     */
    async startTest(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { testType, testId, name, sections, topicIds, questionCount, difficulty, durationMinutes } = req.body || {};

            const session = await mcatTestService.startTest(studentId, {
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
                message: "MCAT Test Session started successfully",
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
     * GET /api/v1/mcat/test/sessions/:sessionId
     */
    async getSession(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;

            const session = await mcatTestService.getActiveSession(sessionId, studentId);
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
     * PATCH /api/v1/mcat/test/sessions/:sessionId
     */
    async autosave(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;
            const { questionId, answer, timeSpent, isFlagged, currentQuestionIndex } = req.body || {};

            const result = await mcatTestService.autosave(sessionId, studentId, {
                questionId,
                answer,
                timeSpent,
                isFlagged,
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
     * POST /api/v1/mcat/test/submit
     */
    async submitTest(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId, answers } = req.body || {};

            if (!sessionId) {
                return res.status(400).json({
                    success: false,
                    error: {
                        code: "MISSING_SESSION_ID",
                        message: "sessionId is required in submission body."
                    }
                });
            }

            const result = await mcatTestService.submitTest(sessionId, studentId, { answers });

            return res.status(200).json({
                success: true,
                message: "MCAT test submitted and graded successfully",
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "SUBMIT_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * GET /api/v1/mcat/test/sessions/:sessionId/result
     */
    async getResult(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId } = req.params;

            const result = await mcatTestService.getTestResult(sessionId, studentId);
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
     * GET /api/v1/mcat/test/history
     */
    async getHistory(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { status, testType, page, limit, startDate, endDate } = req.query;

            const history = await mcatTestService.getTestHistory(studentId, {
                status,
                testType,
                page,
                limit,
                startDate,
                endDate
            });

            return res.status(200).json({
                success: true,
                data: history.items,
                pagination: history.pagination
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new McatTestController();
