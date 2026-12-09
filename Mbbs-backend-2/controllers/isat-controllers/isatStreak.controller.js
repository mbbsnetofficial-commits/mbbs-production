"use strict";

const isatStreakService = require("../../services/isat-services/isatStreak.service");

class IsatStreakController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query.studentId || req.body.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/isat/streaks
     */
    async getStreak(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const streak = await isatStreakService.getStreak(studentId);
            return res.status(200).json({
                success: true,
                data: streak
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/isat/streaks/record
     */
    async recordActivity(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { activityType, date } = req.body || {};

            const result = await isatStreakService.recordStreakActivity(studentId, { activityType, date });
            return res.status(200).json({
                success: true,
                message: result.message,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new IsatStreakController();
