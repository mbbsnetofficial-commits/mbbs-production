"use strict";

const http = require("http");
const assert = require("assert");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", "config", "config.env") });
dotenv.config();

const app = require("../app");
const { connectDatabases, disconnectDatabases } = require("../config/database");
const Auth = require("../models/Auth");
const AuthSession = require("../models/AuthSession");
const Invite = require("../models/invite-models/Invite");
const InviteHistory = require("../models/invite-models/InviteHistory");
const StudentProfile = require("../models/invite-models/StudentProfile");

console.log("=================================================");
console.log("=== Running Student Portal Invite Module Tests ===");
console.log("=================================================");

const secretKey = process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";

// Test Student Identifiers
const studentAId = "STU_TEST_A_" + Date.now();
const studentBId = "STU_TEST_B_" + Date.now();
const userAObjectId = new mongoose.Types.ObjectId();
const userBObjectId = new mongoose.Types.ObjectId();
const sessionAObjectId = new mongoose.Types.ObjectId();
const sessionBObjectId = new mongoose.Types.ObjectId();

let tokenA;
let tokenB;

const makeRequest = (serverPort, path, method = "GET", headers = {}, postData = null) => {
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: "127.0.0.1",
            port: serverPort,
            path,
            method,
            headers
        }, (res) => {
            let body = "";
            res.on("data", chunk => body += chunk);
            res.on("end", () => {
                let parsed = null;
                try {
                    parsed = JSON.parse(body);
                } catch (_) {
                    parsed = body;
                }
                resolve({
                    statusCode: res.statusCode,
                    headers: res.headers,
                    body: parsed
                });
            });
        });
        req.on("error", reject);
        if (postData) {
            req.write(Buffer.isBuffer(postData) ? postData : (typeof postData === "string" ? postData : JSON.stringify(postData)));
        }
        req.end();
    });
};

