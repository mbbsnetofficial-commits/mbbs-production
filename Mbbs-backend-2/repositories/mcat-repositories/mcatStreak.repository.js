"use strict";

const McatStreak = require("../../models/mcat-models/McatStreak");

class McatStreakRepository {
    _normalizeDate(d = new Date()) {
        const dateObj = typeof d === "string" ? new Date(d) : d;
        return dateObj.toISOString().split("T")[0];
    }

    _getDiffDays(dateStr1, dateStr2) {
        const d1 = new Date(dateStr1);
        const d2 = new Date(dateStr2);
        const diffTime = Math.abs(d2.getTime() - d1.getTime());
        return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    }

    /**
     * Get or create student streak record
     */
    async getOrCreateStreak(studentIdentifier) {
        const idStr = String(studentIdentifier);
        let streak = await McatStreak.findOne({
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        });

        if (!streak) {
            streak = await McatStreak.create({
                student_id: idStr,
                userId: studentIdentifier,
                currentStreak: 0,
                longestStreak: 0,
                lastActivityDate: null,
                history: []
            });
        }
        return streak;
    }

    /**
     * Record student practice activity & recalculate consecutive daily streak
     */
    async recordActivity(studentIdentifier, { activityType = "PRACTICE_TEST", questionsAttempted = 0, durationMinutes = 0 } = {}) {
        const streak = await this.getOrCreateStreak(studentIdentifier);
        const todayStr = this._normalizeDate(new Date());

        const lastDateStr = streak.lastActivityDate ? this._normalizeDate(new Date(streak.lastActivityDate)) : null;

        if (!lastDateStr) {
            streak.currentStreak = 1;
        } else if (lastDateStr === todayStr) {
            // Already practiced today, keep current streak
            if (streak.currentStreak === 0) streak.currentStreak = 1;
        } else {
            const diffDays = this._getDiffDays(lastDateStr, todayStr);
            if (diffDays === 1) {
                // Consecutive day
                streak.currentStreak += 1;
            } else {
                // Streak broken, reset to 1
                streak.currentStreak = 1;
            }
        }

        if (streak.currentStreak > (streak.longestStreak || 0)) {
            streak.longestStreak = streak.currentStreak;
        }

        streak.lastActivityDate = todayStr;
        streak.history.push({
            date: todayStr,
            activityType,
            questionsAttempted: Number(questionsAttempted) || 0,
            durationMinutes: Number(durationMinutes) || 0,
            timestamp: new Date()
        });

        await streak.save();
        return streak;
    }
}

module.exports = new McatStreakRepository();
