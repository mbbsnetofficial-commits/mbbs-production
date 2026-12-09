"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();

const app = require("../app");
const { connectDatabases, disconnectDatabases } = require("../config/database");
const { Agency, AGENCY_VERIFICATION_STATUS, AGENCY_STATUS } = require("../model/b2b-models/Agency");
const { AgencyMember, AGENCY_ROLES } = require("../model/b2b-models/AgencyMember");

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

const runTests = async () => {
    console.log("=========================================================");
    console.log("=== RUNNING MODULE 1: AGENCY MANAGEMENT INTEGRATION TESTS ===");
    console.log("=========================================================");

    await connectDatabases();
    console.log("✔ Connected to MongoDB cluster databases (including CSE)");

    server = http.createServer(app);
    await new Promise((resolve) => {
        server.listen(0, "127.0.0.1", () => {
            const port = server.address().port;
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });

    const testTimestamp = Date.now();
    const testRegNoA = `REG_TEST_${testTimestamp}_A`;
    const testEmailA = `director_a_${testTimestamp}@apexeducation.com`;
    let agencyAId;
    let agencyAToken;
    let counselorToken;
    let counselorId;

    try {
        // --- 1. AGENCY REGISTRATION ---
        console.log("\n--- SECTION 1: AGENCY REGISTRATION ---");

        // 1.1 Valid Registration
        const regRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: "Apex Global Medical Education Pvt Ltd",
                brand_name: "Apex MedEd",
                registration_number: testRegNoA,
                tax_id: "TAX-IN-981240",
                country: "India",
                city: "New Delhi",
                address: "Plot 14, Connaught Place, New Delhi",
                website: "https://apexmeded.com",
                primary_contact: {
                    name: "Rajesh Sharma",
                    email: testEmailA,
                    phone: "+919876543210",
                    designation: "Managing Director"
                },
                password: "SecureAgencyPass@2026"
            }
        });

        assert.strictEqual(regRes.status, 201, "Expected 201 Created for registration");
        assert.strictEqual(regRes.body.status, "success");
        assert.ok(regRes.body.data.agency.agency_id, "Agency ID must be present");
        assert.strictEqual(regRes.body.data.agency.verification_status, "pending_verification");
        assert.strictEqual(regRes.body.data.member.role, AGENCY_ROLES.OWNER);
        assert.ok(regRes.body.data.token, "JWT token must be returned");

        agencyAId = regRes.body.data.agency.agency_id;
        agencyAToken = regRes.body.data.token;
        console.log(`✔ Test 1 PASS: Agency A registered successfully (${agencyAId})`);

        // 1.2 Rejection of missing fields
        const invalidRegRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { brand_name: "Incomplete" }
        });
        assert.strictEqual(invalidRegRes.status, 400, "Missing required fields rejected with 400");
        console.log("✔ Test 2 PASS: Incomplete registration rejected with 400");

        // 1.3 Rejection of duplicate registration number
        const dupRegRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: "Duplicate Corp",
                brand_name: "Duplicate",
                registration_number: testRegNoA,
                country: "India",
                city: "Mumbai",
                primary_contact: {
                    name: "Another Person",
                    email: `unique_${testTimestamp}@test.com`,
                    phone: "+919999999999"
                },
                password: "Password123!"
            }
        });
        assert.strictEqual(dupRegRes.status, 409, "Duplicate registration number rejected with 409");
        console.log("✔ Test 3 PASS: Duplicate registration number rejected with 409");

        // 1.4 Rejection of duplicate email
        const dupEmailRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: "Different Corp",
                brand_name: "Different",
                registration_number: `DIFF_${testTimestamp}`,
                country: "India",
                city: "Pune",
                primary_contact: {
                    name: "Same Email Person",
                    email: testEmailA,
                    phone: "+918888888888"
                },
                password: "Password123!"
            }
        });
        assert.strictEqual(dupEmailRes.status, 409, "Duplicate email rejected with 409");
        console.log("✔ Test 4 PASS: Duplicate email rejected with 409");


        // --- 2. AUTHENTICATION & SESSION MANAGEMENT ---
        console.log("\n--- SECTION 2: AUTHENTICATION & LOGIN ---");

        // 2.1 Valid Login
        const loginRes = await makeRequest("/api/v1/agencies/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: testEmailA,
                password: "SecureAgencyPass@2026"
            }
        });
        assert.strictEqual(loginRes.status, 200, "Valid login returns 200 OK");
        assert.ok(loginRes.body.data.token, "JWT token returned on login");
        console.log("✔ Test 5 PASS: Agency Owner logged in successfully with valid credentials");

        // 2.2 Invalid Password
        const badPassRes = await makeRequest("/api/v1/agencies/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: testEmailA,
                password: "WrongPassword"
            }
        });
        assert.strictEqual(badPassRes.status, 401, "Wrong password rejected with 401");
        console.log("✔ Test 6 PASS: Incorrect password rejected with 401 Unauthorized");

        // 2.3 Nonexistent Email
        const badEmailRes = await makeRequest("/api/v1/agencies/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: "nonexistent@agency.com",
                password: "Password123!"
            }
        });
        assert.strictEqual(badEmailRes.status, 401, "Nonexistent email rejected with 401");
        console.log("✔ Test 7 PASS: Nonexistent agency email rejected with 401");

        // 2.4 Unauthenticated access to protected route
        const unauthRes = await makeRequest("/api/v1/agencies/profile");
        assert.strictEqual(unauthRes.status, 401, "Unauthenticated profile access rejected with 401");
        console.log("✔ Test 8 PASS: Protected route requires valid Bearer token");


        // --- 3. PROFILE MANAGEMENT ---
        console.log("\n--- SECTION 3: PROFILE MANAGEMENT ---");

        // 3.1 Get Profile
        const profileRes = await makeRequest("/api/v1/agencies/profile", {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.strictEqual(profileRes.status, 200);
        assert.strictEqual(profileRes.body.data.agency.agency_id, agencyAId);
        assert.strictEqual(profileRes.body.data.agency.brand_name, "Apex MedEd");
        console.log("✔ Test 9 PASS: GET /api/v1/agencies/profile returned agency details");

        // 3.2 Update Profile
        const updateRes = await makeRequest("/api/v1/agencies/profile", {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${agencyAToken}`,
                "Content-Type": "application/json"
            },
            body: {
                website: "https://www.apex-meded-global.com",
                address: "Tower B, Level 8, DLF Cyber City, Gurugram"
            }
        });
        assert.strictEqual(updateRes.status, 200);
        assert.strictEqual(updateRes.body.data.agency.website, "https://www.apex-meded-global.com");
        console.log("✔ Test 10 PASS: PUT /api/v1/agencies/profile successfully updated profile fields");


        // --- 4. KYC DOCUMENT SUBMISSION & STATE TRANSITION ---
        console.log("\n--- SECTION 4: KYC DOCUMENT SUBMISSION ---");

        const kycRes = await makeRequest("/api/v1/agencies/documents", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${agencyAToken}`,
                "Content-Type": "application/json"
            },
            body: {
                document_type: "CERTIFICATE_OF_INCORPORATION",
                title: "Certificate of Incorporation - Ministry of Corporate Affairs",
                file_url: "https://storage.googleapis.com/mbbs-verifications/apex-coi-2026.pdf",
                file_name: "apex-coi-2026.pdf",
                file_size_bytes: 524288
            }
        });
        assert.strictEqual(kycRes.status, 201);
        assert.strictEqual(kycRes.body.data.agency.kyc_documents.length, 1);
        assert.strictEqual(kycRes.body.data.agency.verification_status, "under_review");
        console.log("✔ Test 11 PASS: KYC document uploaded and status transitioned to 'under_review'");


        // --- 5. TEAM MANAGEMENT & ROLE-BASED ACCESS CONTROL ---
        console.log("\n--- SECTION 5: TEAM MANAGEMENT & RBAC ---");

        const counselorEmail = `counselor_${testTimestamp}@apexeducation.com`;

        // 5.1 Add Counselor Team Member
        const addMemberRes = await makeRequest("/api/v1/agencies/team", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${agencyAToken}`,
                "Content-Type": "application/json"
            },
            body: {
                full_name: "Anita Verma",
                email: counselorEmail,
                password: "CounselorPass@2026",
                phone: "+919876543299",
                designation: "Senior Admissions Counselor",
                role: AGENCY_ROLES.COUNSELOR,
                permissions: ["STUDENT_READ", "COLLABORATION_DRAFT"]
            }
        });
        assert.strictEqual(addMemberRes.status, 201);
        assert.strictEqual(addMemberRes.body.data.member.role, AGENCY_ROLES.COUNSELOR);
        assert.strictEqual(addMemberRes.body.data.member.password_hash, undefined, "Password hash must not be leaked");
        counselorId = addMemberRes.body.data.member._id;
        console.log("✔ Test 12 PASS: Agency Owner added Counselor team member");

        // 5.2 List Team Members
        const listTeamRes = await makeRequest("/api/v1/agencies/team", {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.strictEqual(listTeamRes.status, 200);
        assert.strictEqual(listTeamRes.body.count, 2, "Expected 2 members (Owner + Counselor)");
        console.log("✔ Test 13 PASS: GET /api/v1/agencies/team listed both team members");

        // 5.3 Counselor Login
        const counselorLoginRes = await makeRequest("/api/v1/agencies/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: counselorEmail,
                password: "CounselorPass@2026"
            }
        });
        assert.strictEqual(counselorLoginRes.status, 200);
        counselorToken = counselorLoginRes.body.data.token;
        console.log("✔ Test 14 PASS: Counselor logged in successfully with issued credentials");

        // 5.4 RBAC Enforcement: Counselor attempting to modify agency profile is forbidden
        const forbiddenUpdateRes = await makeRequest("/api/v1/agencies/profile", {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${counselorToken}`,
                "Content-Type": "application/json"
            },
            body: { website: "https://hacked.com" }
        });
        assert.strictEqual(forbiddenUpdateRes.status, 403, "Counselor role rejected with 403 on profile PUT");
        console.log("✔ Test 15 PASS: Counselor forbidden from updating agency profile (403)");

        // 5.5 RBAC Enforcement: Counselor attempting to add another team member is forbidden
        const forbiddenAddTeamRes = await makeRequest("/api/v1/agencies/team", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${counselorToken}`,
                "Content-Type": "application/json"
            },
            body: {
                full_name: "Illegal Member",
                email: "illegal@test.com",
                password: "Password123!"
            }
        });
        assert.strictEqual(forbiddenAddTeamRes.status, 403, "Counselor rejected with 403 on team POST");
        console.log("✔ Test 16 PASS: Counselor forbidden from adding team members (403)");

        // 5.6 Owner updates Counselor details
        const updateMemberRes = await makeRequest(`/api/v1/agencies/team/${counselorId}`, {
            method: "PATCH",
            headers: {
                "Authorization": `Bearer ${agencyAToken}`,
                "Content-Type": "application/json"
            },
            body: {
                designation: "Lead Overseas Medical Counselor"
            }
        });
        assert.strictEqual(updateMemberRes.status, 200);
        assert.strictEqual(updateMemberRes.body.data.member.designation, "Lead Overseas Medical Counselor");
        console.log("✔ Test 17 PASS: Owner successfully updated team member designation");


        // --- 6. MULTI-TENANCY & CROSS-AGENCY ISOLATION ---
        console.log("\n--- SECTION 6: MULTI-TENANCY & CROSS-AGENCY ISOLATION ---");

        // 6.1 Register Agency B
        const agencyBEmail = `director_b_${testTimestamp}@beaconconsultants.com`;
        const regBRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: "Beacon Overseas Education Consultancy",
                brand_name: "Beacon Edu",
                registration_number: `REG_TEST_${testTimestamp}_B`,
                country: "India",
                city: "Bangalore",
                primary_contact: {
                    name: "Pooja Hegde",
                    email: agencyBEmail,
                    phone: "+918888777766"
                },
                password: "SecureAgencyPass@2026"
            }
        });
        assert.strictEqual(regBRes.status, 201);
        const agencyBToken = regBRes.body.data.token;
        const agencyBId = regBRes.body.data.agency.agency_id;
        console.log(`✔ Test 18 PASS: Agency B registered successfully (${agencyBId})`);

        // 6.2 Agency B lists team members -> strictly isolated, sees only Agency B's team
        const listBTeamRes = await makeRequest("/api/v1/agencies/team", {
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });
        assert.strictEqual(listBTeamRes.status, 200);
        assert.strictEqual(listBTeamRes.body.count, 1, "Agency B sees only 1 member (its own owner)");
        assert.strictEqual(listBTeamRes.body.data.members[0].email, agencyBEmail);
        console.log("✔ Test 19 PASS: Cross-agency data isolation verified (Agency B cannot see Agency A's team)");

        // 6.3 Agency B attempting to modify Agency A's team member is rejected
        const crossModifyRes = await makeRequest(`/api/v1/agencies/team/${counselorId}`, {
            method: "PATCH",
            headers: {
                "Authorization": `Bearer ${agencyBToken}`,
                "Content-Type": "application/json"
            },
            body: { designation: "Hijacked" }
        });
        assert.strictEqual(crossModifyRes.status, 404, "Cross-agency member modification rejected with 404");
        console.log("✔ Test 20 PASS: Cross-agency modification rejected with 404 Not Found");


        // --- 7. SUSPENSION ENFORCEMENT ---
        console.log("\n--- SECTION 7: SUSPENSION ENFORCEMENT ---");

        // Manually suspend Agency B in DB to verify security block
        await Agency.updateOne(
            { agency_id: agencyBId },
            { $set: { status: AGENCY_STATUS.SUSPENDED, suspension_reason: "Compliance audit failure" } }
        );

        const suspendedActionRes = await makeRequest("/api/v1/agencies/profile", {
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });
        assert.strictEqual(suspendedActionRes.status, 403);
        assert.strictEqual(suspendedActionRes.body.code, "AGENCY_SUSPENDED");
        console.log("✔ Test 21 PASS: Suspended agency requests rejected with 403 AGENCY_SUSPENDED");

        const suspendedLoginRes = await makeRequest("/api/v1/agencies/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { email: agencyBEmail, password: "SecureAgencyPass@2026" }
        });
        assert.strictEqual(suspendedLoginRes.status, 403);
        console.log("✔ Test 22 PASS: Suspended agency login rejected with 403");


        // --- 8. DASHBOARD SUMMARY ---
        console.log("\n--- SECTION 8: DASHBOARD SUMMARY ---");

        const dashRes = await makeRequest("/api/v1/agencies/dashboard", {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.strictEqual(dashRes.status, 200);
        assert.strictEqual(dashRes.body.data.dashboard.agency_id, agencyAId);
        assert.strictEqual(dashRes.body.data.dashboard.team_members_count, 2);
        assert.strictEqual(dashRes.body.data.dashboard.kyc_documents_count, 1);
        assert.strictEqual(dashRes.body.data.dashboard.can_collaborate, false, "Cannot collaborate until verified");
        console.log("✔ Test 23 PASS: GET /api/v1/agencies/dashboard returned correct KPI metrics");

        console.log("\n=========================================================");
        console.log("🎉 ALL 23 MODULE 1: AGENCY MANAGEMENT TESTS PASSED CLEANLY!");
        console.log("=========================================================");

    } finally {
        // Cleanup test agencies
        try {
            await Agency.deleteMany({ agency_id: { $in: [agencyAId, agencyBId] } });
            await AgencyMember.deleteMany({ agency_id: { $in: [agencyAId, agencyBId] } });
        } catch (_) {}

        if (server && server.listening) {
            await new Promise((resolve) => server.close(resolve));
        }
        await disconnectDatabases();
    }
};

runTests().catch((err) => {
    console.error("Test Suite Failed:", err);
    process.exit(1);
});

