"use strict";

const StudentProfile = require("../../models/invite-models/StudentProfile");

class StudentProfileRepository {
    /**
     * Builds standard student query condition
     */
    _buildStudentCondition(studentId) {
        return {
            $or: [
                { studentId: String(studentId) },
                { student_id: String(studentId) }
            ]
        };
    }

    /**
     * Find profile by student identifier
     */
    async findByStudentId(studentId) {
        return await StudentProfile.findOne(this._buildStudentCondition(studentId)).lean();
    }

    /**
     * Create a new student profile
     */
    async createProfile(profileData) {
        return await StudentProfile.create(profileData);
    }

    /**
     * Update existing student profile with deep partial support
     */
    async updateProfile(studentId, updateData) {
        const query = this._buildStudentCondition(studentId);

        return await StudentProfile.findOneAndUpdate(
            query,
            { $set: updateData },
            { returnDocument: "after", runValidators: true, upsert: true }
        ).lean();
    }
}

module.exports = new StudentProfileRepository();
