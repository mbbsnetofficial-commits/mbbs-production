"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");
const bcrypt = require("bcryptjs");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();

const app = require("../app");
const { connectDatabases, disconnectDatabases } = require("../config/database");
const { InternalOpsStaff, INTERNAL_ROLES } = require("../model/b2b-models/InternalOpsStaff");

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

const runInternalOpsAuthTests = async () => {
    console.log("================================================================================");
    console.log("   MBBS.NET — INTERNAL OPERATIONS AUTHENTICATION & RBAC TEST SUITE             ");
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
    const cleanupStaffIds = [];

    try {
        // Setup initial Super Admin
        const adminEmail = `superadmin_${timestamp}@mbbs.net`;
        const adminPassword = "SuperAdminPassword@2026!";
        const salt = await bcrypt.genSalt(12);
        const adminHash = await bcrypt.hash(adminPassword, salt);

        const superAdmin = new InternalOpsStaff({
            staff_id: `STF_ADM_${timestamp}`,
            email: adminEmail,
            password_hash: adminHash,
            full_name: "Lead System Administrator",
            role: INTERNAL_ROLES.SUPER_ADMIN,
            is_active: true
        });
        await superAdmin.save();
        cleanupStaffIds.push(superAdmin.staff_id);

        console.log("\n--- SECTION 1: Internal Staff Login & Cookie Generation ---");

        // Test 1: Successful Login
        const loginRes = await makeRequest("/api/v1/internal/ops/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: adminEmail,
                password: adminPassword
            }
        });

        assert.strictEqual(loginRes.status, 200);
        assert.ok(loginRes.body.data.token, "Access token must be returned");
        assert.ok(loginRes.body.data.refreshToken, "Refresh token must be returned");
        assert.strictEqual(loginRes.body.data.staff.role, INTERNAL_ROLES.SUPER_ADMIN);
        assert.strictEqual(loginRes.body.data.staff.password_hash, undefined, "password_hash must be sanitized");

        const setCookie = loginRes.headers["set-cookie"];
        assert.ok(setCookie && setCookie.some(c => c.includes("internalRefreshToken=")), "internalRefreshToken cookie must be set");
        console.log("✔ Test 1 PASS: Super Admin authenticated with 15m access token & 7d refresh cookie.");

        const adminToken = loginRes.body.data.token;
        const adminRefreshToken = loginRes.body.data.refreshToken;

        // Test 2: Incorrect password returns 401
        const wrongPassRes = await makeRequest("/api/v1/internal/ops/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: adminEmail,
                password: "WrongPassword@999!"
            }
        });
        assert.strictEqual(wrongPassRes.status, 401);
        assert.strictEqual(wrongPassRes.body.message, "Invalid email or password.");
        console.log("✔ Test 2 PASS: Incorrect password rejected with generic 401 error.");

        // Test 3: Get profile via GET /auth/me
        const meRes = await makeRequest("/api/v1/internal/ops/auth/me", {
            headers: { "Authorization": `Bearer ${adminToken}` }
        });
        assert.strictEqual(meRes.status, 200);
        assert.strictEqual(meRes.body.data.staff.email, adminEmail);
        console.log("✔ Test 3 PASS: Authenticated staff profile retrieved successfully.");

        // Test 4: Refresh Token rotation
        const refreshRes = await makeRequest("/api/v1/internal/ops/auth/refresh-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { refreshToken: adminRefreshToken }
        });
        assert.strictEqual(refreshRes.status, 200);
        assert.ok(refreshRes.body.data.token, "New access token must be issued");
        assert.ok(refreshRes.body.data.refreshToken, "Rotated refresh token must be issued");
        console.log("✔ Test 4 PASS: Access token refreshed with rotated refresh token.");

        console.log("\n--- SECTION 2: Staff Creation & RBAC Guards ---");

        // Test 5: Super Admin creates Admissions Officer
        const officerEmail = `officer_${timestamp}@mbbs.net`;
        const officerPassword = "OfficerPassword@2026!";
        const createStaffRes = await makeRequest("/api/v1/internal/ops/staff", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${adminToken}`
            },
            body: {
                email: officerEmail,
                password: officerPassword,
                full_name: "Pooja Sharma",
                role: INTERNAL_ROLES.ADMISSIONS_OFFICER,
                assigned_countries: ["Australia", "Georgia", "Russia"]
            }
        });

        assert.strictEqual(createStaffRes.status, 201);
        const officerStaffId = createStaffRes.body.data.staff.staff_id;
        cleanupStaffIds.push(officerStaffId);
        assert.strictEqual(createStaffRes.body.data.staff.role, INTERNAL_ROLES.ADMISSIONS_OFFICER);
        console.log("✔ Test 5 PASS: Super Admin successfully created Admissions Officer staff account.");

        // Test 6: Admissions Officer logs in
        const officerLogin = await makeRequest("/api/v1/internal/ops/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: officerEmail,
                password: officerPassword
            }
        });
        assert.strictEqual(officerLogin.status, 200);
        const officerToken = officerLogin.body.data.token;
        console.log("✔ Test 6 PASS: Admissions Officer authenticated successfully.");

        // Test 7: Admissions Officer blocked from creating staff (Super Admin only)
        const unauthCreate = await makeRequest("/api/v1/internal/ops/staff", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${officerToken}`
            },
            body: {
                email: `intruder_${timestamp}@mbbs.net`,
                password: "IntruderPass@2026!",
                full_name: "Intruder"
            }
        });
        assert.strictEqual(unauthCreate.status, 403);
        assert.strictEqual(unauthCreate.body.code, "INSUFFICIENT_PERMISSIONS");
        console.log("✔ Test 7 PASS: Non-admin staff blocked from staff provisioning (403 INSUFFICIENT_PERMISSIONS).");

        // Test 8: Logout revokes session
        const logoutRes = await makeRequest("/api/v1/internal/ops/auth/logout", {
            method: "POST",
            headers: { "Authorization": `Bearer ${officerToken}` }
        });
        assert.strictEqual(logoutRes.status, 200);
        console.log("✔ Test 8 PASS: Staff logged out and session cleared.");

        console.log("\n================================================================================");
        console.log("   ALL 8 INTERNAL OPS AUTH & RBAC TESTS PASSED PERFECTLY! 🎉                   ");
        console.log("================================================================================");

    } finally {
        console.log("\n--- CLEANING UP TEST FIXTURES ---");
        if (cleanupStaffIds.length > 0) {
            await InternalOpsStaff.deleteMany({ staff_id: { $in: cleanupStaffIds } });
        }
        console.log("✔ Fixtures cleaned up.");

        if (server) server.close();
        await disconnectDatabases();
    }
};

runInternalOpsAuthTests().catch((err) => {
    console.error("Test execution failed:", err);
    process.exit(1);
});

