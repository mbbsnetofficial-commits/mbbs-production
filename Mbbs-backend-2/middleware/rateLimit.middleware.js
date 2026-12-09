"use strict";

const { rateLimit } = require("express-rate-limit");

const numberFromEnv = (name, fallback) => {
    const value = Number(process.env[name]);
    return Number.isFinite(value) && value > 0 ? value : fallback;
};

const buildLimiter = ({
    windowMs,
    limit,
    message,
    skipSuccessfulRequests = false
}) => rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (req, res) => res.status(429).json({
        status: "fail",
        message,
        retryAfterSeconds: Math.max(
            1,
            Math.ceil(((req.rateLimit?.resetTime?.getTime() || Date.now()) - Date.now()) / 1000)
        )
    })
});

// Baseline API protection for all /api/v1 requests
const apiLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_API_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_API_MAX", 300),
    message: "Too many API requests. Please try again later."
});

// Write / Mutation Limiter for POST/PUT/PATCH/DELETE
const writeLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_WRITE_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_WRITE_MAX", 100),
    message: "Too many write requests. Please try again later."
});

const mutationLimiter = (req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    return writeLimiter(req, res, next);
};

// Admin endpoints protection
const adminLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_ADMIN_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_ADMIN_MAX", 150),
    message: "Too many admin requests. Please try again later."
});

// Auth Limiters (Login, Signup, OTP, Token)
const loginLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_LOGIN_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_LOGIN_MAX", 25),
    message: "Too many login attempts. Please try again later."
});

const googleLoginLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_GOOGLE_LOGIN_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_GOOGLE_LOGIN_MAX", 30),
    message: "Too many Google login attempts. Please try again later."
});

const signupLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_SIGNUP_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_SIGNUP_MAX", 15),
    message: "Too many signup attempts. Please try again later."
});

const otpLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_OTP_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_OTP_MAX", 10),
    message: "Too many OTP requests. Please wait before requesting another OTP."
});

const otpVerificationLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_OTP_VERIFY_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_OTP_VERIFY_MAX", 15),
    message: "Too many OTP verification attempts. Please try again later."
});

const tokenLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_TOKEN_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_TOKEN_MAX", 60),
    message: "Too many token refresh requests. Please try again later."
});

const aiLimiter = buildLimiter({
    windowMs: numberFromEnv("RATE_LIMIT_AI_WINDOW_MS", 15 * 60 * 1000),
    limit: numberFromEnv("RATE_LIMIT_AI_MAX", 60),
    message: "AI request quota exceeded for this time window. Please try again later."
});

module.exports = {
    apiLimiter,
    mutationLimiter,
    adminLimiter,
    loginLimiter,
    googleLoginLimiter,
    signupLimiter,
    otpLimiter,
    otpVerificationLimiter,
    tokenLimiter,
    aiLimiter
};
