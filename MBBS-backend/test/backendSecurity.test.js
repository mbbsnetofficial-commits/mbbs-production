"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const mongoose = require("mongoose");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();

const app = require("../app");
const { connectDatabases, disconnectDatabases, cseConnection } = require("../config/database");
const { getAdminSigningKey } = require("../config/adminAuth");
const PlatformAdmin = require("../model/neet-models/platformAdmin");
const Auth = require("../model/neet-models/auth");
const { Agency, AGENCY_STATUS, AGENCY_VERIFICATION_STATUS } = require("../model/b2b-models/Agency");
const { AgencyMember } = require("../model/b2b-models/AgencyMember");
const { AgencyStudentLead } = require("../model/b2b-models/AgencyStudentLead");

let server;
let baseUrl;

const makeRequest = (endpoint, options = {}) => {
    return new Promise((resolve, reject) => {
        const url = new URL(endpoint, baseUrl);
        const reqOptions = {
            method: options.method || "GET",
            headers: options.headers || {},
            timeout: 10000
        };

        const req = http.request(url, reqOptions, (res) => {
            let body = "";
            res.on("data", (chunk) => (body += chunk));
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
        req.on("timeout", () => {
            req.destroy();
            reject(new Error("Request timed out"));
        });

        if (options.body) {
            req.write(typeof options.body === "string" ? options.body : JSON.stringify(options.body));
        }
        req.end();
    });
};

const runSecurityTests = async () => {
    console.log("=========================================================");
    console.log("  MBBS.NET — COMPREHENSIVE BACKEND SECURITY TEST SUITE   ");
    console.log("=========================================================");

    await connectDatabases();
    console.log("✔ Connected to MongoDB clusters.");

    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`✔ Test server listening on ${baseUrl}`);

    const signingKey = getAdminSigningKey();
    assert.ok(signingKey, "Admin signing key must be configured");

    // Fetch or create an active platform admin for tests
    let testAdmin = await PlatformAdmin.findOne({ username: "security_test_admin" });
    if (!testAdmin) {
        testAdmin = await PlatformAdmin.create({
            id: 999991,
            username: "security_test_admin",
            password_hash: "dummy_hash_for_jwt_test",
            is_active: true,
            token_version: 0
        });
    }

    // Create a suspended platform admin
    let suspendedAdmin = await PlatformAdmin.findOne({ username: "suspended_test_admin" });
    if (!suspendedAdmin) {
        suspendedAdmin = await PlatformAdmin.create({
            id: 999992,
            username: "suspended_test_admin",
            password_hash: "dummy_hash_for_jwt_test",
            is_active: false,
            token_version: 0
        });
    }

    const validAdminToken = jwt.sign(
        {
            id: testAdmin._id,
            admin_id: testAdmin.id,
            username: testAdmin.username,
            role: "platform_admin",
            token_type: "admin_access",
            token_version: 0
        },
        signingKey.key,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    const expiredAdminToken = jwt.sign(
        {
            id: testAdmin._id,
            admin_id: testAdmin.id,
            username: testAdmin.username,
            role: "platform_admin",
            token_type: "admin_access",
            token_version: 0
        },
        signingKey.key,
        { algorithm: "HS256", expiresIn: "-10s" }
    );

    const forgedSignatureAdminToken = jwt.sign(
        {
            id: testAdmin._id,
            admin_id: testAdmin.id,
            username: testAdmin.username,
            role: "platform_admin",
            token_type: "admin_access",
            token_version: 0
        },
        "wrong_cryptographic_secret_key_1234567890",
        { algorithm: "HS256", expiresIn: "1h" }
    );

    const suspendedAdminToken = jwt.sign(
        {
            id: suspendedAdmin._id,
            admin_id: suspendedAdmin.id,
            username: suspendedAdmin.username,
            role: "platform_admin",
            token_type: "admin_access",
            token_version: 0
        },
        signingKey.key,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    const nonAdminRoleToken = jwt.sign(
        {
            id: testAdmin._id,
            admin_id: testAdmin.id,
            username: testAdmin.username,
            role: "student",
            token_type: "access"
        },
        signingKey.key,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    const deletedAccountAdminToken = jwt.sign(
        {
            id: new mongoose.Types.ObjectId(),
            admin_id: 888888,
            username: "deleted_admin",
            role: "platform_admin",
            token_type: "admin_access",
            token_version: 0
        },
        signingKey.key,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    // =========================================================
    // SECTION 1: PLATFORM ADMIN AUTHENTICATION TESTS
    // =========================================================
    console.log("\n--- SECTION 1: Platform Admin Authentication Tests ---");

    // Test 1: Missing Authorization Header
    const noHeaderRes = await makeRequest("/api/v1/admin/dashboard");
    assert.strictEqual(noHeaderRes.status, 401);
    assert.strictEqual(noHeaderRes.body.code, "AUTH_REQUIRED");
    console.log("✔ Test 1 PASS: Missing Authorization header rejected with 401 Unauthorized");

    // Test 2: Malformed Bearer Token
    const malformedRes = await makeRequest("/api/v1/admin/dashboard", {
        headers: { "Authorization": "Bearer not_a_valid_jwt_structure" }
    });
    assert.strictEqual(malformedRes.status, 401);
    assert.strictEqual(malformedRes.body.code, "INVALID_TOKEN");
    console.log("✔ Test 2 PASS: Malformed JWT token rejected with 401 Unauthorized");

    // Test 3: Expired Token
    const expiredRes = await makeRequest("/api/v1/admin/dashboard", {
        headers: { "Authorization": `Bearer ${expiredAdminToken}` }
    });
    assert.strictEqual(expiredRes.status, 401);
    assert.strictEqual(expiredRes.body.code, "TOKEN_EXPIRED");
    console.log("✔ Test 3 PASS: Expired admin token rejected with 401 Unauthorized");

    // Test 4: Forged / Invalid Signature
    const forgedRes = await makeRequest("/api/v1/admin/dashboard", {
        headers: { "Authorization": `Bearer ${forgedSignatureAdminToken}` }
    });
    assert.strictEqual(forgedRes.status, 401);
    assert.strictEqual(forgedRes.body.code, "INVALID_TOKEN");
    console.log("✔ Test 4 PASS: Invalid signature rejected with 401 Unauthorized");

    // Test 5: Non-Admin Role Token
    const nonAdminRes = await makeRequest("/api/v1/admin/dashboard", {
        headers: { "Authorization": `Bearer ${nonAdminRoleToken}` }
    });
    assert.strictEqual(nonAdminRes.status, 403);
    assert.strictEqual(nonAdminRes.body.code, "FORBIDDEN_ROLE");
    console.log("✔ Test 5 PASS: Authenticated non-admin role rejected with 403 Forbidden");

    // Test 6: Suspended Admin Account
    const suspendedRes = await makeRequest("/api/v1/admin/dashboard", {
        headers: { "Authorization": `Bearer ${suspendedAdminToken}` }
    });
    assert.strictEqual(suspendedRes.status, 403);
    assert.strictEqual(suspendedRes.body.code, "ACCOUNT_SUSPENDED");
    console.log("✔ Test 6 PASS: Suspended admin account rejected with 403 Forbidden");

    // Test 7: Nonexistent / Deleted Admin Account
    const deletedRes = await makeRequest("/api/v1/admin/dashboard", {
        headers: { "Authorization": `Bearer ${deletedAccountAdminToken}` }
    });
    assert.strictEqual(deletedRes.status, 401);
    assert.strictEqual(deletedRes.body.code, "ADMIN_NOT_FOUND");
    console.log("✔ Test 7 PASS: Non-existent admin account rejected with 401 Unauthorized");

    // Test 8: Valid Authorized Admin
    const validRes = await makeRequest("/api/v1/admin/dashboard", {
        headers: { "Authorization": `Bearer ${validAdminToken}` }
    });
    assert.strictEqual(validRes.status, 200);
    console.log("✔ Test 8 PASS: Valid authorized admin token accepted with 200 OK");

    // =========================================================
    // SECTION 2: STUDENT AUTHENTICATION & OPTIONAL AUTH TESTS
    // =========================================================
    console.log("\n--- SECTION 2: Student Authentication & Anonymous Access Tests ---");

    // Create a real active student account
    let studentUser = await Auth.findOne({ email: "student_sec_test@example.com" });
    if (!studentUser) {
        studentUser = await Auth.create({
            student_id: `STU_${Date.now()}`,
            email: "student_sec_test@example.com",
            phoneNumber: `+919999${Math.floor(100000 + Math.random() * 900000)}`,
            fullName: "Security Test Student",
            is_active: true,
            token_version: 0
        });
    }

    const validStudentToken = jwt.sign(
        {
            id: studentUser._id,
            student_id: studentUser.student_id,
            token_version: 0
        },
        process.env.SECRET_KEY,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    const expiredStudentToken = jwt.sign(
        {
            id: studentUser._id,
            student_id: studentUser.student_id,
            token_version: 0
        },
        process.env.SECRET_KEY,
        { algorithm: "HS256", expiresIn: "-10s" }
    );

    // Test 9: Anonymous Access on Optional-Auth Public Route
    const anonBlogRes = await makeRequest("/api/v1/blogs");
    assert.strictEqual(anonBlogRes.status, 200);
    console.log("✔ Test 9 PASS: Anonymous visitor can access public blogs without identity attribution");

    // Test 10: Anonymous Access on Protected Student Route
    const anonProfileRes = await makeRequest("/api/v1/student-profile/me");
    assert.strictEqual(anonProfileRes.status, 401);
    assert.strictEqual(anonProfileRes.body.code, "AUTH_REQUIRED");
    console.log("✔ Test 10 PASS: Unauthenticated access to private student profile rejected with 401");

    // Test 11: Invalid Student Token on Protected Route
    const invalidStudentRes = await makeRequest("/api/v1/student-profile/me", {
        headers: { "Authorization": `Bearer ${expiredStudentToken}` }
    });
    assert.strictEqual(invalidStudentRes.status, 401);
    assert.strictEqual(invalidStudentRes.body.code, "TOKEN_EXPIRED");
    console.log("✔ Test 11 PASS: Expired student token rejected with 401 Unauthorized");

    // Test 12: Valid Student Token on Protected Route
    const validStudentRes = await makeRequest("/api/v1/student-profile/me", {
        headers: { "Authorization": `Bearer ${validStudentToken}` }
    });
    assert.ok([200, 404].includes(validStudentRes.status)); // 200 if profile exists, 404 if profile not yet created
    console.log("✔ Test 12 PASS: Authenticated student accepted on protected student profile route");

    // =========================================================
    // SECTION 3: MULTI-TENANCY & B2B ISOLATION TESTS
    // =========================================================
    console.log("\n--- SECTION 3: Multi-Tenancy & B2B Isolation Tests ---");

    const stamp = Date.now().toString(36).toUpperCase();
    const agencyA = await Agency.create({
        agency_id: `AGY_SEC_A_${stamp}`,
        legal_business_name: "Security Agency Alpha Ltd",
        brand_name: "Alpha Med",
        company_name: "Security Agency Alpha Ltd",
        official_email: `alpha_${stamp}@sec.com`,
        phone: "+91 9988776601",
        country: "India",
        city: "Mumbai",
        primary_contact: {
            name: "Alpha Director",
            email: `alpha_dir_${stamp}@sec.com`,
            phone: "+91 9988776601"
        },
        status: AGENCY_STATUS.APPROVED,
        verification_status: AGENCY_VERIFICATION_STATUS.VERIFIED
    });

    const agencyB = await Agency.create({
        agency_id: `AGY_SEC_B_${stamp}`,
        legal_business_name: "Security Agency Beta Ltd",
        brand_name: "Beta Med",
        company_name: "Security Agency Beta Ltd",
        official_email: `beta_${stamp}@sec.com`,
        phone: "+91 9988776602",
        country: "India",
        city: "Delhi",
        primary_contact: {
            name: "Beta Director",
            email: `beta_dir_${stamp}@sec.com`,
            phone: "+91 9988776602"
        },
        status: AGENCY_STATUS.APPROVED,
        verification_status: AGENCY_VERIFICATION_STATUS.VERIFIED
    });

    const memberA = await AgencyMember.create({
        agency_id: agencyA.agency_id,
        full_name: "Agent Alpha",
        email: `agent_a_${stamp}@sec.com`,
        password_hash: "hash",
        role: "AGENCY_ADMIN",
        is_active: true
    });

    const memberB = await AgencyMember.create({
        agency_id: agencyB.agency_id,
        full_name: "Agent Beta",
        email: `agent_b_${stamp}@sec.com`,
        password_hash: "hash",
        role: "AGENCY_ADMIN",
        is_active: true
    });

    const tokenA = jwt.sign(
        { id: memberA._id, agency_id: agencyA.agency_id, role: memberA.role, token_version: memberA.token_version },
        process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8",
        { algorithm: "HS256", expiresIn: "1h" }
    );

    const tokenB = jwt.sign(
        { id: memberB._id, agency_id: agencyB.agency_id, role: memberB.role, token_version: memberB.token_version },
        process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8",
        { algorithm: "HS256", expiresIn: "1h" }
    );

    // Register Student Lead owned strictly by Agency A
    const leadA = await AgencyStudentLead.create({
        lead_id: `LED_SEC_${stamp}`,
        agency_id: agencyA.agency_id,
        first_name: "Rohan",
        last_name: "Varma",
        email: `rohan_${stamp}@sec.com`,
        phone: "+91 9123456789",
        nationality: "Indian",
        lead_status: "new_lead",
        source: "direct_walkin"
    });

    // Test 13: Agency A accesses its own student lead
    const ownLeadRes = await makeRequest(`/api/v1/agency/students/${leadA.lead_id}`, {
        headers: { "Authorization": `Bearer ${tokenA}` }
    });
    assert.strictEqual(ownLeadRes.status, 200);
    assert.strictEqual(ownLeadRes.body.data.lead.lead_id, leadA.lead_id);
    console.log("✔ Test 13 PASS: Agency A successfully accesses its own student lead");

    // Test 14: Agency B unauthorized access to Agency A's student lead
    const crossLeadRes = await makeRequest(`/api/v1/agency/students/${leadA.lead_id}`, {
        headers: { "Authorization": `Bearer ${tokenB}` }
    });
    assert.strictEqual(crossLeadRes.status, 404); // Scoped query hides other agency's records with 404
    console.log("✔ Test 14 PASS: Cross-agency data isolation confirmed (Agency B cannot see Agency A's lead)");

    // Test 15: Suspended Agency Access
    await Agency.updateOne({ agency_id: agencyA.agency_id }, { status: AGENCY_STATUS.SUSPENDED });
    const suspendedAgencyRes = await makeRequest(`/api/v1/agency/students/${leadA.lead_id}`, {
        headers: { "Authorization": `Bearer ${tokenA}` }
    });
    assert.strictEqual(suspendedAgencyRes.status, 403);
    assert.strictEqual(suspendedAgencyRes.body.code, "AGENCY_SUSPENDED");
    console.log("✔ Test 15 PASS: Suspended agency requests strictly rejected with 403 Forbidden");

    console.log("\n=========================================================");
    console.log("   ALL 15 BACKEND SECURITY TESTS PASSED PERFECTLY! 🎉   ");
    console.log("=========================================================\n");

    // Clean up test records
    await PlatformAdmin.deleteMany({ username: { $in: ["security_test_admin", "suspended_test_admin"] } });
    await Auth.deleteMany({ email: "student_sec_test@example.com" });
    await Agency.deleteMany({ agency_id: { $in: [agencyA.agency_id, agencyB.agency_id] } });
    await AgencyMember.deleteMany({ agency_id: { $in: [agencyA.agency_id, agencyB.agency_id] } });
    await AgencyStudentLead.deleteMany({ lead_id: leadA.lead_id });
};

runSecurityTests()
    .catch((err) => {
        console.error("\n❌ SECURITY TEST SUITE FAILED:", err);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (server) server.close();
        await disconnectDatabases();
        process.exit(process.exitCode || 0);
    });
