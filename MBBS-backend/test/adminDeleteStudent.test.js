"use strict";

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "config", "config.env") });
const http = require("http");
const assert = require("assert");
const mongoose = require("mongoose");
const app = require("../app");
const { connectDatabases } = require("../config/database");
const Auth = require("../model/neet-models/auth");
const StudentProfile = require("../model/neet-models/studentProfile");
const adminControlController = require("../controllers/neet-controller/adminControl.controller");

console.log("=== Running Platform Admin Revoke Access & Delete Student Tests ===");

assert.strictEqual(
    typeof adminControlController.deleteStudent,
    "function",
    "adminControlController.deleteStudent must be a function"
);

const createMockRes = () => {
    const res = { statusCode: 200, payload: null };
    res.status = code => {
        res.statusCode = code;
        return res;
    };
    res.json = body => {
        res.payload = body;
        return res;
    };
    return res;
};

const server = app.listen(0, async () => {
    const port = server.address().port;

    const makeRequest = (reqPath, method = "DELETE", headers = {}) =>
        new Promise((resolve, reject) => {
            const req = http.request(
                {
                    hostname: "127.0.0.1",
                    port,
                    path: reqPath,
                    method,
                    headers: { "Content-Type": "application/json", ...headers }
                },
                res => {
                    let data = "";
                    res.on("data", chunk => (data += chunk));
                    res.on("end", () => {
                        let parsed = null;
                        try {
                            parsed = JSON.parse(data);
                        } catch {
                            parsed = data;
                        }
                        resolve({ statusCode: res.statusCode, body: parsed });
                    });
                }
            );
            req.on("error", reject);
            req.end();
        });

    let createdUserId = null;
    let createdStudentId = null;

    try {
        // 1. Route security checks (must NOT return 404; must enforce 401 admin auth)
        const unauthRes = await makeRequest("/api/v1/admin/students/6af746caf8ecb889dfa9dedd", "DELETE");
        assert.strictEqual(unauthRes.statusCode, 401, "Unauthenticated DELETE must return 401 (route exists)");
        assert.strictEqual(unauthRes.body.code, "AUTH_REQUIRED");
        console.log("✔ Test 1 PASS: DELETE /api/v1/admin/students/:studentId route registered and requires admin auth (401)");

        const badTokenRes = await makeRequest(
            "/api/v1/admin/students/6af746caf8ecb889dfa9dedd",
            "DELETE",
            { Authorization: "Bearer invalid.token.value" }
        );
        assert.strictEqual(badTokenRes.statusCode, 401, "Invalid admin token must return 401");
        console.log("✔ Test 2 PASS: Invalid admin token rejected with 401");

        // 2. Database integration checks when DB is available
        if (process.env.CONNECTION_STRING) {
            if (mongoose.connection.readyState === 0) {
                await connectDatabases();
            }

            const suffix = Date.now();
            const phone = `+9199${String(suffix).slice(-8)}`;
            createdStudentId = `STU_TEST_DEL_${suffix}`;

            const user = await Auth.create({
                student_id: createdStudentId,
                fullName: "Temp Revoke Test Student",
                phoneNumber: phone,
                is_active: true
            });
            createdUserId = user._id.toString();

            await StudentProfile.create({
                student_id: createdStudentId,
                full_name: "Temp Revoke Test Student",
                phone_number: phone,
                is_active: true
            });

            // Delete using Mongo _id (same ID format sent by Admin-MBBS UI)
            const deleteRes = createMockRes();
            await adminControlController.deleteStudent(
                { params: { studentId: createdUserId }, body: {}, admin: { id: "test-admin" } },
                deleteRes
            );

            assert.strictEqual(deleteRes.statusCode, 200, `Expected 200 deleting student, got ${deleteRes.statusCode}`);
            assert.strictEqual(deleteRes.payload.status, "success");
            assert.strictEqual(deleteRes.payload.data.deleted, true);
            assert.strictEqual(deleteRes.payload.data.student_id, createdStudentId);

            const authAfter = await Auth.findById(createdUserId).lean();
            const profileAfter = await StudentProfile.findOne({ student_id: createdStudentId }).lean();
            assert.strictEqual(authAfter, null, "Auth record must be deleted from database");
            assert.strictEqual(profileAfter, null, "StudentProfile record must be deleted from database");
            console.log("✔ Test 3 PASS: deleteStudent purged Auth + StudentProfile from database using Mongo _id");

            // Non-existent student returns 404
            const notFoundRes = createMockRes();
            await adminControlController.deleteStudent(
                { params: { studentId: createdUserId }, body: {}, admin: { id: "test-admin" } },
                notFoundRes
            );
            assert.strictEqual(notFoundRes.statusCode, 404);
            console.log("✔ Test 4 PASS: Deleting non-existent student returns 404");

            createdUserId = null;
        }

        console.log("\nALL ADMIN DELETE STUDENT TESTS PASSED SUCCESSFULLY! 🎉\n");
    } catch (err) {
        console.error("❌ Admin delete student test failed:", err);
        process.exitCode = 1;
    } finally {
        if (createdUserId) {
            await Auth.findByIdAndDelete(createdUserId).catch(() => {});
        }
        if (createdStudentId) {
            await StudentProfile.deleteMany({ student_id: createdStudentId }).catch(() => {});
        }
        server.close();
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect().catch(() => {});
        }
        process.exit(process.exitCode || 0);
    }
});
