"use strict";

const http = require("http");
const assert = require("assert");
const app = require("../app");

console.log("=== Running Endpoint & Schema Security Tests ===");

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

    const authHeader = `Basic ${Buffer.from("admin:sas1627").toString("base64")}`;

    try {
        // Test 1: GET /health returns minimal status info without leaking secrets
        let res = await makeRequest("/health");
        assert.strictEqual(res.statusCode, 200);
        const healthObj = JSON.parse(res.body);
        assert.strictEqual(healthObj.status, "success");
        assert.ok(healthObj.timestamp, "Must include timestamp");
        assert.strictEqual(healthObj.password, undefined, "Must not leak internal passwords");
        assert.strictEqual(healthObj.connectionString, undefined, "Must not leak database connection strings");
        console.log("✔ Test 1 PASS: /health returns minimal status info without sensitive disclosures");

        // Test 2: GET /api-docs without auth returns 401 Unauthorized
        res = await makeRequest("/api-docs");
        assert.strictEqual(res.statusCode, 401);
        assert.ok(res.headers["www-authenticate"], "Must return WWW-Authenticate header");
        console.log("✔ Test 2 PASS: /api-docs requires HTTP Basic Authentication (401 Unauthorized)");

        // Test 3: GET /api-docs.json with basic auth returns OpenAPI JSON schema
        res = await makeRequest("/api-docs.json", { "Authorization": authHeader });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.headers["content-type"].includes("application/json"), true);
        const openapiObj = JSON.parse(res.body);
        assert.ok(openapiObj.openapi || openapiObj.swagger, "Must contain openapi or swagger schema definition");
        console.log("✔ Test 3 PASS: /api-docs.json exposed and accessible with basic auth");

        // Test 4: Request containing NoSQL Injection key (e.g. $gt) is rejected with 400 Bad Request
        const unsafePayload = JSON.stringify({ "$gt": "" });
        res = await makeRequest("/api/v1/cse/recommendations", {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(unsafePayload)
        }, "POST", unsafePayload);
        assert.strictEqual(res.statusCode, 400);
        const unsafeObj = JSON.parse(res.body);
        assert.strictEqual(unsafeObj.status, "fail");
        assert.strictEqual(unsafeObj.message, "Request contains an unsafe field name.");
        console.log("✔ Test 4 PASS: NoSQL operator injection payload ($gt) rejected with 400 Bad Request");

        // Test 5: Malformed JSON body is rejected with 400 Bad Request
        const malformedJson = "{ invalid_json: ";
        res = await makeRequest("/api/v1/cse/recommendations", {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(malformedJson)
        }, "POST", malformedJson);
        assert.strictEqual(res.statusCode, 400);
        const malformedObj = JSON.parse(res.body);
        assert.strictEqual(malformedObj.status, "fail");
        assert.strictEqual(malformedObj.message, "Request body contains invalid JSON.");
        console.log("✔ Test 5 PASS: Malformed JSON request body rejected gracefully");

        console.log("\nALL ENDPOINT SECURITY TESTS PASSED SUCCESSFULLY! 🎉");
    } catch (err) {
        console.error("\n❌ ENDPOINT TEST FAILED:", err);
        process.exitCode = 1;
    } finally {
        server.close();
    }
});
