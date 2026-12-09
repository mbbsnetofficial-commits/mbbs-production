"use strict";

const organizationStudentService = require("../../services/invite-services/organizationStudent.service");

class OrganizationStudentController {
    /**
     * API 2: GET /api/v1/organization/students
     */
    async getStudents(req, res, next) {
        try {
            const {
                page,
                limit,
                search,
                course,
                country,
                entranceExam,
                minNeetScore,
                minPcb,
                maxBudget,
                profileCompletion,
                sortBy,
                sortOrder
            } = req.query;

            const filters = {
                search,
                course,
                country,
                entranceExam,
                minNeetScore,
                minPcb,
                maxBudget,
                profileCompletion
            };

            const organizationId = req.organizationId;
            const result = await organizationStudentService.getStudents(
                filters,
                {
                    page,
                    limit,
                    sortBy,
                    sortOrder
                },
                organizationId
            );

            res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "STUDENT_ERROR",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }

    /**
     * API 3: GET /api/v1/organization/students/:studentId
     */
    async getStudentById(req, res, next) {
        try {
            const organizationId = req.organizationId;
            const { studentId } = req.params;
            const student = await organizationStudentService.getStudentById(studentId, organizationId);

            res.status(200).json({
                success: true,
                data: student
            });
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code || "STUDENT_NOT_FOUND",
                        message: error.message
                    }
                });
            }
            next(error);
        }
    }
}

module.exports = new OrganizationStudentController();
