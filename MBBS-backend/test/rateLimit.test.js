"use strict";

require("dotenv").config({ path: "config/config.env" });
const http = require("http");
const assert = require("assert");
const app = require("../app");
const { resetAllLimiters } = require("../middleware/rateLimit.middleware");
const { connectDatabases, disconnectDatabases } = require("../config/database");

console.log("================================================================================");
console.log("   MBBS.NET — RATE LIMITING & BRUTE-FORCE SECURITY TEST SUITE                  ");
console.log("================================================================================");

let server;
let baseUrl;

const makeRequest = (path, options = {}) => {
    return new Promise((resolve, reject) => {
        const url = new URL(path, baseUrl);
        const req = http.request(url, {
            method: options.method || "GET",
            headers: options.headers || {}
        }, (res) => {
            let body = "";
            res.on("data", chunk => body += chunk);
            res.on("end", () => {
                let parsedBody;
                try {
                    parsedBody = JSON.parse(body);
                } catch {
                    parsedBody = body;
                }
                resolve({
                    status: res.statusCode,
                    headers: res.headers,
                    body: parsedBody
                });
            });
        });
        req.on("error", reject);
        if (options.body) {
            req.write(typeof options.body === "string" ? options.body : JSON.stringify(options.body));
        }
        req.end();
    });
};

(async () => {
    try {
        await connectDatabases();
        console.log("✔ Connected to MongoDB clusters.");

        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const port = server.address().port;
                baseUrl = `http://127.0.0.1:${port}`;
                console.log(`✔ Test server listening on ${baseUrl}`);
                resolve();
            });
        });

        resetAllLimiters();

        // -------------------------------------------------------------------------
        // 1. AGENCY LOGIN RATE LIMITING
        // -------------------------------------------------------------------------
        console.log("\n--- TEST SECTION 1: Agency Login Brute-Force Rate Limiting ---");
        
        let lastRes;
        // The default login limit is 15. Send 16 login attempts from same IP.
        for (let i = 1; i <= 16; i++) {
            lastRes = await makeRequest("/api/v1/agencies/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: { email: "attacker@random.com", password: `WrongPassword${i}` }
            });
            if (i <= 15) {
                // Must be 401 Unauthorized, not 429
                assert.strictEqual(lastRes.status, 401, `Attempt ${i} should be 401`);
            }
        }

        // 16th attempt must be blocked by rate limiter
        assert.strictEqual(lastRes.status, 429, "16th login attempt must be rejected with HTTP 429");
        assert.strictEqual(lastRes.body.status, "fail");
        assert.strictEqual(lastRes.body.code, "RATE_LIMIT_EXCEEDED");
        assert.ok(lastRes.headers["retry-after"], "Must include Retry-After header");
        assert.ok(lastRes.headers["ratelimit-limit"] || lastRes.headers["ratelimit-policy"], "Must include RateLimit headers");
        console.log("✔ Test 1 PASS: Agency login throttled with HTTP 429 after exceeding limit (15 attempts)");

        // -------------------------------------------------------------------------
        // 2. OTP GENERATION RATE LIMITING
        // -------------------------------------------------------------------------
        console.log("\n--- TEST SECTION 2: OTP Generation Rate Limiting ---");
        resetAllLimiters();

        // The default OTP limit is 5. Send 6 forgot-password requests.
        for (let i = 1; i <= 6; i++) {
            lastRes = await makeRequest("/api/v1/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: { email: `student${i}@test.com` }
            });
            if (i <= 5) {
                // Should not be 429 (might be 404 or 400 or 200 depending on account existence)
                assert.notStrictEqual(lastRes.status, 429, `Attempt ${i} should not be 429`);
            }
        }

        assert.strictEqual(lastRes.status, 429, "6th OTP attempt must be rejected with HTTP 429");
        assert.strictEqual(lastRes.body.code, "RATE_LIMIT_EXCEEDED");
        console.log("✔ Test 2 PASS: OTP request throttled with HTTP 429 after exceeding limit (5 requests)");

        // -------------------------------------------------------------------------
        // 3. OTP VERIFICATION RATE LIMITING
        // -------------------------------------------------------------------------
        console.log("\n--- TEST SECTION 3: OTP Verification Rate Limiting ---");
        resetAllLimiters();

        // The default OTP verification limit is 10. Send 11 invalid verification requests.
        for (let i = 1; i <= 11; i++) {
            lastRes = await makeRequest("/api/v1/auth/verify-reset-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: { email: "student@test.com", otp: "000000" }
            });
            if (i <= 10) {
                assert.notStrictEqual(lastRes.status, 429, `Attempt ${i} should not be 429`);
            }
        }

        assert.strictEqual(lastRes.status, 429, "11th OTP verification attempt must be rejected with HTTP 429");
        assert.strictEqual(lastRes.body.code, "RATE_LIMIT_EXCEEDED");
        console.log("✔ Test 3 PASS: OTP verification throttled with HTTP 429 after exceeding limit (10 attempts)");

        // -------------------------------------------------------------------------
        // 4. RESET & RECOVERY VERIFICATION
        // -------------------------------------------------------------------------
        console.log("\n--- TEST SECTION 4: Store Reset & Recovery ---");
        resetAllLimiters();

        // Immediate next attempt should succeed without 429
        const recoveredRes = await makeRequest("/api/v1/agencies/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { email: "attacker@random.com", password: "Password123" }
        });
        assert.notStrictEqual(recoveredRes.status, 429, "Should recover after reset");
        console.log("✔ Test 4 PASS: Rate limit store recovers cleanly after reset.");

        console.log("\n================================================================================");
        console.log("   ALL RATE LIMITING TESTS PASSED PERFECTLY! 🎉                                 ");
        console.log("================================================================================");

    } catch (err) {
        console.error("✘ Rate limiting test failed:", err);
        process.exit(1);
    } finally {
        if (server) {
            server.close();
        }
        process.exit(0);
    }
})();
