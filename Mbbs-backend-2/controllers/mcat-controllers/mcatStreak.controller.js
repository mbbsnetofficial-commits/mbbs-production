"use strict";

const mcatStreakService = require("../../services/mcat-services/mcatStreak.service");

class McatStreakController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query?.studentId || req.body?.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/mcat/streaks
     */
    async getStreak(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const streak = await mcatStreakService.getStreak(studentId);
            return res.status(200).json({
                success: true,
                data: streak
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/mcat/streaks/record
     */
    async recordActivity(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { activityType, questionsAttempted, durationMinutes } = req.body || {};

            const result = await mcatStreakService.recordStreakActivity(studentId, {
                activityType,
                questionsAttempted,
                durationMinutes
            });

            return res.status(200).json({
                success: true,
                message: "MCAT Practice activity recorded successfully",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new McatStreakController();
