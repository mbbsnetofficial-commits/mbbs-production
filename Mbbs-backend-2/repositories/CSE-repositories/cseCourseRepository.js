"use strict";

const CseCourse = require("../../models/CSE-models/cseCourse");

class CseCourseRepository {
    async findByUniversity(universityId) {
        return await CseCourse.find({ university_id: universityId, is_active: true }).lean();
    }

    async create(courseData) {
        return await CseCourse.create(courseData);
    }
}

module.exports = new CseCourseRepository();
