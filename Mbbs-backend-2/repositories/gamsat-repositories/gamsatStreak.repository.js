"use strict";

const GamsatStreak = require("../../models/gamsat-models/GamsatStreak");

class GamsatStreakRepository {
    /**
     * Get streak record for student
     */
    async getStreakByStudent(studentIdentifier) {
        let record = await GamsatStreak.findOne({
            $or: [
                { student_id: String(studentIdentifier) },
                { userId: studentIdentifier },
                { userId: String(studentIdentifier) }
            ]
        }).lean();

        if (!record) {
            return {
                student_id: String(studentIdentifier),
                currentStreak: 0,
                longestStreak: 0,
                lastActivityDate: null,
                history: []
            };
        }

        return record;
    }

    /**
     * Record new activity and update consecutive streak
     */
    async recordActivity(studentIdentifier, { activityType = "PRACTICE_TEST", questionsAttempted = 0, durationMinutes = 0, date = null } = {}) {
        const idStr = String(studentIdentifier);
        const todayStr = date || new Date().toISOString().split("T")[0]; // YYYY-MM-DD

        let streakDoc = await GamsatStreak.findOne({
            $or: [
                { student_id: idStr },
                { userId: studentIdentifier },
                { userId: idStr }
            ]
        });

        if (!streakDoc) {
            streakDoc = new GamsatStreak({
                student_id: idStr,
                userId: studentIdentifier,
                currentStreak: 1,
                longestStreak: 1,
                lastActivityDate: todayStr,
                history: [{ date: todayStr, activityType, questionsAttempted, durationMinutes, timestamp: new Date() }]
            });
            await streakDoc.save();
            return streakDoc.toObject();
        }

        const lastDateStr = streakDoc.lastActivityDate;

        if (lastDateStr === todayStr) {
            // Already logged today, append activity to history
            streakDoc.history.push({ date: todayStr, activityType, questionsAttempted, durationMinutes, timestamp: new Date() });
            await streakDoc.save();
            return streakDoc.toObject();
        }

        // Check if yesterday
        const today = new Date(todayStr);
        const lastDate = lastDateStr ? new Date(lastDateStr) : null;
        
        let diffDays = 999;
        if (lastDate) {
            const diffTime = Math.abs(today - lastDate);
            diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        }

        if (diffDays === 1) {
            // Consecutive day
            streakDoc.currentStreak = (streakDoc.currentStreak || 0) + 1;
        } else {
            // Broken streak, restart
            streakDoc.currentStreak = 1;
        }

        if (streakDoc.currentStreak > (streakDoc.longestStreak || 0)) {
            streakDoc.longestStreak = streakDoc.currentStreak;
        }

        streakDoc.lastActivityDate = todayStr;
        streakDoc.history.push({ date: todayStr, activityType, questionsAttempted, durationMinutes, timestamp: new Date() });

        await streakDoc.save();
        return streakDoc.toObject();
    }
}

module.exports = new GamsatStreakRepository();
