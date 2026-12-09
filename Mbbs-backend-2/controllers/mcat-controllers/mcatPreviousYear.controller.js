"use strict";

const mcatPreviousYearService = require("../../services/mcat-services/mcatPreviousYear.service");

class McatPreviousYearController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query?.studentId || req.body?.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/mcat/previous-year-tests
     */
    async getPapers(req, res, next) {
        try {
            const papers = await mcatPreviousYearService.getPapers();
            return res.status(200).json({
                success: true,
                data: papers
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/mcat/previous-year-tests/:paperId
     */
    async getPaperById(req, res, next) {
        try {
            const { paperId } = req.params;
            const paper = await mcatPreviousYearService.getPaperById(paperId);
            return res.status(200).json({
                success: true,
                data: paper
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "PAPER_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/mcat/previous-year-tests/:paperId/start
     */
    async startPaper(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { paperId } = req.params;

            const session = await mcatPreviousYearService.startPaperTest(paperId, studentId);

            return res.status(201).json({
                success: true,
                message: "MCAT Practice Paper Session started successfully",
                data: session
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "START_PAPER_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/v1/mcat/previous-year-tests/submit
     */
    async submitPaper(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { sessionId, answers } = req.body || {};

            if (!sessionId) {
                return res.status(400).json({
                    success: false,
                    error: {
                        code: "MISSING_SESSION_ID",
                        message: "sessionId is required."
                    }
                });
            }

            const result = await mcatPreviousYearService.submitPaperTest(sessionId, studentId, { answers });

            return res.status(200).json({
                success: true,
                message: "MCAT Practice Paper submitted and graded successfully",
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
}

module.exports = new McatPreviousYearController();
