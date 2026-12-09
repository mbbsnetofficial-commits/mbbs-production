"use strict";

const { rateLimit } = require("express-rate-limit");
const { getRedisClient, isRedisConnected } = require("../config/redis");

/**
 * High-Performance Distributed & In-Memory Rate Limit Store
 * Seamlessly leverages Redis if active in clustered/multi-instance deployments,
 * with automatic, zero-overhead in-memory fallback for standalone/local instances.
 */
class DistributedOrMemoryStore {
    constructor(windowMs, prefix = "rl:") {
        this.windowMs = windowMs;
        this.prefix = prefix;
        this.hits = new Map();
        this.resetTime = new Map();
    }

    async increment(key) {
        const fullKey = `${this.prefix}${key}`;
        
        // 1. Try Redis store if available
        try {
            if (isRedisConnected && isRedisConnected()) {
                const redis = getRedisClient();
                if (redis) {
                    const results = await redis.multi().incr(fullKey).pttl(fullKey).exec();
                    const totalHits = results[0][1];
                    let pttl = results[1][1];
                    if (pttl === -1) {
                        await redis.pexpire(fullKey, this.windowMs);
                        pttl = this.windowMs;
                    }
                    return {
                        totalHits,
                        resetTime: new Date(Date.now() + Math.max(0, pttl))
                    };
                }
            }
        } catch {
            // Fall through to memory store gracefully on Redis failure
        }

        // 2. Local memory fallback
        const now = Date.now();
        let reset = this.resetTime.get(fullKey);
        if (!reset || reset <= now) {
            reset = new Date(now + this.windowMs);
            this.resetTime.set(fullKey, reset);
            this.hits.set(fullKey, 0);
        }
        const totalHits = (this.hits.get(fullKey) || 0) + 1;
        this.hits.set(fullKey, totalHits);
        return { totalHits, resetTime: reset };
    }

    async decrement(key) {
        const fullKey = `${this.prefix}${key}`;
        try {
            if (isRedisConnected && isRedisConnected()) {
                const redis = getRedisClient();
                if (redis) {
                    await redis.decr(fullKey);
                    return;
                }
            }
        } catch {}

        const hits = this.hits.get(fullKey) || 0;
        if (hits > 0) this.hits.set(fullKey, hits - 1);
    }

    async resetKey(key) {
        const fullKey = `${this.prefix}${key}`;
        try {
            if (isRedisConnected && isRedisConnected()) {
                const redis = getRedisClient();
                if (redis) {
                    await redis.del(fullKey);
                    return;
                }
            }
        } catch {}

        this.hits.delete(fullKey);
        this.resetTime.delete(fullKey);
    }

    resetAll() {
        this.hits.clear();
        this.resetTime.clear();
    }
}

const activeStores = [];

const createRateLimiter = ({
    windowMs = 15 * 60 * 1000,
    max = 100,
    prefix = "rl:gen:",
    message = "Too many requests. Please try again later.",
    skip = () => false
}) => {
    const store = new DistributedOrMemoryStore(windowMs, prefix);
    activeStores.push(store);

    return rateLimit({
        windowMs,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        store,
        skip: (req) => {
            // Allows test suite harness to bypass global limiters when explicitly flagged
            if (req.headers["x-test-bypass-rate-limit"] === "true") return true;
            return skip(req);
        },
        handler: (req, res) => {
            const retryAfterSec = Math.ceil(windowMs / 1000);
            res.setHeader("Retry-After", String(retryAfterSec));
            return res.status(429).json({
                status: "fail",
                code: "RATE_LIMIT_EXCEEDED",
                message
            });
        }
    });
};

// 1. General API Gateway Limiter (1,500 requests per 15 minutes per IP)
const apiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_API_MAX, 10) || 1500,
    prefix: "rl:api:",
    message: "API request rate limit exceeded. Please slow down."
});

// 2. Sensitive Write Mutation Limiter (600 mutations per 15 minutes per IP, skips GET/HEAD/OPTIONS)
const mutationLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MUTATION_MAX, 10) || 600,
    prefix: "rl:mut:",
    skip: (req) => !["POST", "PUT", "PATCH", "DELETE"].includes(req.method),
    message: "Too many write requests. Please try again later."
});

// 3. Authentication & Login Limiter (15 attempts per 15 minutes to thwart brute-force password guessing)
const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_LOGIN_MAX, 10) || 15,
    prefix: "rl:login:",
    message: "Too many login attempts from this IP. Please try again after 15 minutes."
});

// 4. Google OAuth Login Limiter
const googleLoginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    prefix: "rl:glogin:",
    message: "Too many Google sign-in attempts. Please try again later."
});

// 5. Account Registration / Sign-Up Limiter (20 registrations per hour per IP)
const signupLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_SIGNUP_MAX, 10) || 20,
    prefix: "rl:signup:",
    message: "Too many accounts created from this IP. Please try again later."
});

// 6. OTP Generation / Resend / Forgot Password Limiter (5 requests per 15 minutes)
const otpLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_OTP_MAX, 10) || 5,
    prefix: "rl:otp:",
    message: "Too many OTP requests. Please wait 15 minutes before requesting a new code."
});

// 7. OTP Verification Attempts Limiter (10 verification attempts per 15 minutes)
const otpVerificationLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_OTP_VERIFY_MAX, 10) || 10,
    prefix: "rl:otp-v:",
    message: "Too many invalid OTP attempts. Please wait 15 minutes before trying again."
});

// 8. Refresh Token Limiter
const tokenLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 60,
    prefix: "rl:token:",
    message: "Too many token refresh requests. Please log in again."
});

// 9. AI Chat & Inference Limiter (15 requests per minute per IP)
const aiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 15,
    prefix: "rl:ai:",
    message: "Too many AI assistant requests. Please wait a moment before sending another message."
});

// 10. Platform Administrator Protection Limiter (300 requests per 15 minutes)
const adminLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 300,
    prefix: "rl:admin:",
    message: "Admin request threshold exceeded. Please try again later."
});

const resetAllLimiters = () => {
    for (const store of activeStores) {
        store.resetAll();
    }
};

module.exports = {
    apiLimiter,
    mutationLimiter,
    loginLimiter,
    googleLoginLimiter,
    signupLimiter,
    otpLimiter,
    otpVerificationLimiter,
    tokenLimiter,
    aiLimiter,
    adminLimiter,
    DistributedOrMemoryStore,
    resetAllLimiters
};
