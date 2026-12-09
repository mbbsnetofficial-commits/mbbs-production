"use strict";

const mongoose = require("mongoose");
const CseSavedUniversity = require("../../models/CSE-models/CseSavedUniversity");

class CseSavedUniversityRepository {
    async save(studentId, universityId, sessionId = null, universityInfo = {}, notes = "") {
        const strStudentId = String(studentId).trim();
        const strUnivId = String(universityId).trim();

        return await CseSavedUniversity.findOneAndUpdate(
            { student_id: strStudentId, university_id: strUnivId },
            {
                student_id: strStudentId,
                university_id: strUnivId,
                session_id: sessionId || null,
                university_info: universityInfo,
                notes: notes || ""
            },
            { upsert: true, returnDocument: "after" }
        ).lean();
    }

    async remove(studentId, universityId) {
        const strStudentId = String(studentId).trim();
        const strUnivId = String(universityId).trim();

        const result = await CseSavedUniversity.deleteOne({
            student_id: strStudentId,
            university_id: strUnivId
        });

        return result.deletedCount > 0;
    }

    async findByStudent(studentId) {
        const strStudentId = String(studentId).trim();

        return await CseSavedUniversity.find({
            student_id: strStudentId
        }).sort({ createdAt: -1 }).lean();
    }

    async isSaved(studentId, universityId) {
        const strStudentId = String(studentId).trim();
        const strUnivId = String(universityId).trim();

        const count = await CseSavedUniversity.countDocuments({
            student_id: strStudentId,
            university_id: strUnivId
        });

        return count > 0;
    }

    async findSavedUniversityIds(studentId) {
        const list = await this.findByStudent(studentId);
        return list.map(item => String(item.university_id));
    }
}

module.exports = new CseSavedUniversityRepository();
