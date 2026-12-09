"use strict";

const gamsatStreakRepository = require("../../repositories/gamsat-repositories/gamsatStreak.repository");

class GamsatStreakService {
    /**
     * Get student streak data
     */
    async getStreak(studentIdentifier) {
        return await gamsatStreakRepository.getStreakByStudent(studentIdentifier);
    }

    /**
     * Record daily student activity (e.g. after test submission or practice)
     */
    async recordStreakActivity(studentIdentifier, { activityType = "PRACTICE_TEST", questionsAttempted = 0, durationMinutes = 0 } = {}) {
        const updated = await gamsatStreakRepository.recordActivity(studentIdentifier, {
            activityType,
            questionsAttempted,
            durationMinutes
        });

        return {
            success: true,
            currentStreak: updated.currentStreak,
            longestStreak: updated.longestStreak,
            lastActivityDate: updated.lastActivityDate
        };
    }
}

module.exports = new GamsatStreakService();
