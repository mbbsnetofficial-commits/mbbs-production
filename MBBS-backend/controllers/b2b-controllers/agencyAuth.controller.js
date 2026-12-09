"use strict";

const agencyAuthService = require("../../services/b2b-services/agencyAuth.service");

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
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "strict" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: "/"
    });
};

const clearRefreshCookie = (res) => {
    res.clearCookie("refreshToken", { path: "/" });
};

class AgencyAuthController {
    /**
     * POST /api/v1/auth/agency/login
     */
    async login(req, res, next) {
        try {
            const { email, password, agency_id } = req.body;
            const result = await agencyAuthService.login({ email, password, agency_id });

            // Set secure HTTP-only refresh token cookie
            setRefreshCookie(res, result.refreshToken);

            return res.status(200).json({
                status: "success",
                message: "Login successful.",
                data: {
                    token: result.token,
                    refreshToken: result.refreshToken,
                    user: result.user,
                    agency: result.agency
                }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/auth/agency/refresh-token
     */
    async refreshToken(req, res, next) {
        try {
            const headerCookies = parseCookies(req.headers.cookie);
            const refreshToken = req.cookies?.refreshToken
                || headerCookies.refreshToken
                || req.body?.refreshToken;

            const result = await agencyAuthService.refreshToken(refreshToken);

            // Rotate cookie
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
     * POST /api/v1/auth/agency/logout
     */
    async logout(req, res, next) {
        try {
            const memberId = req.agencyMember?._id || req.agencyMember?.id;
            if (memberId) {
                await agencyAuthService.logout(memberId);
            }

            clearRefreshCookie(res);

            return res.status(200).json({
                status: "success",
                message: "Logged out successfully."
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/auth/agency/request-credentials
     */
    async requestCredentials(req, res, next) {
        try {
            const requestingActor = req.agencyMember || req.admin;
            const result = await agencyAuthService.requestCredentials(req.body, requestingActor);

            return res.status(201).json({
                status: "success",
                message: result.message,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/auth/agency/set-password
     */
    async setPassword(req, res, next) {
        try {
            const result = await agencyAuthService.setPassword(req.body);

            // Set initial session cookie
            if (result.refreshToken) {
                setRefreshCookie(res, result.refreshToken);
            }

            return res.status(200).json({
                status: "success",
                message: result.message,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/auth/agency/forgot-password
     */
    async forgotPassword(req, res, next) {
        try {
            const result = await agencyAuthService.forgotPassword(req.body.email);

            return res.status(200).json({
                status: "success",
                message: result.message,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/v1/auth/agency/reset-password
     */
    async resetPassword(req, res, next) {
        try {
            const result = await agencyAuthService.resetPassword(req.body);

            clearRefreshCookie(res);

            return res.status(200).json({
                status: "success",
                message: result.message
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AgencyAuthController();

