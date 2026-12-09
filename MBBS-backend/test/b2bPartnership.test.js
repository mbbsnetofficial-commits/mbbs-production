"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();
process.env.ENABLE_LEGACY_P2P = "true";

const app = require("../app");
const jwt = require("jsonwebtoken");
const { getAdminSigningKey } = require("../config/adminAuth");
const PlatformAdmin = require("../model/neet-models/platformAdmin");
const { connectDatabases, disconnectDatabases, cseConnection } = require("../config/database");
const { Agency } = require("../model/b2b-models/Agency");
const { AgencyMember } = require("../model/b2b-models/AgencyMember");
const { AgencyUniversityPartnership, PARTNERSHIP_VERIFICATION_STATUS, PARTNERSHIP_STATUS } = require("../model/b2b-models/AgencyUniversityPartnership");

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
    console.log("   MBBS.NET B2B MODULE 2 - UNIVERSITY PARTNERSHIP TESTS  ");
    console.log("=========================================================");

    await connectDatabases();
    console.log("✔ Connected to MongoDB clusters.");

    await new Promise((resolve) => {
        server = app.listen(0, () => {
            const port = server.address().port;
            baseUrl = `http://127.0.0.1:${port}`;
            console.log(`✔ Test server listening on ${baseUrl}`);
            resolve();
        });
    });

    const timestamp = Date.now();
    let ownerToken;
    let createdAgencyId;
    let targetUnivId = "09bdf4dd9e6d2872e83618a9"; // Curtin University
    let partnershipId1;
    let partnershipId2;

    try {
        // Find an active university from CSE
        const univ = await cseConnection.collection("universities").findOne();
        if (univ) {
            targetUnivId = String(univ._id);
            console.log(`✔ Found test target university: ${univ.name || univ.title} (${targetUnivId})`);
        }

        // 1. Setup Agency & Member
        console.log("\n--- TEST SUITE 1: Agency Authentication Setup ---");
        const regRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Partnership Test Agency ${timestamp} Ltd`,
                brand_name: `PartnerEdu ${timestamp}`,
                registration_number: `REG-PRT-${timestamp}`,
                country: "India",
                city: "Mumbai",
                primary_contact: {
                    name: "Rahul Sharma",
                    email: `partner_owner_${timestamp}@test.mbbs.net`,
                    phone: "+919876543210"
                },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regRes.status, 201, `Failed to register agency: ${JSON.stringify(regRes.body)}`);
        ownerToken = regRes.body.data.token;
        createdAgencyId = regRes.body.data.agency.agency_id;
        console.log(`✔ Registered test agency ${createdAgencyId} and acquired bearer JWT.`);

        // 2. Reject registration with invalid dates
        console.log("\n--- TEST SUITE 2: Partnership Validation & Registration ---");
        const invalidDatesRes = await makeRequest("/api/v1/partnerships", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                university_id: targetUnivId,
                validity_start_date: "2027-01-01",
                validity_end_date: "2026-01-01" // End date before start date
            }
        });
        assert.strictEqual(invalidDatesRes.status, 400, "Should reject end date before start date");
        console.log("✔ Correctly rejected registration with invalid date window (400).");

        // 3. Reject registration with nonexistent university
        const nonExistentUnivRes = await makeRequest("/api/v1/partnerships", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                university_id: "nonexistent_university_id_xyz",
                validity_start_date: "2026-01-01",
                validity_end_date: "2028-12-31"
            }
        });
        assert.strictEqual(nonExistentUnivRes.status, 404, "Should return 404 for unknown university");
        console.log("✔ Correctly returned 404 for non-existent university.");

        // 4. Register legitimate university partnership
        const registerRes = await makeRequest("/api/v1/partnerships", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                university_id: targetUnivId,
                campus: "Perth Main Campus",
                course_name: "Bachelor of Medicine, Bachelor of Surgery (MBBS)",
                degree_type: "MBBS",
                partnership_type: "AUTHORIZED_PARTNER",
                validity_start_date: "2026-01-01",
                validity_end_date: "2028-12-31",
                supported_intakes: ["February 2027", "July 2027"],
                application_availability: {
                    is_available: true,
                    turnaround_days: 5,
                    processing_fee_usd: 150,
                    service_notes: "Direct processing liaison"
                }
            }
        });
        assert.strictEqual(registerRes.status, 201, `Failed to register partnership: ${JSON.stringify(registerRes.body)}`);
        partnershipId1 = registerRes.body.data.partnership.partnership_id;
        assert.ok(partnershipId1.startsWith("PRT_"), "Partnership ID should start with PRT_");
        assert.strictEqual(registerRes.body.data.partnership.verification_status, "pending_verification");
        console.log(`✔ Registered partnership ${partnershipId1} (status: pending_verification).`);

        // 5. Prevent duplicate partnership registration
        const dupRes = await makeRequest("/api/v1/partnerships", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                university_id: targetUnivId,
                validity_start_date: "2026-01-01",
                validity_end_date: "2028-12-31"
            }
        });
        assert.strictEqual(dupRes.status, 409, "Should reject duplicate registration with 409");
        console.log("✔ Prevented duplicate university partnership for same agency (409).");

        // 6. List agency partnerships
        console.log("\n--- TEST SUITE 3: List & Details ---");
        const listRes = await makeRequest("/api/v1/partnerships", {
            headers: { "Authorization": `Bearer ${ownerToken}` }
        });
        assert.strictEqual(listRes.status, 200);
        assert.ok(listRes.body.data.partnerships.length >= 1);
        const pItem = listRes.body.data.partnerships.find(p => p.partnership_id === partnershipId1);
        assert.ok(pItem, "Created partnership must be present in list");
        assert.strictEqual(pItem.validity_check.is_valid, false, "Pending verification must have is_valid = false");
        console.log("✔ Listed agency partnerships with dynamic validity evaluation.");

        // 7. Get single partnership by ID
        const getRes = await makeRequest(`/api/v1/partnerships/${partnershipId1}`, {
            headers: { "Authorization": `Bearer ${ownerToken}` }
        });
        assert.strictEqual(getRes.status, 200);
        assert.strictEqual(getRes.body.data.partnership.partnership_id, partnershipId1);
        console.log(`✔ Fetched single partnership ${partnershipId1} details.`);

        // 8. Update partnership parameters
        console.log("\n--- TEST SUITE 4: Updates & Document Management ---");
        const updateRes = await makeRequest(`/api/v1/partnerships/${partnershipId1}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                supported_intakes: ["February 2027", "July 2027", "November 2027"],
                application_availability: {
                    turnaround_days: 3,
                    service_notes: "Fast-track admissions channel"
                }
            }
        });
        assert.strictEqual(updateRes.status, 200);
        assert.strictEqual(updateRes.body.data.partnership.application_availability.turnaround_days, 3);
        assert.strictEqual(updateRes.body.data.partnership.supported_intakes.length, 3);
        console.log("✔ Updated partnership processing parameters and intakes.");

        // 9. Upload proof document
        const docRes = await makeRequest(`/api/v1/partnerships/${partnershipId1}/documents`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                title: "Official Representation Agreement 2026-2028",
                document_type: "AUTHORIZATION_LETTER",
                file_url: "https://documents.mbbs.net/proofs/curtin_auth_2026.pdf",
                file_name: "curtin_auth_2026.pdf"
            }
        });
        assert.strictEqual(docRes.status, 201);
        assert.strictEqual(docRes.body.data.proof_documents.length, 1);
        assert.strictEqual(docRes.body.data.proof_documents[0].title, "Official Representation Agreement 2026-2028");
        console.log("✔ Uploaded official representation authorization proof document.");

        // 10. Admin List Pending
        console.log("\n--- TEST SUITE 5: Administrative Verification Workflow ---");
        const adminDoc = await PlatformAdmin.findOne({ is_active: true });
        const signingKey = getAdminSigningKey();
        const adminToken = jwt.sign(
            {
                id: adminDoc._id,
                admin_id: adminDoc.id,
                username: adminDoc.username,
                role: "platform_admin",
                token_type: "admin_access",
                token_version: adminDoc.token_version || 0
            },
            signingKey.key,
            { algorithm: "HS256", expiresIn: "1h" }
        );

        // Security check: Unauthenticated access to admin partnership endpoint rejected with 401
        const unauthPendingRes = await makeRequest("/api/v1/admin/b2b/partnerships/pending");
        assert.strictEqual(unauthPendingRes.status, 401, "Unauthenticated access must be rejected with 401");

        const adminPendingRes = await makeRequest("/api/v1/admin/b2b/partnerships/pending", {
            headers: { "Authorization": `Bearer ${adminToken}` }
        });
        assert.strictEqual(adminPendingRes.status, 200);
        const adminPendingItem = adminPendingRes.body.data.partnerships.find(p => p.partnership_id === partnershipId1);
        assert.ok(adminPendingItem, "Admin should see newly registered pending partnership");
        console.log(`✔ Admin listed pending claims with authenticated bearer token, found ${partnershipId1}.`);

        // 11. Admin Verify Partnership
        const verifyRes = await makeRequest(`/api/v1/admin/b2b/partnerships/${partnershipId1}/verify`, {
            method: "PATCH",
            headers: { "Authorization": `Bearer ${adminToken}` }
        });
        assert.strictEqual(verifyRes.status, 200);
        assert.strictEqual(verifyRes.body.data.partnership.verification_status, "verified");
        assert.strictEqual(verifyRes.body.data.partnership.validity_check.is_valid, true);
        console.log(`✔ Admin verified partnership ${partnershipId1} (is_valid: true).`);

        // 12. Create second partnership to test Admin Reject
        const allUnivs = await cseConnection.collection("universities").find().limit(2).toArray();
        if (allUnivs.length > 1) {
            const secondUnivId = String(allUnivs[1]._id);
            const reg2Res = await makeRequest("/api/v1/partnerships", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${ownerToken}`
                },
                body: {
                    university_id: secondUnivId,
                    validity_start_date: "2026-01-01",
                    validity_end_date: "2028-12-31"
                }
            });
            assert.strictEqual(reg2Res.status, 201);
            partnershipId2 = reg2Res.body.data.partnership.partnership_id;

            // Reject
            const rejectRes = await makeRequest(`/api/v1/admin/b2b/partnerships/${partnershipId2}/reject`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: { reason: "Institutional authorization expired and could not be verified by registrar." }
            });
            assert.strictEqual(rejectRes.status, 200);
            assert.strictEqual(rejectRes.body.data.partnership.verification_status, "rejected");
            assert.strictEqual(rejectRes.body.data.partnership.validity_check.is_valid, false);
            console.log(`✔ Admin rejected invalid claim ${partnershipId2} with audit reason.`);
        }

        // 13. Admin Suspend Partnership
        const suspendRes = await makeRequest(`/api/v1/admin/b2b/partnerships/${partnershipId1}/suspend`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${adminToken}`
            },
            body: { reason: "Regulatory compliance audit underway." }
        });
        assert.strictEqual(suspendRes.status, 200);
        assert.strictEqual(suspendRes.body.data.partnership.verification_status, "suspended");
        assert.strictEqual(suspendRes.body.data.partnership.validity_check.is_valid, false);
        console.log(`✔ Admin suspended partnership ${partnershipId1} (is_valid: false).`);

        // 14. Expiry Maintenance Evaluation
        console.log("\n--- TEST SUITE 6: Expiry & Maintenance Evaluation ---");
        const expireRes = await makeRequest("/api/v1/admin/b2b/partnerships/expire", {
            method: "POST",
            headers: { "Authorization": `Bearer ${adminToken}` }
        });
        assert.strictEqual(expireRes.status, 200);
        assert.ok(typeof expireRes.body.data.expired_count === "number");
        console.log(`✔ Expiry trigger evaluated successfully (${expireRes.body.data.expired_count} partnerships expired).`);

        console.log("\n=========================================================");
        console.log("   ALL MODULE 2 UNIVERSITY PARTNERSHIP TESTS PASSED!     ");
        console.log("=========================================================\n");

    } finally {
        // Cleanup test data
        if (createdAgencyId) {
            await Agency.deleteMany({ agency_id: createdAgencyId });
            await AgencyMember.deleteMany({ agency_id: createdAgencyId });
            await AgencyUniversityPartnership.deleteMany({ agency_id: createdAgencyId });
            console.log("✔ Cleaned up test agency and partnership records.");
        }
        if (server) {
            server.close();
        }
        await disconnectDatabases();
    }
};

runTests().catch((err) => {
    console.error("❌ Test failed:", err);
    process.exit(1);
});
