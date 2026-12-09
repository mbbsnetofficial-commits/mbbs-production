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
const InviteTemplate = require("../models/invite-models/InviteTemplate");
const OrganizationNotification = require("../models/invite-models/OrganizationNotification");
const OrganizationProfile = require("../models/invite-models/OrganizationProfile");
const StudentProfile = require("../models/invite-models/StudentProfile");

console.log("=========================================================");
console.log("=== Running University / Organization Portal Tests ======");
console.log("=========================================================");

const secretKey = process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";

// Test Identifiers
const orgAId = "ORG_TEST_A_" + Date.now();
const orgBId = "ORG_TEST_B_" + Date.now();
const student1Id = "STU_ORGTEST_1_" + Date.now();
const student2Id = "STU_ORGTEST_2_" + Date.now();

const userOrgAId = new mongoose.Types.ObjectId();
const userOrgBId = new mongoose.Types.ObjectId();
const sessionOrgAId = new mongoose.Types.ObjectId();
const sessionOrgBId = new mongoose.Types.ObjectId();

let tokenOrgA;
let tokenOrgB;

const makeRequest = (serverPort, reqPath, method = "GET", headers = {}, postData = null) => {
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: "127.0.0.1",
            port: serverPort,
            path: reqPath,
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
            req.write(typeof postData === "string" ? postData : JSON.stringify(postData));
        }
        req.end();
    });
};

