"use strict";

const http = require("http");
const assert = require("assert");
const app = require("../app");

console.log("=== Running Chatbot Integration & Endpoint Tests ===");

const server = app.listen(0, async () => {
    const port = server.address().port;

    const makePostRequest = (path, bodyObj) => {
        return new Promise((resolve, reject) => {
            const data = JSON.stringify(bodyObj);
            const req = http.request({
                hostname: "127.0.0.1",
                port,
                path,
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Content-Length": Buffer.byteLength(data)
                }
            }, (res) => {
                let body = "";
                res.on("data", chunk => body += chunk);
                res.on("end", () => resolve({
                    statusCode: res.statusCode,
                    headers: res.headers,
                    body: JSON.parse(body)
                }));
            });
            req.on("error", reject);
            req.write(data);
            req.end();
        });
    };

    try {
        // Test 1: Missing prompt returns 400 on /api/v1/chatbot
        const resMissing = await makePostRequest("/api/v1/chatbot", {});
        assert.strictEqual(resMissing.statusCode, 400);
        assert.strictEqual(resMissing.body.success, false);
        assert.strictEqual(resMissing.body.message, "Prompt is required");
        console.log("✔ Test 1 Passed: Missing prompt returns 400 validation error.");

        // Test 2: Endpoint /api/v1/chatbot/chat works cleanly
        const resMissingChat = await makePostRequest("/api/v1/chatbot/chat", {});
        assert.strictEqual(resMissingChat.statusCode, 400);
        assert.strictEqual(resMissingChat.body.success, false);
        console.log("✔ Test 2 Passed: /api/v1/chatbot/chat endpoint is active and handles validation.");

        console.log("\n🎉 ALL CHATBOT ENDPOINT TESTS PASSED SUCCESSFULLY!");
    } catch (err) {
        console.error("❌ Test Failed:", err);
        process.exitCode = 1;
    } finally {
        server.close();
    }
});
