"use strict";

const internalOpsAuthService = require("../../services/b2b-services/internalOpsAuth.service");

const parseCookies = (cookieHeader) => {
    const cookies = {};
    if (!cookieHeader || typeof cookieHeader !== "string") return cookies;
    cookieHeader.split(";").forEach((pair) => {
        const [key, ...vals] = pair.trim().split("=");
        if (key) cookies[key.trim()] = decodeURIComponent(vals.join("="));
    });
    return cookies;
};

const setRefreshCookie = (res, refreshToken) => {
    const isProd = process.env.NODE_ENV === "production";
    res.cookie("internalRefreshToken", refreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "strict" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: "/"
    });
};

const clearRefreshCookie = (res) => {
    res.clearCookie("internalRefreshToken", { path: "/" });
};

class InternalOpsAuthController {
    /**
     * POST /api/v1/internal/ops/auth/login
     */
    async login(req, res, next) {
        try {
            const { email, password } = req.body;
            const result = await internalOpsAuthService.login({ email, password });

            setRefreshCookie(res, result.refreshToken);

            return res.status(200).json({
                status: "success",
                message: "Internal staff authenticated successfully.",
                data: {
                    token: result.token,
                    refreshToken: result.refreshToken,
                    staff: result.staff
                }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/internal/ops/auth/refresh-token
     */
    async refreshToken(req, res, next) {
        try {
            const headerCookies = parseCookies(req.headers.cookie);
            const refreshToken = req.cookies?.internalRefreshToken
                || headerCookies.internalRefreshToken
                || req.body?.refreshToken;

            const result = await internalOpsAuthService.refreshToken(refreshToken);

            setRefreshCookie(res, result.refreshToken);

            return res.status(200).json({
                status: "success",
                message: "Access token refreshed successfully.",
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/internal/ops/auth/logout
     */
    async logout(req, res, next) {
        try {
            if (req.staff?.staff_id) {
                await internalOpsAuthService.logout(req.staff.staff_id);
            }

            clearRefreshCookie(res);

            return res.status(200).json({
                status: "success",
                message: "Internal staff logged out successfully."
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/internal/ops/auth/me
     */
    async getMe(req, res, next) {
        try {
            const staffObj = req.staff.toObject ? req.staff.toObject() : { ...req.staff };
            delete staffObj.password_hash;

            return res.status(200).json({
                status: "success",
                data: { staff: staffObj }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/internal/ops/staff
     */
    async createStaff(req, res, next) {
        try {
            const newStaff = await internalOpsAuthService.createStaff(req.body);
            return res.status(201).json({
                status: "success",
                message: "Internal staff member created successfully.",
                data: { staff: newStaff }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/internal/ops/staff
     */
    async listStaff(req, res, next) {
        try {
            const staffMembers = await internalOpsAuthService.listStaff(req.query);
            return res.status(200).json({
                status: "success",
                data: { staff: staffMembers, total: staffMembers.length }
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new InternalOpsAuthController();

