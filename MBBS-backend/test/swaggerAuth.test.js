"use strict";

require("dotenv").config({ path: "config/config.env" });
const http = require("http");
const assert = require("assert");
const app = require("../app");

console.log("================================================================================");
console.log("   MBBS.NET — SWAGGER AUTHENTICATION SECURITY TEST SUITE                       ");
console.log("================================================================================");

let server;
let baseUrl;

const makeRequest = (path, headers = {}) => {
    return new Promise((resolve, reject) => {
        const url = new URL(path, baseUrl);
        const req = http.request(url, {
            method: "GET",
            headers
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
        req.end();
    });
};

(async () => {
    try {
        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const port = server.address().port;
                baseUrl = `http://127.0.0.1:${port}`;
                console.log(`✔ Test server listening on ${baseUrl}`);
                resolve();
            });
        });

        // 1. Unauthenticated request to /api-docs must be rejected with 401
        let res = await makeRequest("/api-docs");
        assert.strictEqual(res.status, 401, "Unauthenticated /api-docs should be 401");
        assert.ok(res.headers["www-authenticate"], "Must return WWW-Authenticate header");
        console.log("✔ Test 1 PASS: Unauthenticated Swagger access rejected with HTTP 401 & WWW-Authenticate header.");

        // 2. Invalid password must be rejected with 401
        const invalidAuth = `Basic ${Buffer.from("admin:WrongPassword123!").toString("base64")}`;
        res = await makeRequest("/openapi.json", { "Authorization": invalidAuth });
        assert.strictEqual(res.status, 401, "Invalid password should be 401");
        console.log("✔ Test 2 PASS: Incorrect password rejected with HTTP 401.");

        // 3. Valid configured credentials accepted with 200
        const validPassword = process.env.SWAGGER_PASSWORD || "sas1627";
        const validUser = process.env.SWAGGER_USER || "admin";
        const validAuth = `Basic ${Buffer.from(`${validUser}:${validPassword}`).toString("base64")}`;
        res = await makeRequest("/openapi.json", { "Authorization": validAuth });
        assert.strictEqual(res.status, 200, "Valid credentials should return 200");
        assert.strictEqual(typeof res.body, "object", "Should return JSON schema");
        console.log("✔ Test 3 PASS: Explicitly configured SWAGGER_PASSWORD accepted with HTTP 200.");

        // 4. Missing SWAGGER_PASSWORD fails securely with 503
        const originalPassword = process.env.SWAGGER_PASSWORD;
        delete process.env.SWAGGER_PASSWORD;
        try {
            res = await makeRequest("/openapi.json", { "Authorization": validAuth });
            assert.strictEqual(res.status, 503, "Missing SWAGGER_PASSWORD must fail securely with HTTP 503");
            assert.strictEqual(res.body.code, "SWAGGER_AUTH_NOT_CONFIGURED");
            assert.strictEqual(res.body.status, "fail");
            // Must not leak any password in response
            assert.strictEqual(JSON.stringify(res.body).includes("sas1627"), false);
            console.log("✔ Test 4 PASS: Missing SWAGGER_PASSWORD fails securely with HTTP 503 and zero secret disclosure.");
        } finally {
            process.env.SWAGGER_PASSWORD = originalPassword;
        }

        // 5. Malformed Authorization header handling
        res = await makeRequest("/openapi.json", { "Authorization": "Basic !!!invalid_base64@@@" });
        assert.strictEqual(res.status, 401, "Malformed Authorization header should fail with 401");
        console.log("✔ Test 5 PASS: Malformed Basic Auth header handled securely (HTTP 401).");

        console.log("\n================================================================================");
        console.log("   ALL SWAGGER AUTHENTICATION TESTS PASSED PERFECTLY! 🎉                       ");
        console.log("================================================================================");

    } catch (err) {
        console.error("✘ Swagger auth test failed:", err);
        process.exit(1);
    } finally {
        if (server) server.close();
        process.exit(0);
    }
})();
