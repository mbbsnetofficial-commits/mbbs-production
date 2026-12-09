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
const OrganizationProfile = require("../models/invite-models/OrganizationProfile");
const UniversityCredential = require("../models/invite-models/UniversityCredential");
const StudentProfile = require("../models/invite-models/StudentProfile");
const Invite = require("../models/invite-models/Invite");
const UniversityAccessRequest = require("../models/invite-models/UniversityAccessRequest");

console.log("=========================================================");
console.log("=== Running University Auth & Portal System Tests =======");
console.log("=========================================================");

const testTimestamp = Date.now();
const testOrgId = `UNI_TEST_${testTimestamp}`;
const testOrgBId = `UNI_TEST_B_${testTimestamp}`;
const testEmail = `admissions_${testTimestamp}@tsmu.edu`;
const testEmailB = `admissions_b_${testTimestamp}@kazan.edu`;
const initialPassword = "SecureInitialPassword123!";
const testStudentId = `STU_UNI_${testTimestamp}`;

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
        console.log("✔ Connected to MongoDB cluster successfully");

        // Seed a student profile for portal testing
        await StudentProfile.create({
            studentId: testStudentId,
            student_id: testStudentId,
            personal: {
                fullName: "Rohan Gupta",
                firstName: "Rohan",
                lastName: "Gupta",
                city: "Pune",
                country: "India"
            },
            academic: {
                pcbPercentage: 88,
                twelfthBoard: "CBSE"
            },
            entrance: {
                neetScore: 580,
                neetQualified: true
            },
            preferences: {
                preferredCountries: ["Georgia"],
                course: "MBBS"
            },
            profileCompletion: 95
        });

        server = app.listen(0);
        const port = server.address().port;

        console.log("\n--- SECTION 1: ADMIN PROVISIONING & ONBOARDING ---");

        // 1. POST /api/v1/admin/universities (Admin onboards university)
        let res = await makeRequest(port, "/api/v1/admin/universities", "POST", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        }, {
            organizationId: testOrgId,
            name: "Tbilisi State Medical University",
            email: testEmail,
            password: initialPassword,
            code: "TSMU",
            country: "Georgia",
            city: "Tbilisi",
            role: "UNIVERSITY_ADMIN"
        });

        assert.strictEqual(res.statusCode, 201);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.organizationId, testOrgId);
        assert.strictEqual(res.body.data.password, undefined, "Password must never be returned");
        assert.strictEqual(res.body.data.passwordHash, undefined, "Password hash must never be returned");
        console.log("✔ Test 1 PASS: Admin provisioned university with secure salted scrypt password");

        // Verify password in DB is cryptographically hashed with scrypt
        const storedCred = await UniversityCredential.findOne({ organizationId: testOrgId }).select("+passwordHash");
        assert.ok(storedCred && storedCred.passwordHash && storedCred.passwordHash.startsWith("scrypt:"), "Stored hash must use salted scrypt algorithm");
        assert.notStrictEqual(storedCred.passwordHash, initialPassword, "Plaintext password must NEVER be in DB");
        console.log("✔ Test 2 PASS: Verified salted scrypt password hash in database");

        // Also provision University B for cross-tenant checks
        await makeRequest(port, "/api/v1/admin/universities", "POST", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        }, {
            organizationId: testOrgBId,
            name: "Kazan Federal University",
            email: testEmailB,
            password: "KazanPassword123!",
            code: "KFU",
            country: "Russia",
            city: "Kazan",
            role: "UNIVERSITY_ADMIN"
        });

        console.log("\n--- SECTION 2: UNIVERSITY LOGIN & CREDENTIAL VERIFICATION ---");

        // 3. POST /api/v1/university/auth/login (Valid Login)
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail,
            password: initialPassword
        });

        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.token, "Must return JWT access token");
        assert.strictEqual(res.body.data.university.organizationId, testOrgId);
        assert.strictEqual(res.body.data.university.role, "UNIVERSITY_ADMIN");
        const universityToken = res.body.data.token;
        console.log("✔ Test 3 PASS: University login successful and returned valid JWT token");

        // 4. Invalid Password Rejection
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail,
            password: "WrongPassword999!"
        });
        assert.strictEqual(res.statusCode, 401);
        assert.strictEqual(res.body.error.code, "INVALID_CREDENTIALS");
        console.log("✔ Test 4 PASS: Incorrect password rejected with 401 INVALID_CREDENTIALS");

        // 5. Non-existent Email Rejection
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: "nonexistent@university.com",
            password: "SomePassword123!"
        });
        assert.strictEqual(res.statusCode, 401);
        console.log("✔ Test 5 PASS: Nonexistent university email rejected with 401");

        console.log("\n--- SECTION 3: UNIVERSITY PORTAL ACCESS & RBAC ---");

        const authHeaders = {
            "Authorization": `Bearer ${universityToken}`,
            "Content-Type": "application/json"
        };

        // 6. GET /api/v1/university/dashboard/summary
        res = await makeRequest(port, "/api/v1/university/dashboard/summary", "GET", authHeaders);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.totalStudents >= 1);
        console.log("✔ Test 6 PASS: GET /api/v1/university/dashboard/summary accessed with university JWT");

        // 7. GET /api/v1/university/students (Discover Students)
        res = await makeRequest(port, "/api/v1/university/students?country=Georgia", "GET", authHeaders);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.items.length >= 1);
        console.log("✔ Test 7 PASS: GET /api/v1/university/students returned eligible student profiles");

        // 8. POST /api/v1/university/invites (Send Invite via University Portal API)
        res = await makeRequest(port, "/api/v1/university/invites", "POST", authHeaders, {
            studentId: testStudentId,
            subject: "Medical Admission Invitation - TSMU",
            message: "We would like to invite you for direct enrollment in our MBBS program."
        });
        assert.strictEqual(res.statusCode, 201);
        assert.strictEqual(res.body.data.studentId, testStudentId);
        assert.strictEqual(res.body.data.organizationId, testOrgId);
        const inviteId = res.body.data._id;
        console.log("✔ Test 8 PASS: POST /api/v1/university/invites created invitation");

        console.log("\n--- SECTION 4: FORGOT & RESET PASSWORD FLOW ---");

        // 9. POST /api/v1/university/auth/forgot-password
        res = await makeRequest(port, "/api/v1/university/auth/forgot-password", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail
        });
        assert.strictEqual(res.statusCode, 200);
        assert.ok(res.body.resetToken, "Should generate reset token for testing");
        const resetToken = res.body.resetToken;
        console.log("✔ Test 9 PASS: POST /api/v1/university/auth/forgot-password generated secure reset token");

        // 10. POST /api/v1/university/auth/reset-password (Reset to new password)
        const newPassword = "BrandNewSecurePassword456!";
        res = await makeRequest(port, "/api/v1/university/auth/reset-password", "POST", {
            "Content-Type": "application/json"
        }, {
            token: resetToken,
            newPassword
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        console.log("✔ Test 10 PASS: POST /api/v1/university/auth/reset-password updated password");

        // 11. Old password no longer works
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail,
            password: initialPassword
        });
        assert.strictEqual(res.statusCode, 401);
        console.log("✔ Test 11 PASS: Old password rejected after reset");

        // 12. New password works
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail,
            password: newPassword
        });
        assert.strictEqual(res.statusCode, 200);
        const updatedToken = res.body.data.token;
        console.log("✔ Test 12 PASS: New password successfully authenticated");

        console.log("\n--- SECTION 4B: AUTHENTICATED UNIVERSITY CHANGE PASSWORD FLOW ---");

        // 12a. Change password rejected if current password incorrect
        res = await makeRequest(port, "/api/v1/university/auth/change-password", "POST", {
            "Authorization": `Bearer ${updatedToken}`,
            "Content-Type": "application/json"
        }, {
            currentPassword: "WrongCurrentPassword123!",
            newPassword: "BrandNewSecurePassword456!"
        });
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.error.code, "INVALID_CURRENT_PASSWORD");
        console.log("✔ Test 12a PASS: Incorrect current password rejected with INVALID_CURRENT_PASSWORD");

        // 12b. Change password rejected if new password too short (< 8 chars)
        res = await makeRequest(port, "/api/v1/university/auth/change-password", "POST", {
            "Authorization": `Bearer ${updatedToken}`,
            "Content-Type": "application/json"
        }, {
            currentPassword: newPassword,
            newPassword: "short"
        });
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.error.code, "WEAK_PASSWORD");
        console.log("✔ Test 12b PASS: Weak new password rejected with WEAK_PASSWORD");

        // 12c. Change password successfully
        const selfChangedPassword = "SelfChangedPassword2026!";
        res = await makeRequest(port, "/api/v1/university/auth/change-password", "POST", {
            "Authorization": `Bearer ${updatedToken}`,
            "Content-Type": "application/json"
        }, {
            currentPassword: newPassword,
            newPassword: selfChangedPassword
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        console.log("✔ Test 12c PASS: University successfully changed own password via authenticated endpoint");

        // 12d. Old password cannot log in anymore
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail,
            password: newPassword
        });
        assert.strictEqual(res.statusCode, 401);
        console.log("✔ Test 12d PASS: Previous password rejected after change");

        // 12e. New password logs in successfully and issues new token
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail,
            password: selfChangedPassword
        });
        assert.strictEqual(res.statusCode, 200);
        const postChangeToken = res.body.data.token;
        console.log("✔ Test 12e PASS: Logged in with newly changed self-service password");

        console.log("\n--- SECTION 5: ADMIN PASSWORD MANAGEMENT & SESSION REVOCATION ---");

        // 13. PATCH /api/v1/admin/universities/:universityId/password (Admin changes password)
        const adminForcedPassword = "AdminForcedPassword789!";
        res = await makeRequest(port, `/api/v1/admin/universities/${testOrgId}/password`, "PATCH", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        }, {
            password: adminForcedPassword
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        console.log("✔ Test 13 PASS: Admin reset university password");

        // 14. Previous JWT token is instantly revoked due to token_version increment
        res = await makeRequest(port, "/api/v1/university/dashboard/summary", "GET", {
            "Authorization": `Bearer ${postChangeToken}`,
            "Content-Type": "application/json"
        });
        assert.strictEqual(res.statusCode, 401, "Old token must be rejected after password change");
        console.log("✔ Test 14 PASS: Old active session revoked immediately on password change");

        // 15. Login with admin-forced password works
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail,
            password: adminForcedPassword
        });
        assert.strictEqual(res.statusCode, 200);
        const freshToken = res.body.data.token;
        console.log("✔ Test 15 PASS: Logged in with admin-assigned password");

        console.log("\n--- SECTION 6: SUSPENSION & PORTAL ACCESS TOGGLES ---");

        // 16. Admin suspends university
        res = await makeRequest(port, `/api/v1/admin/universities/${testOrgId}/status`, "PATCH", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        }, {
            status: "SUSPENDED"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.status, "SUSPENDED");

        // Suspended university cannot login
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmail,
            password: adminForcedPassword
        });
        assert.strictEqual(res.statusCode, 403);
        assert.strictEqual(res.body.error.code, "ACCOUNT_SUSPENDED");
        console.log("✔ Test 16 PASS: Suspended university login rejected with 403 ACCOUNT_SUSPENDED");

        // Reactivate university
        await makeRequest(port, `/api/v1/admin/universities/${testOrgId}/status`, "PATCH", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        }, {
            status: "ACTIVE",
            isPortalAccessEnabled: true
        });

        console.log("\n--- SECTION 7: CROSS-TENANT SECURITY ---");

        // University B logs in
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: testEmailB,
            password: "KazanPassword123!"
        });
        assert.strictEqual(res.statusCode, 200);
        const tokenOrgB = res.body.data.token;

        // University B cannot view University A's invite
        res = await makeRequest(port, `/api/v1/university/invites/${inviteId}`, "GET", {
            "Authorization": `Bearer ${tokenOrgB}`,
            "Content-Type": "application/json"
        });
        assert.strictEqual(res.statusCode, 404, "Must not allow cross-university invite access");
        console.log("✔ Test 17 PASS: Cross-tenant isolation verified (University B cannot view University A's invite)");

        console.log("\n--- SECTION 6: UNIVERSITY ACCESS REQUEST & ADMIN VERIFICATION WORKFLOW ---");

        // 18. POST /api/v1/university/auth/request-access (University submits access request)
        const requestEmailA = `req_a_${testTimestamp}@batumi.edu.ge`;
        res = await makeRequest(port, "/api/v1/university/auth/request-access", "POST", {
            "Content-Type": "application/json"
        }, {
            universityName: "Batumi Shota Rustaveli State University",
            officialEmail: requestEmailA,
            contactPersonName: "Dr. Lasha Beridze",
            contactPhone: "+995 422 27 71 59",
            country: "Georgia",
            city: "Batumi",
            code: "BSU",
            website: "https://bsu.edu.ge",
            notes: "Applying for official MBBS.net international admissions portal."
        });

        assert.strictEqual(res.statusCode, 201);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.status, "PENDING");
        assert.strictEqual(res.body.data.officialEmail, requestEmailA);
        const accessRequestIdA = res.body.data.requestId;
        console.log("✔ Test 18 PASS: University successfully submitted access request (status: PENDING)");

        // 19. Duplicate access request guard returns 409
        res = await makeRequest(port, "/api/v1/university/auth/request-access", "POST", {
            "Content-Type": "application/json"
        }, {
            universityName: "Batumi Shota Rustaveli State University",
            officialEmail: requestEmailA,
            contactPersonName: "Duplicate Submitter",
            contactPhone: "+995 422 00 00 00",
            country: "Georgia",
            city: "Batumi"
        });
        assert.strictEqual(res.statusCode, 409);
        assert.strictEqual(res.body.error.code, "REQUEST_ALREADY_PENDING");
        console.log("✔ Test 19 PASS: Duplicate pending access request rejected with 409 Conflict");

        // 20. Admin lists access requests with filter
        res = await makeRequest(port, "/api/v1/admin/universities/requests?status=PENDING", "GET", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        const pendingFound = res.body.data.items.find(r => r._id === accessRequestIdA);
        assert.ok(pendingFound, "Pending access request must appear in admin list");
        console.log("✔ Test 20 PASS: Admin successfully queried pending access requests list");

        // 21. Admin views single access request details
        res = await makeRequest(port, `/api/v1/admin/universities/requests/${accessRequestIdA}`, "GET", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.universityName, "Batumi Shota Rustaveli State University");
        console.log("✔ Test 21 PASS: Admin successfully fetched single access request details");

        // 22. Admin approves access request and provisions credentials
        res = await makeRequest(port, `/api/v1/admin/universities/requests/${accessRequestIdA}/approve`, "POST", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        }, {
            organizationId: `ORG_BSU_${testTimestamp}`,
            initialPassword: "BatumiSecure2026!",
            code: "BSU"
        });

        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.status, "APPROVED");
        assert.strictEqual(res.body.data.credentials.email, requestEmailA);
        assert.strictEqual(res.body.data.credentials.temporaryPassword, "BatumiSecure2026!");
        const provisionedOrgId = res.body.data.organization.organizationId;
        console.log("✔ Test 22 PASS: Admin approved access request & auto-provisioned credentials");

        // 23. Newly approved university logs in directly using issued credentials
        res = await makeRequest(port, "/api/v1/university/auth/login", "POST", {
            "Content-Type": "application/json"
        }, {
            email: requestEmailA,
            password: "BatumiSecure2026!"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.token, "Approved university must receive valid JWT access token");
        assert.ok(res.body.data.refreshToken, "Approved university must receive refresh token");
        assert.strictEqual(res.body.data.university.organizationId, provisionedOrgId);
        console.log("✔ Test 23 PASS: Approved university logged in successfully with issued credentials");

        // 24. Admin rejects invalid request with reason
        const requestEmailB = `req_b_${testTimestamp}@invalid-uni.com`;
        res = await makeRequest(port, "/api/v1/university/auth/request-access", "POST", {
            "Content-Type": "application/json"
        }, {
            universityName: "Unaccredited Medical Institute",
            officialEmail: requestEmailB,
            contactPersonName: "Unknown Person",
            contactPhone: "+1 000 000 0000",
            country: "Unknown",
            city: "Unknown"
        });
        assert.strictEqual(res.statusCode, 201);
        const accessRequestIdB = res.body.data.requestId;

        res = await makeRequest(port, `/api/v1/admin/universities/requests/${accessRequestIdB}/reject`, "POST", {
            "Content-Type": "application/json",
            "x-admin-key": "mbbs_admin_secret_key"
        }, {
            reason: "Accreditation documentation could not be verified with Ministry of Education."
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.status, "REJECTED");
        assert.strictEqual(res.body.data.rejectionReason, "Accreditation documentation could not be verified with Ministry of Education.");
        console.log("✔ Test 24 PASS: Admin rejected invalid access request with documented reason");

        console.log("\n=========================================================");
        console.log("🎉 ALL UNIVERSITY AUTH, ADMIN & PORTAL TESTS PASSED!");
        console.log("=========================================================\n");

    } catch (error) {
        console.error("\n❌ TEST FAILED:", error);
        process.exitCode = 1;
    } finally {
        // Cleanup test data
        try {
            await UniversityCredential.deleteMany({ organizationId: { $in: [testOrgId, testOrgBId, `ORG_BSU_${testTimestamp}`] } });
            await OrganizationProfile.deleteMany({ organizationId: { $in: [testOrgId, testOrgBId, `ORG_BSU_${testTimestamp}`] } });
            await Auth.deleteMany({ student_id: { $in: [testOrgId, testOrgBId, `ORG_BSU_${testTimestamp}`] } });
            await StudentProfile.deleteMany({ studentId: testStudentId });
            await Invite.deleteMany({ organizationId: { $in: [testOrgId, testOrgBId, `ORG_BSU_${testTimestamp}`] } });
            await UniversityAccessRequest.deleteMany({ officialEmail: { $in: [`req_a_${testTimestamp}@batumi.edu.ge`, `req_b_${testTimestamp}@invalid-uni.com`] } });
        } catch (_) {}

        if (server) {
            server.close();
        }
        await disconnectDatabases();
    }
})();
