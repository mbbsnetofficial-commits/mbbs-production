"use strict";

const StudentProfile = require("../../models/invite-models/StudentProfile");

class OrganizationStudentRepository {
    /**
     * Discover / search students with multi-criteria filters
     */
    async discoverStudents(filters = {}, {
        page = 1,
        limit = 20,
        sortBy = "createdAt",
        sortOrder = "desc"
    } = {}) {
        // Automatically discover student profiles to universities when profile is at least 50% completed
        const minCompletionThreshold = (filters.profileCompletion != null && !isNaN(Number(filters.profileCompletion)))
            ? Math.max(50, Number(filters.profileCompletion))
            : 50;

        const query = {
            $and: [
                {
                    $or: [
                        { studentId: { $exists: true, $ne: "", $ne: null } },
                        { student_id: { $exists: true, $ne: "", $ne: null } }
                    ]
                },
                {
                    $or: [
                        { "visibility.discoverable": { $ne: false } },
                        { "visibility.discoverable": { $exists: false } }
                    ]
                },
                {
                    profileCompletion: { $gte: minCompletionThreshold }
                }
            ]
        };

        if (filters.search) {
            const regex = new RegExp(String(filters.search).trim(), "i");
            query.$and.push({
                $or: [
                    { studentId: regex },
                    { student_id: regex },
                    { "personal.fullName": regex },
                    { "personal.firstName": regex },
                    { "personal.lastName": regex },
                    { "personal.city": regex },
                    { "personal.location.city": regex },
                    { "personal.country": regex },
                    { "personal.location.country": regex }
                ]
            });
        }

        if (filters.course) {
            const courseRegex = new RegExp(String(filters.course).trim(), "i");
            query.$and.push({
                $or: [
                    { "preferences.course": courseRegex },
                    { "preferences.study.course": courseRegex }
                ]
            });
        }

        if (filters.country) {
            const countryRegex = new RegExp(String(filters.country).trim(), "i");
            query.$and.push({
                $or: [
                    { "preferences.preferredCountries": countryRegex },
                    { "preferences.destinations.countries": countryRegex },
                    { "personal.country": countryRegex },
                    { "personal.location.country": countryRegex }
                ]
            });
        }

        if (filters.entranceExam) {
            const exam = String(filters.entranceExam).toLowerCase();
            if (exam.includes("neet")) {
                query.$and.push({
                    $or: [
                        { "entrance.neetScore": { $gt: 0 } },
                        { "entrance.score": { $gt: 0 } },
                        { "entrance.exams.score": { $gt: 0 } }
                    ]
                });
            } else if (exam.includes("ucat")) {
                query.$and.push({
                    $or: [
                        { "entrance.ucatScore": { $gt: 0 } },
                        { "entrance.exams.exam": /ucat/i }
                    ]
                });
            }
        }

        if (filters.minNeetScore) {
            const score = Number(filters.minNeetScore);
            if (!isNaN(score)) {
                query.$and.push({
                    $or: [
                        { "entrance.neetScore": { $gte: score } },
                        { "entrance.score": { $gte: score } },
                        { "entrance.exams": { $elemMatch: { exam: /neet/i, score: { $gte: score } } } }
                    ]
                });
            }
        }

        if (filters.minPcb) {
            const pcb = Number(filters.minPcb);
            if (!isNaN(pcb)) {
                query.$and.push({
                    $or: [
                        { "academic.pcbPercentage": { $gte: pcb } },
                        { "academic.pcbAggregate": { $gte: pcb } }
                    ]
                });
            }
        }

        if (filters.maxBudget) {
            const budget = Number(filters.maxBudget);
            if (!isNaN(budget)) {
                query.$and.push({
                    $or: [
                        { "preferences.preferredBudgetUsd": { $lte: budget, $gt: 0 } },
                        { "preferences.budget.maximum": { $lte: budget, $gt: 0 } }
                    ]
                });
            }
        }

        // Safe Sort Mapping
        const sortFieldMap = {
            createdAt: "createdAt",
            profileCompletion: "profileCompletion",
            neetScore: "entrance.neetScore",
            pcbPercentage: "academic.pcbPercentage"
        };

        const targetField = sortFieldMap[sortBy] || "createdAt";
        const direction = String(sortOrder).toLowerCase() === "asc" ? 1 : -1;
        const sortOptions = { [targetField]: direction };

        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            StudentProfile.find(query)
                .select("studentId student_id userId photo photoUrl avatar personal academic entrance preferences visibility profileCompletion createdAt")
                .sort(sortOptions)
                .skip(skip)
                .limit(limit)
                .lean(),
            StudentProfile.countDocuments(query)
        ]);

        return { items, total };
    }

    /**
     * Find single student profile
     */
    async findStudentById(studentId) {
        const query = {
            $or: [
                { studentId: String(studentId) },
                { student_id: String(studentId) }
            ]
        };

        return await StudentProfile.findOne(query).lean();
    }

    /**
     * Find multiple student profiles by ID list
     */
    async findStudentsByIds(studentIds = []) {
        if (!Array.isArray(studentIds) || studentIds.length === 0) return [];
        const stringIds = studentIds.map(id => String(id));
        const query = {
            $or: [
                { studentId: { $in: stringIds } },
                { student_id: { $in: stringIds } }
            ]
        };
        return await StudentProfile.find(query).lean();
    }

    /**
     * Count total registered students
     */
    async countTotalStudents() {
        return await StudentProfile.countDocuments();
    }
}

module.exports = new OrganizationStudentRepository();
