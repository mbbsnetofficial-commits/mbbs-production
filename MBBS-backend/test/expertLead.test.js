"use strict";

require("dotenv").config({ path: "./config/config.env" });
const http = require("http");
const assert = require("assert");
const jwt = require("jsonwebtoken");
const app = require("../app");
const { connectDatabases, disconnectDatabases } = require("../config/database");
const { getAdminSigningKey } = require("../config/adminAuth");
const PlatformAdmin = require("../model/neet-models/platformAdmin");
const ExpertLead = require("../model/cse-models/expertLead");

const makeRequest = (port, path, headers = {}, method = "GET", bodyObj = null) => {
    return new Promise((resolve, reject) => {
        const payload = bodyObj ? JSON.stringify(bodyObj) : null;
        const reqHeaders = { ...headers };
        if (payload) {
            reqHeaders["Content-Type"] = "application/json";
            reqHeaders["Content-Length"] = Buffer.byteLength(payload);
        }

        const req = http.request(
            { hostname: "127.0.0.1", port, path, method, headers: reqHeaders },
            (res) => {
                let raw = "";
                res.on("data", (chunk) => { raw += chunk; });
                res.on("end", () => {
                    let json = null;
                    try {
                        json = raw ? JSON.parse(raw) : null;
                    } catch {
                        json = null;
                    }
                    resolve({ statusCode: res.statusCode, headers: res.headers, body: raw, json });
                });
            }
        );
        req.on("error", reject);
        if (payload) req.write(payload);
        req.end();
    });
};

async function runTests() {
    console.log("=== Running CSE Expert Lead Fallback Tests (MBBS-backend) ===");
    await connectDatabases();

    let server;
    let createdLeadId = null;

    try {
        server = await new Promise((resolve) => {
            const s = app.listen(0, () => resolve(s));
        });
        const port = server.address().port;

        // 1. Unauthenticated admin request must be rejected with 401
        const unauthRes = await makeRequest(port, "/api/v1/cse/admin/expert-leads?page=1&limit=10");
        assert.strictEqual(unauthRes.statusCode, 401);
        assert.strictEqual(unauthRes.json?.code, "AUTH_REQUIRED");
        console.log("✔ Test 1 PASS: Unauthenticated GET /api/v1/cse/admin/expert-leads rejected with 401");

        // 2. CORS preflight must allow x-admin-key and Authorization from https://admin.mbbs.net
        const corsRes = await makeRequest(
            port,
            "/api/v1/cse/admin/expert-leads?page=1&limit=10",
            {
                Origin: "https://admin.mbbs.net",
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "authorization,x-admin-key"
            },
            "OPTIONS"
        );
        assert.strictEqual(corsRes.statusCode, 204);
        assert.strictEqual(corsRes.headers["access-control-allow-origin"], "https://admin.mbbs.net");
        const allowedHeaders = String(corsRes.headers["access-control-allow-headers"] || "").toLowerCase();
        assert.ok(allowedHeaders.includes("x-admin-key"), "CORS must allow x-admin-key");
        console.log("✔ Test 2 PASS: CORS preflight allows https://admin.mbbs.net + x-admin-key");

        // 3. Build active admin JWT
        const adminDoc = await PlatformAdmin.findOne({ is_active: true }).lean();
        assert.ok(adminDoc, "Expected at least one active PlatformAdmin in DB");
        const signingKey = getAdminSigningKey();
        const adminToken = jwt.sign(
            {
                id: String(adminDoc._id),
                role: adminDoc.role || "platform_admin",
                token_version: adminDoc.token_version ?? 0
            },
            signingKey.key,
            { algorithm: "HS256", expiresIn: "15m" }
        );
        const adminHeaders = {
            Authorization: `Bearer ${adminToken}`,
            "x-admin-key": "mbbs_admin_secret_key"
        };

        // 4. Authenticated GET /api/v1/cse/admin/expert-leads?page=1&limit=10
        const listRes = await makeRequest(
            port,
            "/api/v1/cse/admin/expert-leads?page=1&limit=10",
            adminHeaders,
            "GET"
        );
        assert.strictEqual(listRes.statusCode, 200);
        assert.strictEqual(listRes.json?.status, "success");
        assert.ok(Array.isArray(listRes.json?.data));
        assert.strictEqual(listRes.json?.page, 1);
        assert.strictEqual(listRes.json?.limit, 10);
        console.log(`✔ Test 3 PASS: Authenticated GET /api/v1/cse/admin/expert-leads returned ${listRes.json.data.length} leads (total=${listRes.json.total})`);

        // 5. Validation on public POST /api/v1/cse/expert-leads
        const badRes = await makeRequest(port, "/api/v1/cse/expert-leads", {}, "POST", { phone: "123" });
        assert.strictEqual(badRes.statusCode, 400);
        console.log("✔ Test 4 PASS: Invalid phone rejected with 400");

        // 6. Full admin CRUD lifecycle (create -> getById -> patch -> delete)
        const createRes = await makeRequest(
            port,
            "/api/v1/cse/admin/expert-leads",
            adminHeaders,
            "POST",
            {
                phone: "9998887776",
                country_code: "+91",
                source: "automated-test-suite",
                notes: "Synthetic verification lead"
            }
        );
        assert.strictEqual(createRes.statusCode, 201);
        createdLeadId = createRes.json?.data?._id;
        assert.ok(createdLeadId, "Expected created lead _id");

        const detailRes = await makeRequest(
            port,
            `/api/v1/cse/admin/expert-leads/${createdLeadId}`,
            adminHeaders,
            "GET"
        );
        assert.strictEqual(detailRes.statusCode, 200);
        assert.strictEqual(detailRes.json?.data?.phone, "9998887776");

        const patchRes = await makeRequest(
            port,
            `/api/v1/cse/admin/expert-leads/${createdLeadId}`,
            adminHeaders,
            "PATCH",
            { status: "in-progress", notes: "Updated during test" }
        );
        assert.strictEqual(patchRes.statusCode, 200);
        assert.strictEqual(patchRes.json?.data?.status, "in_progress");

        const deleteRes = await makeRequest(
            port,
            `/api/v1/cse/admin/expert-leads/${createdLeadId}`,
            adminHeaders,
            "DELETE"
        );
        assert.strictEqual(deleteRes.statusCode, 200);
        createdLeadId = null;
        console.log("✔ Test 5 PASS: Full admin expert-leads CRUD lifecycle (create -> get -> patch -> delete)");

        console.log("\nALL MBBS-BACKEND EXPERT LEAD TESTS PASSED! 🎉\n");
    } finally {
        if (createdLeadId) {
            await ExpertLead.deleteOne({ _id: createdLeadId }).catch(() => {});
        }
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
        await disconnectDatabases();
    }
}

runTests().catch((err) => {
    console.error("❌ Expert Lead Test Failed:", err);
    process.exit(1);
});
