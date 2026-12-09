"use strict";

const gamsatDashboardService = require("../../services/gamsat-services/gamsatDashboard.service");

class GamsatDashboardController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query?.studentId || req.body?.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/student/dashboard/gamsat-summary
     */
    async getSummary(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const summary = await gamsatDashboardService.getSummary(studentId);
            return res.status(200).json({
                success: true,
                data: summary
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/student/dashboard/gamsat-learning-report
     */
    async getLearningReport(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { status, testType, page, limit, startDate, endDate, section, timeframe, difficulty } = req.query;

            const report = await gamsatDashboardService.getLearningReport(studentId, {
                status,
                testType,
                page,
                limit,
                startDate,
                endDate,
                section,
                timeframe,
                difficulty
            });

            return res.status(200).json({
                success: true,
                data: report
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/student/dashboard/gamsat-learning-report/filters
     */
    async getLearningReportFilters(req, res, next) {
        try {
            const filters = await gamsatDashboardService.getLearningReportFilters();
            return res.status(200).json({
                success: true,
                data: filters
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new GamsatDashboardController();
