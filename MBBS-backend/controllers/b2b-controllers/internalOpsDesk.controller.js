"use strict";

const internalOpsDeskService = require("../../services/b2b-services/internalOpsDesk.service");

class InternalOpsDeskController {
    /**
     * GET /api/v1/internal/ops/applications/queue
     * View and filter central triage queue
     */
    async getCentralQueue(req, res, next) {
        try {
            const filters = {
                status: req.query.status,
                university_id: req.query.university_id,
                intake: req.query.intake,
                priority: req.query.priority,
                assigned_officer_id: req.query.assigned_officer_id,
                agency_id: req.query.agency_id,
                search: req.query.search
            };

            const pagination = {
                page: req.query.page,
                limit: req.query.limit
            };

            const result = await internalOpsDeskService.getCentralQueue(filters, pagination);

            return res.status(200).json({
                status: "success",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PATCH /api/v1/internal/ops/applications/:applicationId/assign
     * Assign application to internal admissions officer
     */
    async assignApplication(req, res, next) {
        try {
            const { applicationId } = req.params;
            const actorStaff = req.staff;

            const updatedApp = await internalOpsDeskService.assignApplication(
                applicationId,
                req.body,
                actorStaff
            );

            return res.status(200).json({
                status: "success",
                message: "Application assignment updated successfully.",
                data: { application: updatedApp }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PATCH /api/v1/internal/ops/applications/:applicationId/documents/verify
     * Verify or reject student checklist document by Central Desk
     */
    async verifyChecklistDocument(req, res, next) {
        try {
            const { applicationId } = req.params;
            const actorStaff = req.staff;

            const result = await internalOpsDeskService.verifyChecklistDocument(
                applicationId,
                req.body,
                actorStaff
            );

            return res.status(200).json({
                status: "success",
                message: "Checklist document compliance status updated.",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/internal/ops/applications/:applicationId/dispatch
     * Dispatch student dossier to partner university
     */
    async dispatchToUniversity(req, res, next) {
        try {
            const { applicationId } = req.params;
            const actorStaff = req.staff;

            const updatedApp = await internalOpsDeskService.dispatchToUniversity(
                applicationId,
                req.body,
                actorStaff
            );

            return res.status(200).json({
                status: "success",
                message: "Application formally dispatched to university.",
                data: { application: updatedApp }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/internal/ops/applications/:applicationId/offers
     * Issue official university offer letter from Central Desk
     */
    async issueUniversityOffer(req, res, next) {
        try {
            const { applicationId } = req.params;
            const actorStaff = req.staff;

            const offer = await internalOpsDeskService.issueUniversityOffer(
                applicationId,
                req.body,
                actorStaff
            );

            return res.status(201).json({
                status: "success",
                message: "University admission offer issued successfully.",
                data: { offer }
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new InternalOpsDeskController();

