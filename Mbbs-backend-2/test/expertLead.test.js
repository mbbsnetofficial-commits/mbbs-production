"use strict";

const http = require("http");
const assert = require("assert");
const app = require("../app");

console.log("=== Running Expert Lead & Admin API Integration Tests ===");

const server = app.listen(0, async () => {
    const port = server.address().port;

    const makeRequest = (path, headers = {}, method = "GET", postData = null) => {
        return new Promise((resolve, reject) => {
            const req = http.request({
                hostname: "127.0.0.1",
                port,
                path,
                method,
                headers
            }, (res) => {
                let body = "";
                res.on("data", chunk => body += chunk);
                res.on("end", () => resolve({
                    statusCode: res.statusCode,
                    headers: res.headers,
                    body
                }));
            });
            req.on("error", reject);
            if (postData) {
                req.write(postData);
            }
            req.end();
        });
    };

    try {
        // Test 1: Reject empty / invalid phone number
        const resInvalid = await makeRequest(
            "/api/v1/cse/expert-leads",
            { "Content-Type": "application/json" },
            "POST",
            JSON.stringify({ phone: "123" })
        );
        assert.strictEqual(resInvalid.statusCode, 400);
        const invalidData = JSON.parse(resInvalid.body);
        assert(invalidData.message.includes("10-digit"));
        console.log("✔ Test 1 PASS: Short/invalid mobile number rejected with 400");

        // Test 2: Reject missing phone number
        const resMissing = await makeRequest(
            "/api/v1/cse/expert-leads",
            { "Content-Type": "application/json" },
            "POST",
            JSON.stringify({})
        );
        assert.strictEqual(resMissing.statusCode, 400);
        console.log("✔ Test 2 PASS: Missing mobile number rejected with 400");

        // Test 3: Admin GET route is mounted
        const resAdmin = await makeRequest(
            "/api/v1/cse/admin/expert-leads",
            {},
            "GET"
        );
        assert.notStrictEqual(resAdmin.statusCode, 404);
        console.log("✔ Test 3 PASS: Admin GET /expert-leads route is correctly mounted and reachable");

        // Test 4: Admin PATCH route is mounted (not 404)
        const resPatch = await makeRequest(
            "/api/v1/cse/admin/expert-leads/507f1f77bcf86cd799439011",
            { "Content-Type": "application/json" },
            "PATCH",
            JSON.stringify({ status: "in_progress", notes: "Test note" })
        );
        assert.notStrictEqual(resPatch.statusCode, 404);
        console.log("✔ Test 4 PASS: Admin PATCH /expert-leads/:id route is correctly mounted and reachable");

        // Test 5: Admin PUT route is mounted (not 404)
        const resPut = await makeRequest(
            "/api/v1/cse/admin/expert-leads/507f1f77bcf86cd799439011",
            { "Content-Type": "application/json" },
            "PUT",
            JSON.stringify({ status: "contacted", notes: "Updated note" })
        );
        assert.notStrictEqual(resPut.statusCode, 404);
        console.log("✔ Test 5 PASS: Admin PUT /expert-leads/:id route is correctly mounted and reachable");

        // Test 6: Admin DELETE route is mounted (not 404)
        const resDel = await makeRequest(
            "/api/v1/cse/admin/expert-leads/507f1f77bcf86cd799439011",
            {},
            "DELETE"
        );
        assert.notStrictEqual(resDel.statusCode, 404);
        console.log("✔ Test 6 PASS: Admin DELETE /expert-leads/:id route is correctly mounted and reachable");

        // Test 7: Admin POST /expert-leads route is mounted (not 404)
        const resPostAdmin = await makeRequest(
            "/api/v1/cse/admin/expert-leads",
            { "Content-Type": "application/json" },
            "POST",
            JSON.stringify({ phone: "123" })
        );
        assert.strictEqual(resPostAdmin.statusCode, 400); // properly validated
        console.log("✔ Test 7 PASS: Admin POST /expert-leads route is mounted and validates phone");

        console.log("\nALL EXPERT LEAD INTEGRATION TESTS PASSED CLEANLY! 🎉");
    } catch (err) {
        console.error("❌ TEST FAILED:", err);
        process.exitCode = 1;
    } finally {
        server.close();
    }
});
