"use strict";

const isatDashboardService = require("../../services/isat-services/isatDashboard.service");

class IsatDashboardController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query.studentId || req.body.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/student/dashboard/isat-summary
     */
    async getSummary(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const summary = await isatDashboardService.getSummary(studentId);
            return res.status(200).json({
                success: true,
                data: summary
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/student/dashboard/isat-learning-report
     */
    async getLearningReport(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { status, testType, page, limit, startDate, endDate } = req.query;

            const report = await isatDashboardService.getLearningReport(studentId, {
                status,
                testType,
                page,
                limit,
                startDate,
                endDate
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
     * GET /api/v1/student/dashboard/isat-learning-report/filters
     */
    async getLearningReportFilters(req, res, next) {
        try {
            const filters = await isatDashboardService.getLearningReportFilters();
            return res.status(200).json({
                success: true,
                data: filters
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new IsatDashboardController();