(async () => {
    let server;
    try {
        await connectDatabases();
        console.log("✔ Connected to MongoDB databases successfully");

        // Seed Auth records for Organization A and Organization B
        await Auth.create([
            {
                _id: userOrgAId,
                student_id: orgAId,
                fullName: "Tbilisi Medical University Admin",
                token_version: 0,
                is_active: true
            },
            {
                _id: userOrgBId,
                student_id: orgBId,
                fullName: "Kazan Federal University Admin",
                token_version: 0,
                is_active: true
            }
        ]);

        await AuthSession.create([
            {
                _id: sessionOrgAId,
                user_id: userOrgAId,
                refresh_jti: "test-jti-org-a",
                refresh_token_hash: "test-hash-org-a",
                is_revoked: false,
                expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
            },
            {
                _id: sessionOrgBId,
                user_id: userOrgBId,
                refresh_jti: "test-jti-org-b",
                refresh_token_hash: "test-hash-org-b",
                is_revoked: false,
                expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
            }
        ]);

        // Generate JWT Access Tokens with organizationId
        tokenOrgA = jwt.sign({
            id: userOrgAId.toString(),
            organizationId: orgAId,
            session_id: sessionOrgAId.toString(),
            token_type: "access",
            token_version: 0
        }, secretKey, { algorithm: "HS256", expiresIn: "1h" });

        tokenOrgB = jwt.sign({
            id: userOrgBId.toString(),
            organizationId: orgBId,
            session_id: sessionOrgBId.toString(),
            token_type: "access",
            token_version: 0
        }, secretKey, { algorithm: "HS256", expiresIn: "1h" });

        // Seed Test Student Profiles for discovery testing
        await StudentProfile.create([
            {
                studentId: student1Id,
                student_id: student1Id,
                personal: {
                    fullName: "Ananya Sharma",
                    firstName: "Ananya",
                    lastName: "Sharma",
                    city: "Delhi",
                    country: "India",
                    nationality: "Indian"
                },
                academic: {
                    tenthMarks: 480,
                    twelfthMarks: 470,
                    pcbPercentage: 94,
                    twelfthBoard: "CBSE"
                },
                entrance: {
                    neetScore: 610,
                    neetYear: 2025,
                    neetQualified: true
                },
                preferences: {
                    preferredCountries: ["Georgia", "Russia"],
                    preferredBudgetUsd: 25000,
                    course: "MBBS"
                },
                profileCompletion: 100
            },
            {
                studentId: student2Id,
                student_id: student2Id,
                personal: {
                    fullName: "Rahul Verma",
                    firstName: "Rahul",
                    lastName: "Verma",
                    city: "Mumbai",
                    country: "India",
                    nationality: "Indian"
                },
                academic: {
                    tenthMarks: 450,
                    twelfthMarks: 440,
                    pcbPercentage: 86,
                    twelfthBoard: "Maharashtra State Board"
                },
                entrance: {
                    neetScore: 520,
                    neetYear: 2025,
                    neetQualified: true
                },
                preferences: {
                    preferredCountries: ["Uzbekistan", "Kazakhstan"],
                    preferredBudgetUsd: 20000,
                    course: "MBBS"
                },
                profileCompletion: 90
            }
        ]);

        // Start server
        server = app.listen(0);
        const port = server.address().port;

        const authHeaderOrgA = {
            "Authorization": `Bearer ${tokenOrgA}`,
            "Content-Type": "application/json"
        };
        const authHeaderOrgB = {
            "Authorization": `Bearer ${tokenOrgB}`,
            "Content-Type": "application/json"
        };

        console.log("\n--- SECTION 1: DASHBOARD SUMMARY API (1) ---");

        // 1. GET /api/v1/organization/dashboard/summary
        let res = await makeRequest(port, "/api/v1/organization/dashboard/summary", "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.totalStudents >= 2);
        assert.strictEqual(res.body.data.invitesSent, 0);
        console.log("✔ Test 1 PASS: GET /api/v1/organization/dashboard/summary returns initial metrics");

        console.log("\n--- SECTION 2: STUDENT DISCOVERY APIS (2 - 3) ---");

        // 2. GET /api/v1/organization/students (Search & Filter)
        res = await makeRequest(port, "/api/v1/organization/students?country=Georgia&minNeetScore=550", "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.items.length >= 1);
        const discovered = res.body.data.items.find(s => s.studentId === student1Id);
        assert.ok(discovered, "Should find student1 with Georgia preference & high NEET");
        assert.strictEqual(discovered.personal.fullName, "Ananya Sharma");
        assert.strictEqual(discovered.password, undefined, "Sensitive auth fields must never be exposed");
        console.log("✔ Test 2 PASS: GET /api/v1/organization/students returns filtered privacy-safe students");

        // 2.1 Auto-Discovery 50% Threshold Test
        const studentPartialId = "STU_PARTIAL_" + Date.now();
        await StudentProfile.create({
            studentId: studentPartialId,
            student_id: studentPartialId,
            personal: { fullName: "Incomplete Profile Student", city: "Chennai", country: "India" },
            profileCompletion: 25 // Under 50% threshold
        });

        res = await makeRequest(port, "/api/v1/organization/students", "GET", authHeaderOrgA);
        const partialFoundBefore = res.body.data.items.find(s => s.studentId === studentPartialId);
        assert.strictEqual(partialFoundBefore, undefined, "Student with <50% completion must NOT be discoverable to universities");

        // Now update student to 50% completion
        await StudentProfile.updateOne({ studentId: studentPartialId }, { $set: { profileCompletion: 50, academic: { tenthMarks: 400, tenthBoard: "CBSE" } } });
        res = await makeRequest(port, "/api/v1/organization/students", "GET", authHeaderOrgA);
        const partialFoundAfter = res.body.data.items.find(s => s.studentId === studentPartialId);
        assert.ok(partialFoundAfter, "Student with >=50% completion must AUTOMATICALLY become discoverable to universities");
        console.log("✔ Test 2.1 PASS: Automatic university discovery triggered at 50% profile completion threshold");

        // 3. GET /api/v1/organization/students/:studentId
        res = await makeRequest(port, `/api/v1/organization/students/${student1Id}`, "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.personal.firstName, "Ananya");
        assert.strictEqual(res.body.data.entrance.neetScore, 610);
        console.log("✔ Test 3 PASS: GET /api/v1/organization/students/:studentId returns student profile");

        console.log("\n--- SECTION 3: TEMPLATE APIS (8 - 12) ---");

        // 10. POST /api/v1/organization/templates (Create Template)
        const templatePayload = {
            name: "Direct MBBS Invitation 2026",
            subject: "Direct MBBS Admission Offer - Tbilisi State Medical University",
            message: "Dear candidate, based on your academic profile, we would like to invite you for direct enrollment."
        };
        res = await makeRequest(port, "/api/v1/organization/templates", "POST", authHeaderOrgA, templatePayload);
        assert.strictEqual(res.statusCode, 201);
        assert.strictEqual(res.body.success, true);
        const templateA1 = res.body.data;
        assert.strictEqual(templateA1.name, templatePayload.name);
        console.log("✔ Test 4 PASS: POST /api/v1/organization/templates creates template");

        // 8. GET /api/v1/organization/templates
        res = await makeRequest(port, "/api/v1/organization/templates", "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.items.length, 1);
        console.log("✔ Test 5 PASS: GET /api/v1/organization/templates lists organization's templates");

        // 9. GET /api/v1/organization/templates/:templateId
        res = await makeRequest(port, `/api/v1/organization/templates/${templateA1._id}`, "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.name, templatePayload.name);
        console.log("✔ Test 6 PASS: GET /api/v1/organization/templates/:templateId returns single template");

        // 11. PUT /api/v1/organization/templates/:templateId
        res = await makeRequest(port, `/api/v1/organization/templates/${templateA1._id}`, "PUT", authHeaderOrgA, {
            name: "Updated MBBS Invitation 2026"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.name, "Updated MBBS Invitation 2026");
        console.log("✔ Test 7 PASS: PUT /api/v1/organization/templates/:templateId updates template");

        console.log("\n--- SECTION 4: INVITE APIS (4 - 7) ---");

        // 4. POST /api/v1/organization/invites (Send Invite using Template)
        const sendInvitePayload = {
            studentId: student1Id,
            templateId: templateA1._id,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        };
        res = await makeRequest(port, "/api/v1/organization/invites", "POST", authHeaderOrgA, sendInvitePayload);
        assert.strictEqual(res.statusCode, 201);
        assert.strictEqual(res.body.success, true);
        const inviteA1 = res.body.data;
        assert.strictEqual(inviteA1.studentId, student1Id);
        assert.strictEqual(inviteA1.subject, "Direct MBBS Admission Offer - Tbilisi State Medical University", "Should snapshot subject from template");
        assert.strictEqual(inviteA1.status, "PENDING");
        console.log("✔ Test 8 PASS: POST /api/v1/organization/invites sends invite with template snapshot");

        // 5. Duplicate Active Invite Protection
        res = await makeRequest(port, "/api/v1/organization/invites", "POST", authHeaderOrgA, sendInvitePayload);
        assert.strictEqual(res.statusCode, 409, "Must return 409 Conflict for duplicate active invite");
        assert.strictEqual(res.body.error.code, "ACTIVE_INVITE_EXISTS");
        console.log("✔ Test 9 PASS: Duplicate active invite rejected with 409 ACTIVE_INVITE_EXISTS");

        // 6. GET /api/v1/organization/invites (List Org Invites)
        res = await makeRequest(port, "/api/v1/organization/invites?page=1&limit=20&status=PENDING", "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.items.length, 1);
        assert.strictEqual(res.body.data.pagination.total, 1);
        console.log("✔ Test 10 PASS: GET /api/v1/organization/invites lists sent invites");

        // 6. GET /api/v1/organization/invites/:inviteId (Details with audit history)
        res = await makeRequest(port, `/api/v1/organization/invites/${inviteA1._id}`, "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data._id, inviteA1._id);
        assert.ok(res.body.data.history.length >= 1, "Should include history audit trail");
        assert.ok(res.body.data.student, "Should include student profile snapshot");
        console.log("✔ Test 11 PASS: GET /api/v1/organization/invites/:inviteId returns invite with audit history & student details");

        // 7. POST /api/v1/organization/invites/:inviteId/cancel (Cancel Invite)
        res = await makeRequest(port, `/api/v1/organization/invites/${inviteA1._id}/cancel`, "POST", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.status, "CANCELLED");
        assert.ok(res.body.data.cancelledAt, "Must record cancelledAt timestamp");
        console.log("✔ Test 12 PASS: POST /api/v1/organization/invites/:inviteId/cancel transitions PENDING -> CANCELLED");

        // Cannot cancel already cancelled invite / state transition protection
        res = await makeRequest(port, `/api/v1/organization/invites/${inviteA1._id}/cancel`, "POST", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200, "Idempotent cancellation succeeds");
        console.log("✔ Test 13 PASS: Repeat cancellation is safely idempotent");

        // 12. DELETE /api/v1/organization/templates/:templateId (Soft Delete Template)
        res = await makeRequest(port, `/api/v1/organization/templates/${templateA1._id}`, "DELETE", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.deleted, true);

        // Historical invite retains its snapshotted subject and message
        const historicalInvite = await Invite.findById(inviteA1._id);
        assert.strictEqual(historicalInvite.subject, "Direct MBBS Admission Offer - Tbilisi State Medical University");
        console.log("✔ Test 14 PASS: Template soft-delete preserves historical invite message snapshot");

        console.log("\n--- SECTION 5: NOTIFICATION APIS (13 - 16) ---");

        // 13. GET /api/v1/organization/notifications
        res = await makeRequest(port, "/api/v1/organization/notifications", "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.ok(res.body.data.items.length >= 1, "Should have notifications generated from invite send & cancel");
        const notification1 = res.body.data.items[0];
        console.log("✔ Test 15 PASS: GET /api/v1/organization/notifications returns event notifications");

        // 14. GET /api/v1/organization/notifications/unread-count
        res = await makeRequest(port, "/api/v1/organization/notifications/unread-count", "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.ok(res.body.data.count >= 1);
        console.log("✔ Test 16 PASS: GET /api/v1/organization/notifications/unread-count returns unread count");

        // 15. PATCH /api/v1/organization/notifications/:notificationId/read
        res = await makeRequest(port, `/api/v1/organization/notifications/${notification1._id}/read`, "PATCH", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.read, true);
        console.log("✔ Test 17 PASS: PATCH /api/v1/organization/notifications/:id/read marks single notification as read");

        // 16. PATCH /api/v1/organization/notifications/read-all
        res = await makeRequest(port, "/api/v1/organization/notifications/read-all", "PATCH", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        console.log("✔ Test 18 PASS: PATCH /api/v1/organization/notifications/read-all marks all notifications read");

        console.log("\n--- SECTION 6: ORGANIZATION PROFILE APIS (17 - 18) ---");

        // 17. GET /api/v1/organization/profile (Initial profile)
        res = await makeRequest(port, "/api/v1/organization/profile", "GET", authHeaderOrgA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.organizationId, orgAId);
        console.log("✔ Test 19 PASS: GET /api/v1/organization/profile returns organization profile");

        // 18. PUT /api/v1/organization/profile (Update Profile)
        const profileUpdatePayload = {
            name: "Tbilisi State Medical University",
            country: "Georgia",
            city: "Tbilisi",
            description: "Leading European state medical university established in 1918.",
            website: "https://tsmu.edu",
            contactEmail: "admissions@tsmu.edu",
            tuitionFeeMinUsd: 6000,
            accreditations: ["WHO", "WFME", "NMC", "FAIMER"]
        };
        res = await makeRequest(port, "/api/v1/organization/profile", "PUT", authHeaderOrgA, profileUpdatePayload);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.name, "Tbilisi State Medical University");
        assert.strictEqual(res.body.data.tuitionFeeMinUsd, 6000);
        console.log("✔ Test 20 PASS: PUT /api/v1/organization/profile updates organization profile");

        console.log("\n--- SECTION 7: CROSS-TENANT ISOLATION & SECURITY TESTS ---");

        // Security 1: Org B cannot access Org A's invite (returns 404)
        res = await makeRequest(port, `/api/v1/organization/invites/${inviteA1._id}`, "GET", authHeaderOrgB);
        assert.strictEqual(res.statusCode, 404, "Must return 404 Not Found to prevent data leakage across organizations");
        console.log("✔ Security Test 1 PASS: Org B cannot access Org A's invite (404 Not Found)");

        // Security 2: Org B cannot cancel Org A's invite (returns 404)
        res = await makeRequest(port, `/api/v1/organization/invites/${inviteA1._id}/cancel`, "POST", authHeaderOrgB);
        assert.strictEqual(res.statusCode, 404);
        console.log("✔ Security Test 2 PASS: Org B cannot cancel Org A's invite (404 Not Found)");

        // Security 3: Org B cannot access Org A's template (returns 404)
        res = await makeRequest(port, `/api/v1/organization/templates/${templateA1._id}`, "GET", authHeaderOrgB);
        assert.strictEqual(res.statusCode, 404);
        console.log("✔ Security Test 3 PASS: Org B cannot access Org A's template (404 Not Found)");

        // Security 4: Org B cannot read Org A's notifications (returns 404)
        res = await makeRequest(port, `/api/v1/organization/notifications/${notification1._id}/read`, "PATCH", authHeaderOrgB);
        assert.strictEqual(res.statusCode, 404);
        console.log("✔ Security Test 4 PASS: Org B cannot mark Org A's notifications as read (404 Not Found)");

        // Security 5: Unauthenticated request returns 401
        res = await makeRequest(port, "/api/v1/organization/dashboard/summary", "GET", {});
        assert.strictEqual(res.statusCode, 401);
        console.log("✔ Security Test 5 PASS: Unauthenticated requests rejected with 401 Unauthorized");

        console.log("\n=========================================================");
        console.log("🎉 ALL 18 UNIVERSITY PORTAL INVITE APIS & SECURITY TESTS PASSED!");
        console.log("=========================================================\n");

    } catch (error) {
        console.error("\n❌ TEST FAILED:", error);
        process.exitCode = 1;
    } finally {
        // Cleanup test data
        try {
            await Auth.deleteMany({ student_id: { $in: [orgAId, orgBId] } });
            await AuthSession.deleteMany({ _id: { $in: [sessionOrgAId, sessionOrgBId] } });
            await Invite.deleteMany({ organizationId: { $in: [orgAId, orgBId] } });
            await InviteHistory.deleteMany({ studentId: { $in: [student1Id, student2Id] } });
            await InviteTemplate.deleteMany({ organizationId: { $in: [orgAId, orgBId] } });
            await OrganizationNotification.deleteMany({ organizationId: { $in: [orgAId, orgBId] } });
            await OrganizationProfile.deleteMany({ organizationId: { $in: [orgAId, orgBId] } });
            await StudentProfile.deleteMany({ studentId: { $in: [student1Id, student2Id] } });
        } catch (_) {}

        if (server) {
            server.close();
        }
        await disconnectDatabases();
    }
})();
