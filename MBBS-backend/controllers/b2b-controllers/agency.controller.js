"use strict";

const agencyService = require("../../services/b2b-services/agency.service");

class AgencyController {
    // 1. POST /api/v1/agencies/register
    async register(req, res, next) {
        try {
            const result = await agencyService.registerAgency(req.body);
            res.status(201).json({
                status: "success",
                message: "Agency registered successfully. KYC verification is pending.",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // 2. POST /api/v1/agencies/auth/login
    async login(req, res, next) {
        try {
            const result = await agencyService.loginAgencyMember(req.body);
            res.status(200).json({
                status: "success",
                message: "Logged in successfully.",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    // 3. GET /api/v1/agencies/profile
    async getProfile(req, res, next) {
        try {
            const agency = await agencyService.getAgencyProfile(req.agencyId);
            res.status(200).json({
                status: "success",
                data: { agency }
            });
        } catch (error) {
            next(error);
        }
    }

    // 4. PUT /api/v1/agencies/profile
    async updateProfile(req, res, next) {
        try {
            const agency = await agencyService.updateAgencyProfile(req.agencyId, req.body);
            res.status(200).json({
                status: "success",
                message: "Agency profile updated successfully.",
                data: { agency }
            });
        } catch (error) {
            next(error);
        }
    }

    // 5. POST /api/v1/agencies/documents
    async uploadKycDocument(req, res, next) {
        try {
            const agency = await agencyService.uploadKycDocument(req.agencyId, req.body);
            res.status(201).json({
                status: "success",
                message: "KYC document uploaded successfully. Status transitioned to under review.",
                data: { agency }
            });
        } catch (error) {
            next(error);
        }
    }

    // 6. POST /api/v1/agencies/team
    async addTeamMember(req, res, next) {
        try {
            const member = await agencyService.addTeamMember(req.agencyId, req.body, req.agencyMember);
            res.status(201).json({
                status: "success",
                message: "Team member added successfully.",
                data: { member }
            });
        } catch (error) {
            next(error);
        }
    }

    // 7. GET /api/v1/agencies/team
    async getTeamMembers(req, res, next) {
        try {
            const members = await agencyService.getTeamMembers(req.agencyId);
            res.status(200).json({
                status: "success",
                count: members.length,
                data: { members }
            });
        } catch (error) {
            next(error);
        }
    }

    // 8. PATCH /api/v1/agencies/team/:memberId
    async updateTeamMember(req, res, next) {
        try {
            const member = await agencyService.updateTeamMember(req.agencyId, req.params.memberId, req.body, req.agencyMember);
            res.status(200).json({
                status: "success",
                message: "Team member updated successfully.",
                data: { member }
            });
        } catch (error) {
            next(error);
        }
    }

    // 9. GET /api/v1/agencies/dashboard
    async getDashboard(req, res, next) {
        try {
            const dashboard = await agencyService.getAgencyDashboardSummary(req.agencyId);
            res.status(200).json({
                status: "success",
                data: { dashboard }
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AgencyController();

