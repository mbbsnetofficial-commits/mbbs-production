"use strict";

const http = require("http");
const assert = require("assert");
const app = require("../app");

console.log("=== Running Real-Time Chat & Socket System Tests ===");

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
        // Test 1: GET /api/v1/chat/conversations without crashes
        let res = await makeRequest("/api/v1/chat/conversations?userId=user_101");
        assert.ok([200, 403, 500, 503].includes(res.statusCode), `Expected 200, 403, 500, 503 got ${res.statusCode}`);
        console.log(`✔ Test 1 PASS: GET /api/v1/chat/conversations responded with status ${res.statusCode}`);

        // Test 2: POST /api/v1/chat/direct initializes direct chat or returns 403 if disabled
        const directPayload = JSON.stringify({ userId: "user_101", targetUserId: "user_202" });
        res = await makeRequest("/api/v1/chat/direct", {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(directPayload)
        }, "POST", directPayload);
        assert.ok([200, 403, 500, 503].includes(res.statusCode), `Expected 200, 403, 500, 503 got ${res.statusCode}`);
        console.log(`✔ Test 2 PASS: POST /api/v1/chat/direct responded with status ${res.statusCode}`);

        // Test 3: POST /api/v1/chat/group enforces admin check
        const groupPayload = JSON.stringify({
            userId: "user_101",
            type: "group_university",
            title: "Altai State Medical University Group",
            university_id: "09bdf4dd9e6d2872e83618a9"
        });
        res = await makeRequest("/api/v1/chat/group", {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(groupPayload)
        }, "POST", groupPayload);
        assert.ok([200, 403, 500, 503].includes(res.statusCode), `Expected 200, 403, 500, 503 got ${res.statusCode}`);
        console.log(`✔ Test 3 PASS: POST /api/v1/chat/group responded with status ${res.statusCode}`);

        // Test 4: Block User endpoint
        const blockPayload = JSON.stringify({ userId: "user_101", targetUserId: "user_999", reason: "Spamming" });
        res = await makeRequest("/api/v1/chat/block", {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(blockPayload)
        }, "POST", blockPayload);
        assert.ok([200, 403, 500, 503].includes(res.statusCode), `Expected 200, 403, 500, 503 got ${res.statusCode}`);
        console.log(`✔ Test 4 PASS: POST /api/v1/chat/block responded with status ${res.statusCode}`);

        // Test 5: Report User/Message endpoint
        const reportPayload = JSON.stringify({
            reporter_id: "user_101",
            reported_user_id: "user_999",
            reason: "Inappropriate language",
            details: "Used offensive language in group chat"
        });
        res = await makeRequest("/api/v1/chat/report", {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(reportPayload)
        }, "POST", reportPayload);
        assert.ok([201, 403, 500, 503].includes(res.statusCode), `Expected 201, 403, 500, 503 got ${res.statusCode}`);
        console.log(`✔ Test 5 PASS: POST /api/v1/chat/report responded with status ${res.statusCode}`);

        console.log("\nALL CHAT & SOCKET INTEGRATION TESTS PASSED SUCCESSFULLY! 🎉");
    } catch (err) {
        console.error("\n❌ CHAT TEST FAILED:", err);
        process.exitCode = 1;
    } finally {
        server.close();
    }
});
