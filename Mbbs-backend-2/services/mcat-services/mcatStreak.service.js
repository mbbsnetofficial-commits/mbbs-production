"use strict";

const mcatStreakRepository = require("../../repositories/mcat-repositories/mcatStreak.repository");

class McatStreakService {
    /**
     * Get student's current streak
     */
    async getStreak(studentIdentifier) {
        return await mcatStreakRepository.getOrCreateStreak(studentIdentifier);
    }

    /**
     * Record daily activity
     */
    async recordStreakActivity(studentIdentifier, { activityType = "PRACTICE_TEST", questionsAttempted = 0, durationMinutes = 0 } = {}) {
        const streak = await mcatStreakRepository.recordActivity(studentIdentifier, {
            activityType,
            questionsAttempted,
            durationMinutes
        });

        return {
            success: true,
            currentStreak: streak.currentStreak,
            longestStreak: streak.longestStreak,
            lastActivityDate: streak.lastActivityDate
        };
    }
}

module.exports = new McatStreakService();
