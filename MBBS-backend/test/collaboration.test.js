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
const { AgencyUniversityPartnership } = require("../model/b2b-models/AgencyUniversityPartnership");
const { AgencyStudentLead } = require("../model/b2b-models/AgencyStudentLead");
const { AgencyCollaboration } = require("../model/b2b-models/AgencyCollaboration");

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
    console.log("  COURSEFINDER.AI — B2B AGENCY COLLABORATION TEST SUITE  ");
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
    let agencyAToken, agencyAId;
    let agencyBToken, agencyBId;
    let agencyCToken, agencyCId;
    let studentLead1Id;
    let partnershipBId;
    let targetUnivId = "09bdf4dd9e6d2872e83618a9";
    let collabId;

    try {
        const univ = await cseConnection.collection("universities").findOne();
        if (univ) targetUnivId = String(univ._id);

        // 1. Setup Agency A (Source Agency) & Agency B (University Partner)
        console.log("\n--- TEST SUITE 1: Agency Onboarding & Verification ---");
        const regARes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Agency A Source ${timestamp} Ltd`,
                brand_name: `AgencyA ${timestamp}`,
                registration_number: `REG-A-${timestamp}`,
                country: "India",
                city: "Mumbai",
                primary_contact: {
                    name: "Alice Owner",
                    email: `alice_${timestamp}@agencya.com`,
                    phone: "+919811111111"
                },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regARes.status, 201);
        agencyAToken = regARes.body.data.token;
        agencyAId = regARes.body.data.agency.agency_id;

        const regBRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Agency B Partner ${timestamp} Ltd`,
                brand_name: `AgencyB ${timestamp}`,
                registration_number: `REG-B-${timestamp}`,
                country: "India",
                city: "Delhi",
                primary_contact: {
                    name: "Bob Partner",
                    email: `bob_${timestamp}@agencyb.com`,
                    phone: "+919822222222"
                },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regBRes.status, 201);
        agencyBToken = regBRes.body.data.token;
        agencyBId = regBRes.body.data.agency.agency_id;

        // Verify both agencies directly in database for collaboration eligibility
        await Agency.updateOne({ agency_id: agencyAId }, { $set: { verification_status: "verified", status: "active" } });
        await Agency.updateOne({ agency_id: agencyBId }, { $set: { verification_status: "verified", status: "active" } });
        console.log(`✔ Registered and verified Agency A (${agencyAId}) and Agency B (${agencyBId}).`);

        // 2. Agency B registers a university partnership and Admin approves it
        console.log("\n--- TEST SUITE 2: University Partnership Setup ---");
        const partRes = await makeRequest("/api/v1/partnerships", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyBToken}`
            },
            body: {
                university_id: targetUnivId,
                validity_start_date: "2026-01-01",
                validity_end_date: "2028-12-31",
                supported_intakes: ["September 2026", "March 2027"],
                application_availability: {
                    is_available: true,
                    turnaround_days: 5,
                    processing_fee_usd: 100
                }
            }
        });
        assert.strictEqual(partRes.status, 201);
        partnershipBId = partRes.body.data.partnership.partnership_id;

        // Admin verifies Agency B partnership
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

        const verifyPartRes = await makeRequest(`/api/v1/admin/b2b/partnerships/${partnershipBId}/verify`, {
            method: "PATCH",
            headers: { "Authorization": `Bearer ${adminToken}` }
        });
        assert.strictEqual(verifyPartRes.status, 200);
        assert.strictEqual(verifyPartRes.body.data.partnership.verification_status, "verified");
        console.log(`✔ Agency B registered partnership ${partnershipBId} and admin verified it.`);

        // 3. Agency A registers student lead
        console.log("\n--- TEST SUITE 3: Student Lead Registration ---");
        const leadRes = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyAToken}`
            },
            body: {
                first_name: "Sneha",
                last_name: "Reddy",
                email: `sneha_${timestamp}@gmail.com`,
                phone: "+919833333333",
                academic_profile: {
                    twelfth_pcb_percentage: 85.0,
                    neet_status: "QUALIFIED",
                    neet_score: 550
                }
            }
        });
        assert.strictEqual(leadRes.status, 201);
        studentLead1Id = leadRes.body.data.lead.lead_id;
        console.log(`✔ Agency A registered student lead ${studentLead1Id}.`);

        // 4. Prevent self-collaboration
        console.log("\n--- TEST SUITE 4: Collaboration Request Validation ---");
        const selfCollabRes = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyAToken}`
            },
            body: {
                processing_agency_id: agencyAId, // Self
                student_lead_id: studentLead1Id,
                partnership_id: partnershipBId,
                university_id: targetUnivId,
                intake: "September 2026"
            }
        });
        assert.strictEqual(selfCollabRes.status, 400);
        console.log("✔ Blocked illegal self-collaboration (400).");

        // 5. Agency A initiates collaboration request with Agency B
        const createCollabRes = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyAToken}`
            },
            body: {
                processing_agency_id: agencyBId,
                student_lead_id: studentLead1Id,
                partnership_id: partnershipBId,
                university_id: targetUnivId,
                intake: "September 2026",
                commercial_terms: {
                    total_expected_commission_usd: 3000,
                    source_agency_share_percentage: 60,
                    processing_agency_share_percentage: 40,
                    payment_milestone: "ON_ENROLMENT"
                }
            }
        });
        assert.strictEqual(createCollabRes.status, 201);
        collabId = createCollabRes.body.data.collaboration.collaboration_id;
        assert.strictEqual(createCollabRes.body.data.collaboration.status, "requested");
        assert.strictEqual(createCollabRes.body.data.collaboration.agreement_acceptance.source_agency_accepted, true);
        assert.strictEqual(createCollabRes.body.data.collaboration.agreement_acceptance.processing_agency_accepted, false);
        console.log(`✔ Created collaboration request ${collabId} (status: requested).`);

        // 6. Agency B lists incoming collaboration requests
        console.log("\n--- TEST SUITE 5: Incoming Review & Bilateral Negotiation ---");
        const listIncomingRes = await makeRequest("/api/v1/collaborations?direction=incoming", {
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });
        assert.strictEqual(listIncomingRes.status, 200);
        const incomingItem = listIncomingRes.body.data.collaborations.find(c => c.collaboration_id === collabId);
        assert.ok(incomingItem, "Agency B should see incoming request from Agency A");
        console.log("✔ Agency B successfully viewed incoming collaboration request.");

        // 7. Agency B proposes counter commercial terms (50/50 split)
        const counterRes = await makeRequest(`/api/v1/collaborations/${collabId}/counter-offer`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyBToken}`
            },
            body: {
                source_agency_share_percentage: 50,
                processing_agency_share_percentage: 50,
                notes: "Requesting 50/50 split due to fast-track direct university processing service."
            }
        });
        assert.strictEqual(counterRes.status, 200);
        assert.strictEqual(counterRes.body.data.collaboration.status, "negotiation");
        assert.strictEqual(counterRes.body.data.collaboration.commercial_terms.processing_agency_share_percentage, 50);
        assert.strictEqual(counterRes.body.data.collaboration.agreement_acceptance.processing_agency_accepted, true);
        assert.strictEqual(counterRes.body.data.collaboration.agreement_acceptance.source_agency_accepted, false);
        console.log("✔ Agency B counter-proposed 50/50 split. Status transitioned to 'negotiation'.");

        // 8. Agency A reviews counter offer and accepts terms
        console.log("\n--- TEST SUITE 6: Agreement Acceptance & Activation ---");
        const acceptARes = await makeRequest(`/api/v1/collaborations/${collabId}/accept`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.strictEqual(acceptARes.status, 200);
        // Both have accepted now -> status must be ACTIVE!
        assert.strictEqual(acceptARes.body.data.collaboration.status, "active");
        assert.strictEqual(acceptARes.body.data.collaboration.agreement_acceptance.source_agency_accepted, true);
        assert.strictEqual(acceptARes.body.data.collaboration.agreement_acceptance.processing_agency_accepted, true);
        console.log("✔ Agency A accepted counter terms. Collaboration is now formally ACTIVE!");

        // 9. Cross-Agency Isolation: Register Agency C and verify it cannot access this collaboration
        console.log("\n--- TEST SUITE 7: Cross-Agency Data Isolation ---");
        const regCRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Agency C ThirdParty ${timestamp} Ltd`,
                brand_name: `AgencyC ${timestamp}`,
                registration_number: `REG-C-${timestamp}`,
                country: "India",
                city: "Bangalore",
                primary_contact: {
                    name: "Charlie ThirdParty",
                    email: `charlie_${timestamp}@agencyc.com`,
                    phone: "+919844444444"
                },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regCRes.status, 201);
        agencyCToken = regCRes.body.data.token;
        agencyCId = regCRes.body.data.agency.agency_id;

        const forbiddenCollabRes = await makeRequest(`/api/v1/collaborations/${collabId}`, {
            headers: { "Authorization": `Bearer ${agencyCToken}` }
        });
        assert.strictEqual(forbiddenCollabRes.status, 403);
        console.log("✔ Agency C blocked from viewing Agency A and B's private collaboration (403).");

        // 10. Verify Student Ownership remains with Agency A
        const studentDossier = await AgencyStudentLead.findOne({ lead_id: studentLead1Id });
        assert.strictEqual(studentDossier.agency_id, agencyAId, "Student lead ownership MUST remain with Agency A");
        console.log("✔ Student lead ownership confirmed strictly with source Agency A (No transfer).");

        console.log("\n=========================================================");
        console.log("   ALL B2B AGENCY COLLABORATION TESTS PASSED CLEANLY!    ");
        console.log("=========================================================\n");

    } finally {
        if (agencyAId) await Agency.deleteMany({ agency_id: { $in: [agencyAId, agencyBId, agencyCId] } });
        if (agencyAId) await AgencyMember.deleteMany({ agency_id: { $in: [agencyAId, agencyBId, agencyCId] } });
        if (partnershipBId) await AgencyUniversityPartnership.deleteMany({ partnership_id: partnershipBId });
        if (studentLead1Id) await AgencyStudentLead.deleteMany({ lead_id: studentLead1Id });
        if (collabId) await AgencyCollaboration.deleteMany({ collaboration_id: collabId });
        console.log("✔ Cleaned up all test records.");
        if (server) server.close();
        await disconnectDatabases();
    }
};

runTests().catch((err) => {
    console.error("❌ Test failed:", err);
    process.exit(1);
});