const makeMultipartRequest = (serverPort, path, method = "POST", token, fieldName, filename, mimeType, fileBuffer) => {
    const boundary = "----WebKitFormBoundary" + Math.random().toString(36).substring(2);
    const head = `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`;
    const tail = `\r\n--${boundary}--\r\n`;
    const payload = Buffer.concat([Buffer.from(head, "utf8"), fileBuffer, Buffer.from(tail, "utf8")]);

    return makeRequest(serverPort, path, method, {
        "Authorization": `Bearer ${token}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
        "Content-Length": payload.length
    }, payload);
};

(async () => {
    let server;
    try {
        await connectDatabases();
        console.log("✔ Connected to MongoDB databases successfully");

        // Seed Test Auth & Session records for Student A and Student B
        await Auth.create([
            {
                _id: userAObjectId,
                student_id: studentAId,
                fullName: "Test Student A",
                firstName: "StudentA",
                lastName: "User",
                email: "studentA@test.com",
                token_version: 0,
                is_active: true
            },
            {
                _id: userBObjectId,
                student_id: studentBId,
                fullName: "Test Student B",
                firstName: "StudentB",
                lastName: "User",
                email: "studentB@test.com",
                token_version: 0,
                is_active: true
            }
        ]);

        await AuthSession.create([
            {
                _id: sessionAObjectId,
                user_id: userAObjectId,
                refresh_jti: "test-jti-a",
                refresh_token_hash: "test-hash-a",
                is_revoked: false,
                expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
            },
            {
                _id: sessionBObjectId,
                user_id: userBObjectId,
                refresh_jti: "test-jti-b",
                refresh_token_hash: "test-hash-b",
                is_revoked: false,
                expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
            }
        ]);

        // Generate JWT Access Tokens
        tokenA = jwt.sign({
            id: userAObjectId.toString(),
            student_id: studentAId,
            session_id: sessionAObjectId.toString(),
            token_type: "access",
            token_version: 0
        }, secretKey, { algorithm: "HS256", expiresIn: "1h" });

        tokenB = jwt.sign({
            id: userBObjectId.toString(),
            student_id: studentBId,
            session_id: sessionBObjectId.toString(),
            token_type: "access",
            token_version: 0
        }, secretKey, { algorithm: "HS256", expiresIn: "1h" });

        // Start local test server
        server = app.listen(0);
        const port = server.address().port;

        const authHeaderA = {
            "Authorization": `Bearer ${tokenA}`,
            "Content-Type": "application/json"
        };
        const authHeaderB = {
            "Authorization": `Bearer ${tokenB}`,
            "Content-Type": "application/json"
        };

        console.log("\n--- SECTION 1: STUDENT PROFILE APIS (1-4) ---");

        // 1. GET /api/v1/student/profile (Initial empty profile)
        let res = await makeRequest(port, "/api/v1/student/profile", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200, "Should return 200");
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.profileCompletion, 0);
        console.log("✔ Test 1 PASS: GET /api/v1/student/profile returns empty template for new student");

        // 2. POST /api/v1/student/profile (Create Profile)
        const newProfileData = {
            personal: {
                fullName: "Student A Test",
                firstName: "Student",
                lastName: "A",
                email: "studentA@test.com",
                phoneNumber: "+919876543210",
                city: "Chennai",
                country: "India"
            },
            academic: {
                twelfthMarks: 450,
                pcbPercentage: 88,
                twelfthBoard: "CBSE",
                schoolName: "Test School"
            },
            entrance: {
                neetScore: 560,
                neetQualified: true,
                neetYear: 2025
            },
            preferences: {
                preferredCountries: ["Russia", "Georgia"],
                preferredBudgetUsd: 30000,
                course: "MBBS"
            }
        };

        res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeaderA, newProfileData);
        assert.strictEqual(res.statusCode, 201, "Should return 201 Created");
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.profileCompletion, 100, "All 4 sections filled -> 100%");
        console.log("✔ Test 2 PASS: POST /api/v1/student/profile creates complete profile (100%)");

        // Duplicate POST should return 409
        res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeaderA, newProfileData);
        assert.strictEqual(res.statusCode, 409, "Duplicate POST should return 409 Conflict");
        console.log("✔ Test 2.1 PASS: Duplicate POST /api/v1/student/profile returns 409 Conflict");

        // 3. PUT /api/v1/student/profile (Partial Update)
        res = await makeRequest(port, "/api/v1/student/profile", "PUT", authHeaderA, {
            preferences: {
                preferredCountries: ["Russia", "Uzbekistan", "Kazakhstan"],
                preferredBudgetUsd: 35000
            }
        });
        assert.strictEqual(res.statusCode, 200, "Should return 200");
        assert.strictEqual(res.body.success, true);
        assert.deepStrictEqual(res.body.data.preferences.preferredCountries, ["Russia", "Uzbekistan", "Kazakhstan"]);
        console.log("✔ Test 3 PASS: PUT /api/v1/student/profile updates profile partially");

        // 4. GET /api/v1/student/profile/completion
        res = await makeRequest(port, "/api/v1/student/profile/completion", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.percentage, 100);
        assert.strictEqual(res.body.data.completedSections.length, 4);
        assert.strictEqual(res.body.data.missingSections.length, 0);
        console.log("✔ Test 4 PASS: GET /api/v1/student/profile/completion returns dynamic percentage and section breakdown");

        // 4.1 Non-image file rejection (PDF/text) -> 400
        const textBuffer = Buffer.from("this is a text file not an image", "utf8");
        res = await makeMultipartRequest(port, "/api/v1/student/profile/photo", "POST", tokenA, "photo", "document.txt", "text/plain", textBuffer);
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.error.code, "INVALID_FILE_TYPE");
        console.log("✔ Test 4.1 PASS: Non-image upload rejected with 400 INVALID_FILE_TYPE");

        // 4.2 Valid image upload (PNG) -> 200 (Cloudinary or buffer stream)
        const validPngBuffer = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
        res = await makeMultipartRequest(port, "/api/v1/student/profile/photo", "POST", tokenA, "photo", "avatar.png", "image/png", validPngBuffer);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.url || res.body.data.secure_url, "Should return uploaded Cloudinary url");
        console.log("✔ Test 4.2 PASS: POST /api/v1/student/profile/upload uploaded image to Cloudinary successfully");

        // 4.3 PUT /api/v1/student/profile/upload also works
        res = await makeMultipartRequest(port, "/api/v1/student/profile/upload", "POST", tokenA, "image", "doc_v2.png", "image/png", validPngBuffer);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        console.log("✔ Test 4.3 PASS: POST /api/v1/student/profile/upload updated image");

        console.log("\n--- SECTION 2: STUDENT INVITE APIS (5-11) ---");

        // Seed Invites for Student A and Student B
        const inviteA1 = await Invite.create({
            studentId: studentAId,
            organizationId: "ORG_001",
            organizationName: "Tbilisi State Medical University",
            organizationInfo: {
                country: "Georgia",
                city: "Tbilisi",
                tuition_fee_per_year_usd: 6000
            },
            title: "Direct Admission Invite for MBBS 2026",
            status: "PENDING"
        });

        const inviteA2 = await Invite.create({
            studentId: studentAId,
            organizationId: "ORG_002",
            organizationName: "Kazan Federal University",
            organizationInfo: {
                country: "Russia",
                city: "Kazan",
                tuition_fee_per_year_usd: 5500
            },
            title: "Scholarship Admission Invite",
            status: "PENDING"
        });

        const inviteA_Expired = await Invite.create({
            studentId: studentAId,
            organizationId: "ORG_003",
            organizationName: "Expired Medical University",
            title: "Expired Invite",
            status: "PENDING",
            expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000) // Yesterday
        });

        const inviteB1 = await Invite.create({
            studentId: studentBId,
            organizationId: "ORG_004",
            organizationName: "Bukhara State Medical Institute",
            title: "Exclusive Admission Invite for Student B",
            status: "PENDING"
        });

        // 5. GET /api/v1/student/invites (List Invites with Pagination)
        res = await makeRequest(port, "/api/v1/student/invites?page=1&limit=20", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.items.length, 3, "Student A has 3 invites");
        assert.strictEqual(res.body.data.pagination.total, 3);
        assert.strictEqual(res.body.data.pagination.page, 1);
        console.log("✔ Test 5 PASS: GET /api/v1/student/invites returns paginated invites");

        // Filter by status
        res = await makeRequest(port, "/api/v1/student/invites?status=PENDING", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.items.length, 3);
        console.log("✔ Test 5.1 PASS: GET /api/v1/student/invites status filtering works");

        // 6. GET /api/v1/student/invites/:inviteId
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA1._id}`, "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.organizationName, "Tbilisi State Medical University");
        console.log("✔ Test 6 PASS: GET /api/v1/student/invites/:inviteId returns single owned invite");

        // 7. POST /api/v1/student/invites/:inviteId/view (Mark as Viewed)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA1._id}/view`, "POST", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.status, "VIEWED");
        assert.ok(res.body.data.viewedAt, "Must have viewedAt timestamp");
        console.log("✔ Test 7 PASS: POST /api/v1/student/invites/:inviteId/view transitions PENDING -> VIEWED");

        // Idempotent view call
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA1._id}/view`, "POST", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.status, "VIEWED");
        console.log("✔ Test 7.1 PASS: POST /api/v1/student/invites/:inviteId/view is idempotent");

        // 8. POST /api/v1/student/invites/:inviteId/accept (Accept Invite)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA1._id}/accept`, "POST", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.status, "ACCEPTED");
        assert.ok(res.body.data.respondedAt, "Must have respondedAt timestamp");
        console.log("✔ Test 8 PASS: POST /api/v1/student/invites/:inviteId/accept transitions VIEWED -> ACCEPTED");

        // 9. POST /api/v1/student/invites/:inviteId/decline (Decline second invite)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA2._id}/decline`, "POST", authHeaderA, {
            reason: "FEE_TOO_HIGH",
            comment: "Looking for budget under $4000/yr"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.status, "DECLINED");
        assert.strictEqual(res.body.data.declineReason, "FEE_TOO_HIGH");
        console.log("✔ Test 9 PASS: POST /api/v1/student/invites/:inviteId/decline transitions PENDING -> DECLINED");

        // 10. GET /api/v1/student/invites/:inviteId/history
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA1._id}/history`, "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(Array.isArray(res.body.data), "Data should be an array of history events");
        assert.strictEqual(res.body.data.length, 2, "Should contain VIEWED and ACCEPTED events");
        const actions = res.body.data.map(h => h.action);
        assert.ok(actions.includes("INVITE_VIEWED"));
        assert.ok(actions.includes("INVITE_ACCEPTED"));
        console.log("✔ Test 10 PASS: GET /api/v1/student/invites/:inviteId/history returns complete audit trail");

        // 11. GET /api/v1/student/invites/summary
        res = await makeRequest(port, "/api/v1/student/invites/summary", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.total, 3);
        assert.strictEqual(res.body.data.accepted, 1);
        assert.strictEqual(res.body.data.declined, 1);
        assert.strictEqual(res.body.data.pending, 1); // inviteA_Expired was pending
        console.log("✔ Test 11 PASS: GET /api/v1/student/invites/summary returns live database aggregate statistics");

        console.log("\n--- SECTION 3: SECURITY, OWNERSHIP & ISOLATION TESTS ---");

        // Security Test 1: Student A cannot view Student B's invite (returns 404)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteB1._id}`, "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 404, "Must return 404 Not Found to conceal Student B's invite");
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.code, "INVITE_NOT_FOUND");
        console.log("✔ Security Test 1 PASS: Student A cannot view Student B's invite (404 Not Found)");

        // Security Test 2: Student A cannot accept Student B's invite (returns 404)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteB1._id}/accept`, "POST", authHeaderA);
        assert.strictEqual(res.statusCode, 404);
        console.log("✔ Security Test 2 PASS: Student A cannot accept Student B's invite (404 Not Found)");

        // Security Test 3: Student A cannot decline Student B's invite (returns 404)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteB1._id}/decline`, "POST", authHeaderA, { reason: "HACK" });
        assert.strictEqual(res.statusCode, 404);
        console.log("✔ Security Test 3 PASS: Student A cannot decline Student B's invite (404 Not Found)");

        // Security Test 4: Student A cannot view Student B's invite history (returns 404)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteB1._id}/history`, "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 404);
        console.log("✔ Security Test 4 PASS: Student A cannot view Student B's invite history (404 Not Found)");

        // Security Test 5: Student B cannot see Student A's profile
        res = await makeRequest(port, "/api/v1/student/profile", "GET", authHeaderB);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.profileCompletion, 0, "Student B has not created a profile yet");
        assert.deepStrictEqual(res.body.data.personal, {});
        console.log("✔ Security Test 5 PASS: Student B profile is completely isolated from Student A");

        // Security Test 6: Body studentId tampering is ignored
        res = await makeRequest(port, "/api/v1/student/profile", "PUT", authHeaderB, {
            studentId: studentAId, // Attempted hijacking
            personal: { fullName: "Hacker B" }
        });
        assert.strictEqual(res.statusCode, 200);
        // Verify Student A's profile was not changed
        const profileA = await StudentProfile.findOne({ studentId: studentAId });
        assert.strictEqual(profileA.personal.fullName, "Student A Test", "Student A profile must remain intact");
        console.log("✔ Security Test 6 PASS: Payload studentId tampering ignored, ownership strictly derived from auth");

        console.log("\n--- SECTION 4: BI-DIRECTIONAL ACCEPT/DECLINE & STATE PROTECTIONS ---");

        // Bi-directional Transition 1: ACCEPTED -> DECLINED (User can decline an already accepted offer)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA1._id}/decline`, "POST", authHeaderA, {
            reason: "CHANGED_MIND",
            comment: "Decided to explore other universities"
        });
        assert.strictEqual(res.statusCode, 200, "Should allow declining an already accepted invite");
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.status, "DECLINED");
        assert.strictEqual(res.body.data.declineReason, "CHANGED_MIND");
        console.log("✔ State Machine Test 1 PASS: ACCEPTED -> DECLINED transition succeeded (User declined accepted offer)");

        // Bi-directional Transition 2: DECLINED -> ACCEPTED (User can re-accept an already declined offer)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA2._id}/accept`, "POST", authHeaderA);
        assert.strictEqual(res.statusCode, 200, "Should allow accepting an already declined invite");
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.status, "ACCEPTED");
        console.log("✔ State Machine Test 2 PASS: DECLINED -> ACCEPTED transition succeeded (User re-accepted declined offer)");

        // Invalid Transition 3: Expired invite acceptance (409 Conflict)
        res = await makeRequest(port, `/api/v1/student/invites/${inviteA_Expired._id}/accept`, "POST", authHeaderA);
        assert.strictEqual(res.statusCode, 409);
        assert.strictEqual(res.body.code, "INVITE_EXPIRED");
        console.log("✔ State Machine Test 3 PASS: Expired invite acceptance rejected with 409 Conflict");

        // Error Handling: Invalid ObjectId param returns 400
        res = await makeRequest(port, "/api/v1/student/invites/invalid-id-123", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.code, "INVALID_INVITE_ID");
        console.log("✔ Error Handling Test PASS: Malformed inviteId returns 400 INVALID_INVITE_ID");

        // Error Handling: Missing auth token returns 401
        res = await makeRequest(port, "/api/v1/student/invites", "GET", {});
        assert.strictEqual(res.statusCode, 401);
        console.log("✔ Error Handling Test PASS: Unauthenticated request returns 401 Unauthorized");

        console.log("\n=================================================");
        console.log("🎉 ALL 11 STUDENT PORTAL INVITE APIS & SECURITY TESTS PASSED!");
        console.log("=================================================\n");

    } catch (error) {
        console.error("\n❌ TEST FAILED:", error);
        process.exitCode = 1;
    } finally {
        // Cleanup test data
        try {
            await Auth.deleteMany({ student_id: { $in: [studentAId, studentBId] } });
            await AuthSession.deleteMany({ _id: { $in: [sessionAObjectId, sessionBObjectId] } });
            await Invite.deleteMany({ studentId: { $in: [studentAId, studentBId] } });
            await InviteHistory.deleteMany({ studentId: { $in: [studentAId, studentBId] } });
            await StudentProfile.deleteMany({ studentId: { $in: [studentAId, studentBId] } });
        } catch (_) {}

        if (server) {
            server.close();
        }
        await disconnectDatabases();
    }
})();
