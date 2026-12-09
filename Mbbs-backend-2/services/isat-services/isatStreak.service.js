"use strict";

const isatStreakRepository = require("../../repositories/isat-repositories/isatStreak.repository");

class IsatStreakService {
    async getStreak(studentIdentifier) {
        const record = await isatStreakRepository.getStreakByStudent(studentIdentifier);
        return {
            studentId: record.student_id,
            currentStreak: record.currentStreak || 0,
            longestStreak: record.longestStreak || 0,
            lastActivityDate: record.lastActivityDate,
            history: record.history || []
        };
    }

    async recordStreakActivity(studentIdentifier, { activityType = "PRACTICE_TEST", date = null } = {}) {
        const record = await isatStreakRepository.recordActivity(studentIdentifier, { activityType, date });
        return {
            success: true,
            studentId: record.student_id,
            currentStreak: record.currentStreak,
            longestStreak: record.longestStreak,
            lastActivityDate: record.lastActivityDate,
            message: "Streak activity recorded successfully"
        };
    }
}

module.exports = new IsatStreakService();
