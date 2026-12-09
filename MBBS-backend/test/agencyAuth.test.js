"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");
const jwt = require("jsonwebtoken");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();

const app = require("../app");
const { connectDatabases, disconnectDatabases } = require("../config/database");
const { Agency } = require("../model/b2b-models/Agency");
const { AgencyMember, AGENCY_ROLES, MEMBER_STATUS } = require("../model/b2b-models/AgencyMember");

let server;
let baseUrl;

const makeRequest = (endpoint, options = {}) => {
    return new Promise((resolve, reject) => {
        const url = new URL(endpoint, baseUrl);
        const reqOptions = {
            method: options.method || "GET",
            headers: options.headers || {},
            timeout: 10000
        };

        const req = http.request(url, reqOptions, (res) => {
            let body = "";
            res.on("data", (chunk) => (body += chunk));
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
        req.on("timeout", () => {
            req.destroy();
            reject(new Error("Request timed out"));
        });

        if (options.body) {
            req.write(typeof options.body === "string" ? options.body : JSON.stringify(options.body));
        }
        req.end();
    });
};

const runAgencyAuthTests = async () => {
    console.log("================================================================================");
    console.log("   MBBS.NET — B2B AGENCY AUTHENTICATION & INVITATION WORKFLOW TEST SUITE       ");
    console.log("================================================================================");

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

    const timestamp = Date.now();
    const cleanupAgencyIds = [];
    const cleanupMemberEmails = [];

    try {
        // -------------------------------------------------------------------------
        // SECTION 1: Agency Setup & Standard Login
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 1: Agency Registration & Direct Login ---");

        const regRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Global Auth Agency ${timestamp} Ltd`,
                brand_name: `AuthAg_${timestamp}`,
                registration_number: `REG-AUTH-${timestamp}`,
                country: "India",
                city: "Mumbai",
                primary_contact: {
                    name: "Vikram Malhotra",
                    email: `vikram_${timestamp}@authagency.com`,
                    phone: "+919811223344"
                },
                password: "SecurePass123!"
            }
        });

        assert.strictEqual(regRes.status, 201, `Expected 201 on agency registration, got ${regRes.status}`);
        const agencyId = regRes.body.data.agency.agency_id;
        cleanupAgencyIds.push(agencyId);
        cleanupMemberEmails.push(`vikram_${timestamp}@authagency.com`);

        // Test 1: Successful Login via POST /api/v1/auth/agency/login
        const loginRes = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: `vikram_${timestamp}@authagency.com`,
                password: "SecurePass123!"
            }
        });

        assert.strictEqual(loginRes.status, 200);
        assert.ok(loginRes.body.data.token, "Access token must be returned");
        assert.ok(loginRes.body.data.refreshToken, "Refresh token must be returned in data");
        assert.strictEqual(loginRes.body.data.user.email, `vikram_${timestamp}@authagency.com`);
        assert.strictEqual(loginRes.body.data.user.role, "AGENCY_OWNER");

        // Verify Set-Cookie header contains refreshToken
        const setCookie = loginRes.headers["set-cookie"];
        assert.ok(setCookie && setCookie.some(c => c.includes("refreshToken=")), "HTTP-only refreshToken cookie must be set");
        console.log("✔ Test 1 PASS: Agency Owner successfully authenticated via POST /api/v1/auth/agency/login with access token & refresh cookie.");

        const ownerToken = loginRes.body.data.token;
        const ownerRefreshToken = loginRes.body.data.refreshToken;

        // -------------------------------------------------------------------------
        // SECTION 2: Security Boundaries & Invalid Credentials
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 2: Invalid Credentials & Enumeration Protection ---");

        // Test 2: Incorrect password returns 401
        const wrongPassRes = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: `vikram_${timestamp}@authagency.com`,
                password: "WrongPassword123!"
            }
        });
        assert.strictEqual(wrongPassRes.status, 401);
        assert.strictEqual(wrongPassRes.body.message, "Invalid email or password.");
        console.log("✔ Test 2 PASS: Incorrect password rejected with generic 401.");

        // Test 3: Non-existent user returns 401 (Prevent enumeration)
        const fakeUserRes = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: `nonexistent_${timestamp}@gmail.com`,
                password: "SecurePass123!"
            }
        });
        assert.strictEqual(fakeUserRes.status, 401);
        assert.strictEqual(fakeUserRes.body.message, "Invalid email or password.");
        console.log("✔ Test 3 PASS: Non-existent user rejected with identical generic 401 error.");

        // -------------------------------------------------------------------------
        // SECTION 3: Token Refresh & Rotation
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 3: Refresh Token Rotation ---");

        // Test 4: Refresh Access Token using valid refresh token
        const refreshRes = await makeRequest("/api/v1/auth/agency/refresh-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { refreshToken: ownerRefreshToken }
        });

        assert.strictEqual(refreshRes.status, 200);
        assert.ok(refreshRes.body.data.token, "New access token must be issued");
        assert.ok(refreshRes.body.data.refreshToken, "Rotated refresh token must be issued");
        console.log("✔ Test 4 PASS: Token successfully refreshed with automatic refresh token rotation.");

        const rotatedRefreshToken = refreshRes.body.data.refreshToken;

        // Test 5: Invalid/tampered refresh token rejected
        const badRefreshRes = await makeRequest("/api/v1/auth/agency/refresh-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { refreshToken: "tampered.jwt.token" }
        });
        assert.strictEqual(badRefreshRes.status, 401);
        console.log("✔ Test 5 PASS: Tampered refresh token rejected with 401.");

        // -------------------------------------------------------------------------
        // SECTION 4: Logout & Session Invalidation
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 4: Member Logout & Session Revocation ---");

        // Test 6: Logout
        const logoutRes = await makeRequest("/api/v1/auth/agency/logout", {
            method: "POST",
            headers: { "Authorization": `Bearer ${ownerToken}` }
        });
        assert.strictEqual(logoutRes.status, 200);
        console.log("✔ Test 6 PASS: Member logged out successfully.");

        // Test 7: Previously valid refresh token fails after logout (token_version incremented)
        const postLogoutRefresh = await makeRequest("/api/v1/auth/agency/refresh-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { refreshToken: rotatedRefreshToken }
        });
        assert.strictEqual(postLogoutRefresh.status, 401);
        console.log("✔ Test 7 PASS: Post-logout refresh token strictly invalidated via token_version check (401).");

        // -------------------------------------------------------------------------
        // SECTION 5: Credential Request / Invitation Workflow
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 5: Credential Request & Member Invitation ---");

        // Re-login owner to get fresh active token
        const freshLogin = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: `vikram_${timestamp}@authagency.com`,
                password: "SecurePass123!"
            }
        });
        const activeOwnerToken = freshLogin.body.data.token;

        const invitedEmail = `counsellor_${timestamp}@authagency.com`;
        cleanupMemberEmails.push(invitedEmail);

        // Test 8: Agency Owner requests credentials / invites new team member
        const inviteRes = await makeRequest("/api/v1/auth/agency/request-credentials", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${activeOwnerToken}`
            },
            body: {
                email: invitedEmail,
                full_name: "Sneha Kapur",
                phone: "+919899887766",
                role: "AGENCY_COUNSELOR",
                designation: "Senior Admissions Counsellor"
            }
        });

        assert.strictEqual(inviteRes.status, 201);
        assert.ok(inviteRes.body.data.invitation_token, "Invitation raw token must be returned");
        assert.ok(inviteRes.body.data.invite_link, "Activation link must be returned");
        assert.strictEqual(inviteRes.body.data.member.status, "PENDING_INVITE");
        const invitationToken = inviteRes.body.data.invitation_token;
        console.log("✔ Test 8 PASS: Credential request generated secure activation token & invite link.");

        // Test 9: Logging in before activation is blocked
        const prematureLogin = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: invitedEmail,
                password: "RandomPassword123!"
            }
        });
        assert.strictEqual(prematureLogin.status, 401);
        assert.strictEqual(prematureLogin.body.code, "ACCOUNT_PENDING_ACTIVATION");
        console.log("✔ Test 9 PASS: Login before account activation rejected with 401 (ACCOUNT_PENDING_ACTIVATION).");

        // -------------------------------------------------------------------------
        // SECTION 6: Account Activation & Password Setup
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 6: Account Activation (Set Password) ---");

        // Test 10: Weak password rejected
        const weakPassRes = await makeRequest("/api/v1/auth/agency/set-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                token: invitationToken,
                new_password: "weak"
            }
        });
        assert.strictEqual(weakPassRes.status, 400);
        console.log("✔ Test 10 PASS: Weak password rejected by complexity enforcement (400).");

        // Test 11: Valid password setup activates account
        const activateRes = await makeRequest("/api/v1/auth/agency/set-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                token: invitationToken,
                new_password: "StrongPass@2026!"
            }
        });

        assert.strictEqual(activateRes.status, 200);
        assert.ok(activateRes.body.data.token, "Initial session access token issued");
        assert.strictEqual(activateRes.body.data.user.status, "ACTIVE");
        console.log("✔ Test 11 PASS: Account activated and password configured successfully with initial session token.");

        // Test 12: Token cannot be reused
        const reuseTokenRes = await makeRequest("/api/v1/auth/agency/set-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                token: invitationToken,
                new_password: "StrongPass@2026!"
            }
        });
        assert.strictEqual(reuseTokenRes.status, 400);
        console.log("✔ Test 12 PASS: Reusing activation token strictly blocked (400).");

        // Test 13: Activated member can log in directly
        const invitedMemberLogin = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: invitedEmail,
                password: "StrongPass@2026!"
            }
        });
        assert.strictEqual(invitedMemberLogin.status, 200);
        assert.strictEqual(invitedMemberLogin.body.data.user.email, invitedEmail);
        console.log("✔ Test 13 PASS: Activated team member successfully logs in with configured password.");

        // -------------------------------------------------------------------------
        // SECTION 7: Forgot & Reset Password Flow
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 7: Forgot & Reset Password Flow ---");

        // Test 14: Forgot password request
        const forgotRes = await makeRequest("/api/v1/auth/agency/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { email: invitedEmail }
        });
        assert.strictEqual(forgotRes.status, 200);
        assert.ok(forgotRes.body.data.reset_token, "Reset token returned for dev/testing");
        const resetToken = forgotRes.body.data.reset_token;
        console.log("✔ Test 14 PASS: Password reset token successfully generated.");

        // Test 15: Reset password with token
        const resetRes = await makeRequest("/api/v1/auth/agency/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                token: resetToken,
                new_password: "BrandNewPass@999!"
            }
        });
        assert.strictEqual(resetRes.status, 200);
        console.log("✔ Test 15 PASS: Password reset confirmed with HTTP 200.");

        // Test 16: Login with new password succeeds
        const newPassLogin = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: invitedEmail,
                password: "BrandNewPass@999!"
            }
        });
        assert.strictEqual(newPassLogin.status, 200);
        console.log("✔ Test 16 PASS: Successfully authenticated using updated password.");

        // Test 17: Old password fails
        const oldPassLogin = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: invitedEmail,
                password: "StrongPass@2026!"
            }
        });
        assert.strictEqual(oldPassLogin.status, 401);
        console.log("✔ Test 17 PASS: Previous password rejected (401).");

        // Test 17B: In production, forgot-password strictly omits reset token (V-01 validation)
        const prevEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = "production";
        const prodForgotRes = await makeRequest("/api/v1/auth/agency/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { email: invitedEmail }
        });
        process.env.NODE_ENV = prevEnv;
        assert.strictEqual(prodForgotRes.status, 200);
        assert.strictEqual(prodForgotRes.body.data.reset_token, undefined, "Production must NOT leak reset_token in response");
        assert.strictEqual(prodForgotRes.body.data.reset_link, undefined, "Production must NOT leak reset_link in response");
        console.log("✔ Test 17B PASS: Production mode strictly strips reset_token from JSON response (V-01 verified).");

        // -------------------------------------------------------------------------
        // SECTION 8: Account Suspension
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 8: Account Suspension Enforcement ---");

        // Suspend member
        await AgencyMember.updateOne(
            { email: invitedEmail },
            { $set: { status: MEMBER_STATUS.SUSPENDED, is_active: false } }
        );

        // Test 18: Suspended member blocked from login
        const suspendedLogin = await makeRequest("/api/v1/auth/agency/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: invitedEmail,
                password: "BrandNewPass@999!"
            }
        });
        assert.strictEqual(suspendedLogin.status, 403);
        assert.strictEqual(suspendedLogin.body.code, "ACCOUNT_SUSPENDED");
        console.log("✔ Test 18 PASS: Suspended team member strictly rejected with 403 (ACCOUNT_SUSPENDED).");

        console.log("\n================================================================================");
        console.log("   ALL 18 AGENCY AUTHENTICATION & INVITATION TESTS PASSED PERFECTLY! 🎉        ");
        console.log("================================================================================");

    } finally {
        console.log("\n--- CLEANING UP TEST FIXTURES ---");
        if (cleanupAgencyIds.length > 0) {
            await Agency.deleteMany({ agency_id: { $in: cleanupAgencyIds } });
        }
        if (cleanupMemberEmails.length > 0) {
            await AgencyMember.deleteMany({ email: { $in: cleanupMemberEmails } });
        }
        console.log("✔ Fixtures cleaned up.");

        if (server) server.close();
        await disconnectDatabases();
    }
};

runAgencyAuthTests().catch((err) => {
    console.error("Test execution failed:", err);
    process.exit(1);
});

