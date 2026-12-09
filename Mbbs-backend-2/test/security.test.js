"use strict";

const http = require("http");
const assert = require("assert");
const app = require("../app");
const { hasUnsafeKey } = require("../middleware/security.middleware");

console.log("=== Running Security Unit Tests ===");

// 1. NoSQL Injection & Prototype Pollution unit tests
assert.strictEqual(hasUnsafeKey({ normal: "value" }), false);
assert.strictEqual(hasUnsafeKey({ "$gt": 0 }), true);
assert.strictEqual(hasUnsafeKey({ nested: { "$where": "sleep(1000)" } }), true);
assert.strictEqual(hasUnsafeKey({ "user.role": "admin" }), true);
assert.strictEqual(hasUnsafeKey(JSON.parse('{"__proto__": {"isAdmin": true}}')), true);
assert.strictEqual(hasUnsafeKey({ "prototype": {} }), true);
assert.strictEqual(hasUnsafeKey({ "constructor": {} }), true);
console.log("✔ NoSQL Injection & Prototype Pollution unit tests passed");

console.log("\n=== Running Security Integration HTTP Tests ===");

const server = app.listen(0, async () => {
    const port = server.address().port;

    const makeRequest = (path, method = "GET", headers = {}, data = null) => {
        return new Promise((resolve, reject) => {
            const req = http.request({
                hostname: "127.0.0.1",
                port,
                path,
                method,
                headers: {
                    ...(data ? { "Content-Type": "application/json" } : {}),
                    ...headers
                }
            }, (res) => {
                let body = "";
                res.on("data", chunk => body += chunk);
                res.on("end", () => {
                    let parsed = null;
                    try { parsed = JSON.parse(body); } catch {}
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        body: parsed || body
                    });
                });
            });
            req.on("error", reject);
            if (data) {
                req.write(typeof data === "string" ? data : JSON.stringify(data));
            }
            req.end();
        });
    };

    try {
        // Test 1: NoSQL Injection payload in POST body is blocked with 400
        let res = await makeRequest("/api/v1/cse/countries", "POST", {}, { "$gt": "" });
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.status, "fail");
        assert.strictEqual(res.body.message, "Request contains an unsafe field name.");
        console.log("✔ Test 1 PASS: NoSQL Injection payload in POST body blocked with 400");

        // Test 2: Prototype Pollution key in POST body is blocked with 400
        res = await makeRequest("/api/v1/cse/countries", "POST", { "Content-Type": "application/json" }, '{"__proto__": {"admin": true}}');
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.status, "fail");
        console.log("✔ Test 2 PASS: Prototype pollution in POST body blocked with 400");

        // Test 3: Malformed JSON body is handled cleanly with 400
        res = await makeRequest("/api/v1/cse/countries", "POST", { "Content-Type": "application/json" }, "{ invalid json ");
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.status, "fail");
        assert.strictEqual(res.body.message, "Request body contains invalid JSON.");
        console.log("✔ Test 3 PASS: Malformed JSON payload caught and returned 400");

        // Test 4: Basic Auth required on Swagger UI (/api-docs)
        res = await makeRequest("/api-docs", "GET");
        assert.strictEqual(res.statusCode, 401);
        assert.ok(res.headers["www-authenticate"], "Must send WWW-Authenticate header");
        console.log("✔ Test 4 PASS: /api-docs protected with HTTP Basic Auth (401)");

        // Test 5: Basic Auth required on /api-docs.json & /openapi.json
        res = await makeRequest("/api-docs.json", "GET");
        assert.strictEqual(res.statusCode, 401);
        res = await makeRequest("/openapi.json", "GET");
        assert.strictEqual(res.statusCode, 401);
        console.log("✔ Test 5 PASS: OpenAPI spec endpoints protected with HTTP Basic Auth (401)");

        // Test 6: Valid Basic Auth on /api-docs succeeds
        const validBasicAuth = `Basic ${Buffer.from("admin:sas1627").toString("base64")}`;
        res = await makeRequest("/openapi.json", "GET", { "Authorization": validBasicAuth });
        assert.strictEqual(res.statusCode, 200);
        assert.ok(res.body.openapi, "OpenAPI specification JSON returned");
        console.log("✔ Test 6 PASS: Valid Basic Auth granted access to OpenAPI spec");

        // Test 7: Security Headers (Helmet, COEP, Permissions-Policy, CSP)
        res = await makeRequest("/health", "GET");
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.headers["x-powered-by"], undefined, "X-Powered-By must be masked");
        assert.strictEqual(res.headers["cross-origin-embedder-policy"], "require-corp");
        assert.ok(res.headers["permissions-policy"], "Permissions-Policy header must be present");
        assert.ok(res.headers["content-security-policy"], "Content-Security-Policy header must be present");
        console.log("✔ Test 7 PASS: Security Headers (COEP, CSP, Permissions-Policy, X-Powered-By masking) verified");

        // Test 8: Admin 404 handler for nonexistent admin routes
        res = await makeRequest("/api/v1/admin/nonexistent-route", "GET");
        assert.strictEqual(res.statusCode, 404);
        assert.strictEqual(res.body.message, "Admin route not found. Check the API URL and HTTP method.");
        console.log("✔ Test 8 PASS: Admin fallback 404 handler verified");

        console.log("\nALL API SECURITY INTEGRATION TESTS PASSED CLEANLY! 🎉");
    } catch (err) {
        console.error("\n❌ SECURITY TEST FAILED:", err);
        process.exitCode = 1;
    } finally {
        server.close();
    }
});
