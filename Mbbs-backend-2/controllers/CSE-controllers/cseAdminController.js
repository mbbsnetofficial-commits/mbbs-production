"use strict";

const cseAdminService = require("../../services/CSE-services/cseAdminService");
const expertLeadService = require("../../services/CSE-services/expertLeadService");

class CseAdminController {

    // ==========================================
    // 1. COUNTRIES CONTROLLERS
    // ==========================================
    async getCountries(req, res, next) {
        try {
            const data = await cseAdminService.getCountries();
            res.status(200).json({ status: "success", count: data.length, data });
        } catch (error) { next(error); }
    }

    async getUniversities(req, res, next) {
        try {
            const data = await cseAdminService.getUniversities();
            res.status(200).json({ status: "success", count: data.length, data });
        } catch (error) { next(error); }
    }

    async getCourses(req, res, next) {
        try {
            const data = await cseAdminService.getCourses();
            res.status(200).json({ status: "success", count: data.length, data });
        } catch (error) { next(error); }
    }

    async getQuestions(req, res, next) {
        try {
            const data = await cseAdminService.getQuestions();
            res.status(200).json({ status: "success", count: data.length, data });
        } catch (error) { next(error); }
    }

    async createCountry(req, res, next) {
        try {
            const country = await cseAdminService.createCountry(req.body);
            res.status(201).json({
                status: "success",
                message: "Country created successfully",
                data: country
            });
        } catch (error) {
            next(error);
        }
    }

    async updateCountry(req, res, next) {
        try {
            const { id } = req.params;
            const updated = await cseAdminService.updateCountry(id, req.body);
            res.status(200).json({
                status: "success",
                message: "Country updated successfully",
                data: updated
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteCountry(req, res, next) {
        try {
            const { id } = req.params;
            const deleted = await cseAdminService.deleteCountry(id);
            res.status(200).json({
                status: "success",
                message: "Country deleted successfully",
                data: deleted
            });
        } catch (error) {
            next(error);
        }
    }

    async bulkImportCountries(req, res, next) {
        try {
            const result = await cseAdminService.bulkImportCountries(req.body);
            res.status(200).json({
                status: "success",
                message: "Countries bulk imported / updated successfully",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // ==========================================
    // 2. UNIVERSITIES CONTROLLERS
    // ==========================================
    async createUniversity(req, res, next) {
        try {
            const uni = await cseAdminService.createUniversity(req.body);
            res.status(201).json({
                status: "success",
                message: "University created successfully",
                data: uni
            });
        } catch (error) {
            next(error);
        }
    }

    async updateUniversity(req, res, next) {
        try {
            const { id } = req.params;
            const updated = await cseAdminService.updateUniversity(id, req.body);
            res.status(200).json({
                status: "success",
                message: "University updated successfully",
                data: updated
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteUniversity(req, res, next) {
        try {
            const { id } = req.params;
            const deleted = await cseAdminService.deleteUniversity(id);
            res.status(200).json({
                status: "success",
                message: "University deleted successfully",
                data: deleted
            });
        } catch (error) {
            next(error);
        }
    }

    async bulkImportUniversities(req, res, next) {
        try {
            const result = await cseAdminService.bulkImportUniversities(req.body);
            res.status(200).json({
                status: "success",
                message: "Universities bulk imported / updated successfully",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // ==========================================
    // 3. COURSES CONTROLLERS
    // ==========================================
    async createCourse(req, res, next) {
        try {
            const course = await cseAdminService.createCourse(req.body);
            res.status(201).json({
                status: "success",
                message: "Course created successfully",
                data: course
            });
        } catch (error) {
            next(error);
        }
    }

    async updateCourse(req, res, next) {
        try {
            const { id } = req.params;
            const updated = await cseAdminService.updateCourse(id, req.body);
            res.status(200).json({
                status: "success",
                message: "Course updated successfully",
                data: updated
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteCourse(req, res, next) {
        try {
            const { id } = req.params;
            const deleted = await cseAdminService.deleteCourse(id);
            res.status(200).json({
                status: "success",
                message: "Course deleted successfully",
                data: deleted
            });
        } catch (error) {
            next(error);
        }
    }

    async bulkImportCourses(req, res, next) {
        try {
            const result = await cseAdminService.bulkImportCourses(req.body);
            res.status(200).json({
                status: "success",
                message: "Courses bulk imported / updated successfully",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // ==========================================
    // 4. COUNTRY QUESTIONS CONTROLLERS
    // ==========================================
    async createQuestion(req, res, next) {
        try {
            const question = await cseAdminService.createQuestion(req.body);
            res.status(201).json({
                status: "success",
                message: "Question created successfully",
                data: question
            });
        } catch (error) {
            next(error);
        }
    }

    async updateQuestion(req, res, next) {
        try {
            const { id } = req.params;
            const updated = await cseAdminService.updateQuestion(id, req.body);
            res.status(200).json({
                status: "success",
                message: "Question updated successfully",
                data: updated
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteQuestion(req, res, next) {
        try {
            const { id } = req.params;
            const deleted = await cseAdminService.deleteQuestion(id);
            res.status(200).json({
                status: "success",
                message: "Question deleted successfully",
                data: deleted
            });
        } catch (error) {
            next(error);
        }
    }

    async bulkImportQuestions(req, res, next) {
        try {
            const result = await cseAdminService.bulkImportQuestions(req.body);
            res.status(200).json({
                status: "success",
                message: "Questions bulk imported / updated successfully",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // ==========================================
    // 5. EXPERT CALLBACK LEADS (ADMIN)
    // ==========================================
    async getExpertLeads(req, res, next) {
        try {
            const result = await expertLeadService.getLeads(req.query);
            res.status(200).json({
                status: "success",
                ...result
            });
        } catch (error) {
            next(error);
        }
    }

    async createExpertLead(req, res, next) {
        try {
            const data = await expertLeadService.createLead(req.body);
            res.status(201).json({
                status: "success",
                message: "Expert callback lead created successfully",
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getExpertLeadById(req, res, next) {
        try {
            const data = await expertLeadService.getLeadById(req.params.id);
            res.status(200).json({
                status: "success",
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async updateExpertLead(req, res, next) {
        try {
            const data = await expertLeadService.updateLead(req.params.id, req.body);
            res.status(200).json({
                status: "success",
                message: "Lead updated successfully",
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteExpertLead(req, res, next) {
        try {
            await expertLeadService.deleteLead(req.params.id);
            res.status(200).json({
                status: "success",
                message: "Lead deleted successfully"
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CseAdminController();
