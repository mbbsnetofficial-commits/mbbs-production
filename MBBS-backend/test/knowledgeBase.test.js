"use strict";

require("dotenv").config({ path: "./config/config.env" });
const http = require("http");
const assert = require("assert");
const app = require("../app");
const { connectDatabases, disconnectDatabases } = require("../config/database");

const makeRequest = (port, path, method = "GET", bodyObj = null) => {
    return new Promise((resolve, reject) => {
        const payload = bodyObj ? JSON.stringify(bodyObj) : null;
        const headers = payload
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(payload)
            }
            : {};

        const req = http.request(
            { hostname: "127.0.0.1", port, path, method, headers },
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
    console.log("=== Running KnowledgeBase Multi-Collection CSE Tests (MBBS-backend) ===");
    await connectDatabases();

    let server;
    try {
        server = await new Promise((resolve) => {
            const s = app.listen(0, () => resolve(s));
        });
        const port = server.address().port;

        // 1. GET /stats
        const statsRes = await makeRequest(port, "/api/v1/knowledge-base/stats", "GET");
        assert.strictEqual(statsRes.statusCode, 200);
        assert.strictEqual(statsRes.json?.success, true);
        assert.ok(statsRes.json.data.totalCountries > 0);
        assert.ok(statsRes.json.data.totalUniversities > 0);
        console.log(`✔ Test 1 PASS: GET /stats returned ${statsRes.json.data.totalCountries} countries, ${statsRes.json.data.totalUniversities} universities`);

        // 2. GET /search
        const searchRes = await makeRequest(port, "/api/v1/knowledge-base/search?q=Georgia", "GET");
        assert.strictEqual(searchRes.statusCode, 200);
        assert.strictEqual(searchRes.json?.success, true);
        assert.ok(Array.isArray(searchRes.json.data.universities));
        console.log(`✔ Test 2 PASS: GET /search?q=Georgia returned ${searchRes.json.data.universities.length} universities`);

        // 3. POST /sync
        const syncRes = await makeRequest(port, "/api/v1/knowledge-base/sync", "POST");
        assert.strictEqual(syncRes.statusCode, 200);
        assert.strictEqual(syncRes.json?.success, true);
        console.log("✔ Test 3 PASS: POST /sync succeeded");

        // 4. Empty prompt validation
        const emptyRes = await makeRequest(port, "/api/v1/knowledge-base/chat", "POST", { prompt: "" });
        assert.strictEqual(emptyRes.statusCode, 400);
        assert.strictEqual(emptyRes.json?.code, "MISSING_PROMPT");
        console.log("✔ Test 4 PASS: Empty prompt rejected with 400 MISSING_PROMPT");

        // 5. Fast greeting path
        const greetRes = await makeRequest(port, "/api/v1/knowledge-base/chat", "POST", { prompt: "hi" });
        assert.strictEqual(greetRes.statusCode, 200);
        assert.strictEqual(greetRes.json?.success, true);
        assert.ok(greetRes.json.data.response.length > 0);
        console.log("✔ Test 5 PASS: POST /chat greeting responded cleanly");

        // 6. Live grounded AI response
        const chatRes = await makeRequest(port, "/api/v1/knowledge-base/chat", "POST", {
            prompt: "List medical universities in Georgia with tuition fees."
        });
        assert.strictEqual(chatRes.statusCode, 200);
        assert.strictEqual(chatRes.json?.success, true);
        assert.ok(chatRes.json.data.response.length > 50);
        assert.ok(chatRes.json.data.groundedSourcesCount.universities > 0);
        console.log("✔ Test 6 PASS: POST /chat returned grounded AI response");

        console.log("\nALL MBBS-BACKEND KNOWLEDGE BASE TESTS PASSED! 🎉\n");
    } finally {
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
        await disconnectDatabases();
    }
}

runTests().catch((err) => {
    console.error("❌ KnowledgeBase Test Failed:", err);
    process.exit(1);
});
