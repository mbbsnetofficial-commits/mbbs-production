"use strict";

const gamsatStreakService = require("../../services/gamsat-services/gamsatStreak.service");

class GamsatStreakController {
    _getStudentIdentifier(req) {
        return req.user?.student_id || req.user?.id || req.query?.studentId || req.body?.studentId || "GUEST_STUDENT";
    }

    /**
     * GET /api/v1/gamsat/streaks
     */
    async getStreak(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const streak = await gamsatStreakService.getStreak(studentId);
            return res.status(200).json({
                success: true,
                data: streak
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/gamsat/streaks/record
     */
    async recordActivity(req, res, next) {
        try {
            const studentId = this._getStudentIdentifier(req);
            const { activityType, questionsAttempted, durationMinutes } = req.body || {};

            const result = await gamsatStreakService.recordStreakActivity(studentId, {
                activityType,
                questionsAttempted,
                durationMinutes
            });

            return res.status(200).json({
                success: true,
                message: "GAMSAT Practice activity recorded successfully",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new GamsatStreakController();
