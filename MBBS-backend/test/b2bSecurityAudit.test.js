"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();
process.env.ENABLE_LEGACY_P2P = "true";

const app = require("../app");
const { connectDatabases, disconnectDatabases, cseConnection } = require("../config/database");
const { getAdminSigningKey } = require("../config/adminAuth");
const PlatformAdmin = require("../model/neet-models/platformAdmin");
const { Agency, AGENCY_STATUS, AGENCY_VERIFICATION_STATUS } = require("../model/b2b-models/Agency");
const { AgencyMember, AGENCY_ROLES } = require("../model/b2b-models/AgencyMember");
const { AgencyUniversityPartnership, PARTNERSHIP_STATUS, PARTNERSHIP_VERIFICATION_STATUS } = require("../model/b2b-models/AgencyUniversityPartnership");
const { AgencyStudentLead } = require("../model/b2b-models/AgencyStudentLead");
const { AgencyCollaboration, COLLABORATION_STATUS } = require("../model/b2b-models/AgencyCollaboration");
const { Application, APPLICATION_STATUS } = require("../model/b2b-models/Application");
const { ApplicationComment, COMMENT_VISIBILITY } = require("../model/b2b-models/ApplicationComment");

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

const runB2BSecurityAudit = async () => {
    console.log("================================================================================");
    console.log("   MBBS.NET — ADVANCED B2B COLLABORATION & APPLICATION SECURITY AUDIT SUITE    ");
    console.log("================================================================================");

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
    const testResults = [];

    const recordTest = (id, description, expected, actual, pass, vulnerability = null, fix = null) => {
        testResults.push({ id, description, expected, actual, pass, vulnerability, fix });
        const icon = pass ? "✔" : "❌";
        console.log(`${icon} [${id}] ${description} -> ${pass ? "PASS" : "FAIL"}`);
        if (!pass) {
            console.error(`   Expected: ${expected}`);
            console.error(`   Actual:   ${actual}`);
        }
    };

    // Tracking IDs for cleanup
    const cleanupAgencyIds = [];
    const cleanupLeadIds = [];
    const cleanupPartnershipIds = [];
    const cleanupCollabIds = [];
    const cleanupAppIds = [];

    try {
        // Resolve target universities
        let targetUniv1Id = "09bdf4dd9e6d2872e83618a9";
        let targetUniv2Id = "09bdf4dd9e6d2872e83618aa";
        const univDocs = await cseConnection.collection("universities").find().limit(2).toArray();
        if (univDocs.length > 0) targetUniv1Id = String(univDocs[0]._id);
        if (univDocs.length > 1) targetUniv2Id = String(univDocs[1]._id);

        // Platform Admin Token for Partnership verifications
        let adminDoc = await PlatformAdmin.findOne({ is_active: true });
        if (!adminDoc) {
            adminDoc = await PlatformAdmin.create({
                id: 999995,
                username: "b2b_sec_admin",
                password_hash: "hash",
                is_active: true,
                token_version: 0
            });
        }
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

        // ============================================================================
        // SETUP: Agency A (Source), Agency B (Processing Partner), Agency C (Third-Party)
        // ============================================================================
        console.log("\n--- SETTING UP MULTI-TENANT TEST ACCOUNTS ---");

        // Register Agency A (Source Agency)
        const regARes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Agency A Source ${timestamp} Pvt Ltd`,
                brand_name: `AgencyA_${timestamp}`,
                registration_number: `REG-A-${timestamp}`,
                country: "India",
                city: "Delhi",
                primary_contact: { name: "Alice Owner", email: `alice_${timestamp}@agencya.com`, phone: "+919811111111" },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regARes.status, 201);
        const agencyAToken = regARes.body.data.token;
        const agencyAId = regARes.body.data.agency.agency_id;
        cleanupAgencyIds.push(agencyAId);

        // Register Agency B (Processing Partner Agency)
        const regBRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Agency B Partner ${timestamp} Pvt Ltd`,
                brand_name: `AgencyB_${timestamp}`,
                registration_number: `REG-B-${timestamp}`,
                country: "India",
                city: "Mumbai",
                primary_contact: { name: "Bob Partner", email: `bob_${timestamp}@agencyb.com`, phone: "+919822222222" },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regBRes.status, 201);
        const agencyBToken = regBRes.body.data.token;
        const agencyBId = regBRes.body.data.agency.agency_id;
        cleanupAgencyIds.push(agencyBId);

        // Register Agency C (Unrelated Third Party)
        const regCRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Agency C ThirdParty ${timestamp} Pvt Ltd`,
                brand_name: `AgencyC_${timestamp}`,
                registration_number: `REG-C-${timestamp}`,
                country: "India",
                city: "Bangalore",
                primary_contact: { name: "Charlie Hacker", email: `charlie_${timestamp}@agencyc.com`, phone: "+919833333333" },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regCRes.status, 201);
        const agencyCToken = regCRes.body.data.token;
        const agencyCId = regCRes.body.data.agency.agency_id;
        cleanupAgencyIds.push(agencyCId);

        // Verify Agency A and Agency B
        await Agency.updateOne({ agency_id: agencyAId }, { $set: { verification_status: "verified", status: "active" } });
        await Agency.updateOne({ agency_id: agencyBId }, { $set: { verification_status: "verified", status: "active" } });
        await Agency.updateOne({ agency_id: agencyCId }, { $set: { verification_status: "verified", status: "active" } });
        console.log(`✔ Verified Agencies A (${agencyAId}), B (${agencyBId}), and C (${agencyCId}).`);

        // Create Counsellor 1 and Counsellor 2 in Agency A
        const c1Res = await makeRequest("/api/v1/agencies/team", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { full_name: "Counsellor One", email: `c1_${timestamp}@agencya.com`, password: "SecurePassword123!", phone: "+919844444441" }
        });
        assert.strictEqual(c1Res.status, 201);
        const counsellor1Id = c1Res.body.data.member._id;

        const c2Res = await makeRequest("/api/v1/agencies/team", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { full_name: "Counsellor Two", email: `c2_${timestamp}@agencya.com`, password: "SecurePassword123!", phone: "+919844444442" }
        });
        assert.strictEqual(c2Res.status, 201);
        const counsellor2Id = c2Res.body.data.member._id;

        // Login as Counsellor 1 to acquire token
        const c1LoginRes = await makeRequest("/api/v1/agencies/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { email: `c1_${timestamp}@agencya.com`, password: "SecurePassword123!" }
        });
        assert.strictEqual(c1LoginRes.status, 200);
        const counsellor1Token = c1LoginRes.body.data.token;

        // Register Student Lead 1 (Assigned to Counsellor 1, Consented)
        const lead1Res = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                first_name: "Aarav",
                last_name: "Sharma",
                email: `aarav_${timestamp}@gmail.com`,
                phone: "+919877777771",
                assigned_counsellor_id: counsellor1Id,
                student_consent: { is_consented: true }
            }
        });
        assert.strictEqual(lead1Res.status, 201);
        const studentLead1Id = lead1Res.body.data.lead.lead_id;
        cleanupLeadIds.push(studentLead1Id);

        // Register Student Lead 2 (Assigned to Counsellor 2, Consented)
        const lead2Res = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                first_name: "Diya",
                last_name: "Patel",
                email: `diya_${timestamp}@gmail.com`,
                phone: "+919877777772",
                assigned_counsellor_id: counsellor2Id,
                student_consent: { is_consented: true }
            }
        });
        assert.strictEqual(lead2Res.status, 201);
        const studentLead2Id = lead2Res.body.data.lead.lead_id;
        cleanupLeadIds.push(studentLead2Id);

        // Register Student Lead 3 (Consent Explicitly Withheld / false)
        const lead3Res = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                first_name: "Rohan",
                last_name: "Verma",
                email: `rohan_${timestamp}@gmail.com`,
                phone: "+919877777773",
                student_consent: { is_consented: false }
            }
        });
        assert.strictEqual(lead3Res.status, 201);
        const studentLead3Id = lead3Res.body.data.lead.lead_id;
        cleanupLeadIds.push(studentLead3Id);

        // Register University Partnership for Agency B (Target Univ 1) & verify it
        const partBRes = await makeRequest("/api/v1/partnerships", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: {
                university_id: targetUniv1Id,
                validity_start_date: "2026-01-01",
                validity_end_date: "2028-12-31",
                supported_intakes: ["September 2026"]
            }
        });
        assert.strictEqual(partBRes.status, 201);
        const partnershipBId = partBRes.body.data.partnership.partnership_id;
        cleanupPartnershipIds.push(partnershipBId);

        await makeRequest(`/api/v1/admin/b2b/partnerships/${partnershipBId}/verify`, {
            method: "PATCH",
            headers: { "Authorization": `Bearer ${adminToken}` }
        });

        // ============================================================================
        // 1. LEAD OWNERSHIP PROTECTION
        // ============================================================================
        console.log("\n--- SECTION 1: Lead Ownership Protection ---");

        // 1.1 Cross-agency retrieval of Student Lead 1 by Agency B
        const sec01A = await makeRequest(`/api/v1/agency/students/${studentLead1Id}`, {
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });
        recordTest(
            "B2B-SEC-01A",
            "Cross-agency student lead retrieval rejected (Agency B querying Agency A's lead)",
            "HTTP 404/403",
            `HTTP ${sec01A.status}`,
            sec01A.status === 404 || sec01A.status === 403
        );

        // 1.2 Cross-agency modification of Student Lead 1 by Agency B
        const sec01B = await makeRequest(`/api/v1/agency/students/${studentLead1Id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { first_name: "HackedName" }
        });
        recordTest(
            "B2B-SEC-01B",
            "Cross-agency student lead modification rejected",
            "HTTP 404/403",
            `HTTP ${sec01B.status}`,
            sec01B.status === 404 || sec01B.status === 403
        );

        // 1.3 Cross-agency counsellor note injection by Agency B
        const sec01C = await makeRequest(`/api/v1/agency/students/${studentLead1Id}/notes`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { note: "Unauthorized note by competitor agency" }
        });
        recordTest(
            "B2B-SEC-01C",
            "Cross-agency counsellor note injection rejected",
            "HTTP 404/403",
            `HTTP ${sec01C.status}`,
            sec01C.status === 404 || sec01C.status === 403
        );

        // 1.4 Legitimate lead owner (Agency A) access & modification
        const sec01D = await makeRequest(`/api/v1/agency/students/${studentLead1Id}`, {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        recordTest(
            "B2B-SEC-01D",
            "Authorized lead owner (Agency A) successfully reads own student lead",
            "HTTP 200",
            `HTTP ${sec01D.status}`,
            sec01D.status === 200
        );

        // 1.5 Verify database lead ownership immutability
        const dbLead1 = await AgencyStudentLead.findOne({ lead_id: studentLead1Id });
        recordTest(
            "B2B-SEC-01E",
            "Student lead agency_id remains strictly tied to Agency A in MongoDB",
            agencyAId,
            dbLead1.agency_id,
            dbLead1.agency_id === agencyAId
        );

        // ============================================================================
        // 2. AGENCY A AND AGENCY B PERMISSION BOUNDARIES
        // ============================================================================
        console.log("\n--- SECTION 2: Agency A and Agency B Permission Boundaries ---");

        // Agency A creates an independent application without collaboration
        const app1Res = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                student_lead_id: studentLead1Id,
                university_id: targetUniv1Id,
                intake: "September 2026"
            }
        });
        assert.strictEqual(app1Res.status, 201);
        const application1Id = app1Res.body.data.application.application_id;
        cleanupAppIds.push(application1Id);

        // 2.1 Agency B attempts to view Agency A's uncollaborated application
        const sec02A = await makeRequest(`/api/v1/applications/${application1Id}`, {
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });
        recordTest(
            "B2B-SEC-02A",
            "Agency B blocked from reading Agency A's uncollaborated application",
            "HTTP 403",
            `HTTP ${sec02A.status}`,
            sec02A.status === 403
        );

        // 2.2 Agency B attempts to upload document to Agency A's application
        const sec02B = await makeRequest(`/api/v1/applications/${application1Id}/documents`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { document_type: "PASSPORT", file_url: "https://docs.mbbs.net/fake.pdf" }
        });
        recordTest(
            "B2B-SEC-02B",
            "Agency B blocked from uploading documents to Agency A's application",
            "HTTP 403",
            `HTTP ${sec02B.status}`,
            sec02B.status === 403
        );

        // 2.3 Agency B attempts to verify document on Agency A's application
        const sec02C = await makeRequest(`/api/v1/applications/${application1Id}/documents/verify`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { document_type: "PASSPORT", verification_status: "verified" }
        });
        recordTest(
            "B2B-SEC-02C",
            "Agency B blocked from verifying documents on Agency A's application",
            "HTTP 403",
            `HTTP ${sec02C.status}`,
            sec02C.status === 403
        );

        // 2.4 Agency B attempts to submit Agency A's application
        const sec02D = await makeRequest(`/api/v1/applications/${application1Id}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { submission_reference: "SUB_UNAUTHORIZED" }
        });
        recordTest(
            "B2B-SEC-02D",
            "Agency B blocked from submitting Agency A's application",
            "HTTP 403",
            `HTTP ${sec02D.status}`,
            sec02D.status === 403
        );

        // 2.5 Agency B attempts to update status on Agency A's application
        const sec02E = await makeRequest(`/api/v1/applications/${application1Id}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { new_status: "offer_received" }
        });
        recordTest(
            "B2B-SEC-02E",
            "Agency B blocked from transitioning status of Agency A's application",
            "HTTP 403",
            `HTTP ${sec02E.status}`,
            sec02E.status === 403
        );

        // ============================================================================
        // 3. COLLABORATION ACCEPTANCE REQUIREMENTS
        // ============================================================================
        console.log("\n--- SECTION 3: Collaboration Acceptance Requirements ---");

        // Agency A initiates collaboration request with Agency B
        const collabInitRes = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                processing_agency_id: agencyBId,
                student_lead_id: studentLead1Id,
                partnership_id: partnershipBId,
                university_id: targetUniv1Id,
                intake: "September 2026",
                commercial_terms: { source_agency_share_percentage: 60, processing_agency_share_percentage: 40 }
            }
        });
        assert.strictEqual(collabInitRes.status, 201);
        const collab1Id = collabInitRes.body.data.collaboration.collaboration_id;
        cleanupCollabIds.push(collab1Id);

        // 3.1 Application creation blocked when collaboration is still in 'requested' state
        const sec03A = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                student_lead_id: studentLead1Id,
                university_id: targetUniv1Id,
                intake: "September 2026",
                collaboration_id: collab1Id
            }
        });
        recordTest(
            "B2B-SEC-03A",
            "Application creation blocked when collaboration is in 'requested' state",
            "HTTP 400",
            `HTTP ${sec03A.status}`,
            sec03A.status === 400
        );

        // 3.2 Agency B counters terms (Status -> negotiation)
        await makeRequest(`/api/v1/collaborations/${collab1Id}/counter-offer`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { source_agency_share_percentage: 50, processing_agency_share_percentage: 50 }
        });

        // 3.3 Application creation blocked when collaboration is in 'negotiation' state
        const sec03B = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                student_lead_id: studentLead1Id,
                university_id: targetUniv1Id,
                intake: "September 2026",
                collaboration_id: collab1Id
            }
        });
        recordTest(
            "B2B-SEC-03B",
            "Application creation blocked when collaboration is in 'negotiation' state",
            "HTTP 400",
            `HTTP ${sec03B.status}`,
            sec03B.status === 400
        );

        // 3.4 Agency A accepts counter terms -> Transitions to 'active'
        const acceptRes = await makeRequest(`/api/v1/collaborations/${collab1Id}/accept`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        recordTest(
            "B2B-SEC-03C",
            "Bilateral acceptance activates collaboration (status: active)",
            "active",
            acceptRes.body.data.collaboration.status,
            acceptRes.status === 200 && acceptRes.body.data.collaboration.status === "active"
        );

        // 3.5 Application creation succeeds once collaboration is active
        const sec03D = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                student_lead_id: studentLead1Id,
                university_id: targetUniv1Id,
                intake: "September 2026",
                collaboration_id: collab1Id
            }
        });
        let collabAppId = null;
        if (sec03D.status === 201) {
            collabAppId = sec03D.body.data.application.application_id;
            cleanupAppIds.push(collabAppId);
        }
        recordTest(
            "B2B-SEC-03D",
            "Application creation succeeds under active collaboration agreement",
            "HTTP 201",
            `HTTP ${sec03D.status}`,
            sec03D.status === 201
        );

        // ============================================================================
        // 4. STUDENT CONSENT VALIDATION
        // ============================================================================
        console.log("\n--- SECTION 4: Student Consent Validation ---");

        // 4.1 Collaboration request for unconsented student lead (Lead 3)
        const sec04A = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                processing_agency_id: agencyBId,
                student_lead_id: studentLead3Id,
                partnership_id: partnershipBId,
                university_id: targetUniv1Id,
                intake: "September 2026"
            }
        });
        recordTest(
            "B2B-SEC-04A",
            "Collaboration creation blocked when student representation consent is false",
            "HTTP 403",
            `HTTP ${sec04A.status}`,
            sec04A.status === 403
        );

        // 4.2 Application creation for unconsented student lead (Lead 3)
        const sec04B = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                student_lead_id: studentLead3Id,
                university_id: targetUniv1Id,
                intake: "September 2026"
            }
        });
        recordTest(
            "B2B-SEC-04B",
            "Application creation blocked when student representation consent is false",
            "HTTP 403",
            `HTTP ${sec04B.status}`,
            sec04B.status === 403
        );

        // ============================================================================
        // 5. DOCUMENT-LEVEL ACCESS PERMISSIONS & SCOPED COMMENTS
        // ============================================================================
        console.log("\n--- SECTION 5: Document-Level Access Permissions & Scoped Comments ---");

        // 5.1 In active collaboration, Source Agency A uploads document to collabAppId
        const sec05A = await makeRequest(`/api/v1/applications/${collabAppId}/documents`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { document_type: "PASSPORT", file_url: "https://docs.mbbs.net/aarav_passport.pdf" }
        });
        recordTest(
            "B2B-SEC-05A",
            "Source Agency A successfully uploads checklist document in active collaboration",
            "HTTP 200",
            `HTTP ${sec05A.status}`,
            sec05A.status === 200
        );

        // 5.2 Processing Agency B views application documents
        const sec05B = await makeRequest(`/api/v1/applications/${collabAppId}`, {
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });
        const hasPassport = sec05B.body?.data?.application?.document_checklist?.some(d => d.document_type === "PASSPORT" && d.is_uploaded);
        recordTest(
            "B2B-SEC-05B",
            "Processing Agency B successfully views uploaded documents under active collaboration",
            "true",
            String(hasPassport),
            sec05B.status === 200 && Boolean(hasPassport)
        );

        // 5.3 Processing Agency B verifies checklist document
        const sec05C = await makeRequest(`/api/v1/applications/${collabAppId}/documents/verify`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { document_type: "PASSPORT", verification_status: "verified" }
        });
        recordTest(
            "B2B-SEC-05C",
            "Processing Agency B successfully verifies student document under active collaboration",
            "HTTP 200",
            `HTTP ${sec05C.status}`,
            sec05C.status === 200
        );

        // 5.4 Third-Party Agency C blocked from viewing or accessing documents
        const sec05D = await makeRequest(`/api/v1/applications/${collabAppId}`, {
            headers: { "Authorization": `Bearer ${agencyCToken}` }
        });
        recordTest(
            "B2B-SEC-05D",
            "Third-Party Agency C blocked from viewing application documents",
            "HTTP 403",
            `HTTP ${sec05D.status}`,
            sec05D.status === 403
        );

        // 5.5 Scoped comments: Agency A creates internal comment; Agency B must NOT see it
        await makeRequest(`/api/v1/applications/${collabAppId}/comments`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { content: "Internal Agency A Note: Student parent requested installment plan.", visibility: "internal" }
        });
        await makeRequest(`/api/v1/applications/${collabAppId}/comments`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { content: "Shared Collab Note: All apostilled transcripts uploaded.", visibility: "collaboration" }
        });

        const agencyBCommentsRes = await makeRequest(`/api/v1/applications/${collabAppId}/comments`, {
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });
        const commentsSeenByB = agencyBCommentsRes.body?.data?.comments || [];
        const sawInternal = commentsSeenByB.some(c => c.visibility === "internal");
        recordTest(
            "B2B-SEC-05E",
            "Internal agency comments are strictly hidden from partner processing agency",
            "false (No internal comments visible)",
            `sawInternal: ${sawInternal}`,
            agencyBCommentsRes.status === 200 && !sawInternal
        );

        // ============================================================================
        // 6. CONSENT REVOCATION
        // ============================================================================
        console.log("\n--- SECTION 6: Consent Revocation ---");

        // 6.1 Agency A revokes consent on Student Lead 1
        const revokeRes = await makeRequest(`/api/v1/agency/students/${studentLead1Id}/consent/revoke`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { reason: "Student decided to defer admissions and withdrew representation consent." }
        });
        recordTest(
            "B2B-SEC-06A",
            "Student representation consent revocation executed successfully",
            "HTTP 200",
            `HTTP ${revokeRes.status}`,
            revokeRes.status === 200 && revokeRes.body?.data?.lead?.student_consent?.is_consented === false
        );

        // 6.2 Verify student lead consent details in MongoDB
        const dbRevokedLead = await AgencyStudentLead.findOne({ lead_id: studentLead1Id });
        recordTest(
            "B2B-SEC-06B",
            "Revocation timestamp, reason, and note audit trail stored in MongoDB",
            "REVOKED",
            dbRevokedLead.student_consent?.consent_type,
            dbRevokedLead.student_consent?.is_consented === false && dbRevokedLead.student_consent?.consent_type === "REVOKED"
        );

        // 6.3 Collaboration request for student with revoked consent blocked
        const sec06C = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                processing_agency_id: agencyBId,
                student_lead_id: studentLead1Id,
                partnership_id: partnershipBId,
                university_id: targetUniv1Id,
                intake: "March 2027"
            }
        });
        recordTest(
            "B2B-SEC-06C",
            "New collaboration request strictly blocked for student with revoked consent",
            "HTTP 403",
            `HTTP ${sec06C.status}`,
            sec06C.status === 403
        );

        // 6.4 University submission blocked when student consent is revoked
        // Upload remaining required docs to test submission gate
        const mandatoryDocs = ["10TH_MARKSHEET", "12TH_PCB_MARKSHEET", "NEET_SCORECARD", "PASSPORT_SIZE_PHOTO"];
        for (const docType of mandatoryDocs) {
            await makeRequest(`/api/v1/applications/${collabAppId}/documents`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
                body: { document_type: docType, file_url: `https://docs.mbbs.net/${docType.toLowerCase()}.pdf` }
            });
            await makeRequest(`/api/v1/applications/${collabAppId}/documents/verify`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
                body: { document_type: docType, verification_status: "verified" }
            });
        }

        const sec06D = await makeRequest(`/api/v1/applications/${collabAppId}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { submission_reference: "SUB_AFTER_REVOKE" }
        });
        recordTest(
            "B2B-SEC-06D",
            "University application submission blocked when student consent is revoked",
            "HTTP 403",
            `HTTP ${sec06D.status}`,
            sec06D.status === 403
        );

        // Restore consent for subsequent testing of other gates
        await AgencyStudentLead.updateOne(
            { lead_id: studentLead1Id },
            { $set: { "student_consent.is_consented": true, "student_consent.consent_type": "AGENCY_REPRESENTATION" } }
        );

        // ============================================================================
        // 7. UNIVERSITY PARTNERSHIP VERIFICATION
        // ============================================================================
        console.log("\n--- SECTION 7: University Partnership Verification ---");

        // 7.1 Partnership in 'pending_verification'
        const unverifiedPart = await AgencyUniversityPartnership.create({
            partnership_id: `PRT_UNVER_${timestamp}`,
            agency_id: agencyBId,
            university_id: targetUniv2Id,
            university_name: "Unverified Medical Academy",
            validity_start_date: new Date("2026-01-01"),
            validity_end_date: new Date("2028-12-31"),
            verification_status: PARTNERSHIP_VERIFICATION_STATUS.PENDING_VERIFICATION,
            status: PARTNERSHIP_STATUS.ACTIVE
        });
        cleanupPartnershipIds.push(unverifiedPart.partnership_id);

        const sec07A = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                processing_agency_id: agencyBId,
                student_lead_id: studentLead2Id,
                partnership_id: unverifiedPart.partnership_id,
                university_id: targetUniv2Id,
                intake: "September 2026"
            }
        });
        recordTest(
            "B2B-SEC-07A",
            "Collaboration request referencing unverified partnership rejected",
            "HTTP 400",
            `HTTP ${sec07A.status}`,
            sec07A.status === 400
        );

        // 7.2 Partnership with expired date
        const expiredPart = await AgencyUniversityPartnership.create({
            partnership_id: `PRT_EXP_${timestamp}`,
            agency_id: agencyBId,
            university_id: targetUniv2Id,
            university_name: "Expired Medical Academy",
            validity_start_date: new Date("2020-01-01"),
            validity_end_date: new Date("2022-12-31"), // Expired!
            verification_status: PARTNERSHIP_VERIFICATION_STATUS.VERIFIED,
            status: PARTNERSHIP_STATUS.ACTIVE
        });
        cleanupPartnershipIds.push(expiredPart.partnership_id);

        const sec07B = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                processing_agency_id: agencyBId,
                student_lead_id: studentLead2Id,
                partnership_id: expiredPart.partnership_id,
                university_id: targetUniv2Id,
                intake: "September 2026"
            }
        });
        recordTest(
            "B2B-SEC-07B",
            "Collaboration request referencing expired partnership rejected",
            "HTTP 400",
            `HTTP ${sec07B.status}`,
            sec07B.status === 400
        );

        // 7.3 Partnership with suspended status
        const suspendedPart = await AgencyUniversityPartnership.create({
            partnership_id: `PRT_SUSP_${timestamp}`,
            agency_id: agencyBId,
            university_id: targetUniv2Id,
            university_name: "Suspended Medical Academy",
            validity_start_date: new Date("2026-01-01"),
            validity_end_date: new Date("2028-12-31"),
            verification_status: PARTNERSHIP_VERIFICATION_STATUS.VERIFIED,
            status: PARTNERSHIP_STATUS.SUSPENDED
        });
        cleanupPartnershipIds.push(suspendedPart.partnership_id);

        const sec07C = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                processing_agency_id: agencyBId,
                student_lead_id: studentLead2Id,
                partnership_id: suspendedPart.partnership_id,
                university_id: targetUniv2Id,
                intake: "September 2026"
            }
        });
        recordTest(
            "B2B-SEC-07C",
            "Collaboration request referencing suspended partnership rejected",
            "HTTP 400",
            `HTTP ${sec07C.status}`,
            sec07C.status === 400
        );

        // ============================================================================
        // 8. APPLICATION-LEVEL AUTHORISATION & COUNSELLOR ISOLATION
        // ============================================================================
        console.log("\n--- SECTION 8: Application-Level Authorisation & Caseload Isolation ---");

        // 8.1 Create Application 2 assigned to Counsellor 2 (Lead 2)
        const app2Res = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                student_lead_id: studentLead2Id,
                university_id: targetUniv1Id,
                intake: "September 2026"
            }
        });
        assert.strictEqual(app2Res.status, 201);
        const application2Id = app2Res.body.data.application.application_id;
        cleanupAppIds.push(application2Id);

        // Counsellor 1 tries to access Application 2 (assigned to Counsellor 2)
        const sec08A = await makeRequest(`/api/v1/applications/${application2Id}`, {
            headers: { "Authorization": `Bearer ${counsellor1Token}` }
        });
        recordTest(
            "B2B-SEC-08A",
            "Counsellor 1 blocked from accessing Application 2 in Counsellor 2's caseload",
            "HTTP 403",
            `HTTP ${sec08A.status}`,
            sec08A.status === 403
        );

        // Counsellor 1 lists applications (Should NOT include Application 2)
        const sec08B = await makeRequest("/api/v1/applications", {
            headers: { "Authorization": `Bearer ${counsellor1Token}` }
        });
        const c1AppList = sec08B.body?.data?.applications || [];
        const sawApp2 = c1AppList.some(a => a.application_id === application2Id);
        recordTest(
            "B2B-SEC-08B",
            "Counsellor application list strictly isolated to assigned caseload",
            "false (Application 2 hidden)",
            `sawApp2: ${sawApp2}`,
            sec08B.status === 200 && !sawApp2
        );

        // Third-Party Agency C tries to access Application 2
        const sec08C = await makeRequest(`/api/v1/applications/${application2Id}`, {
            headers: { "Authorization": `Bearer ${agencyCToken}` }
        });
        recordTest(
            "B2B-SEC-08C",
            "Third-Party Agency C blocked from accessing Application 2",
            "HTTP 403",
            `HTTP ${sec08C.status}`,
            sec08C.status === 403
        );

        // ============================================================================
        // 9. COLLABORATION AGREEMENT ENFORCEMENT & SPOOFING
        // ============================================================================
        console.log("\n--- SECTION 9: Collaboration Agreement Enforcement & Anti-Spoofing ---");

        // 9.1 Commercial terms do not sum to 100%
        const sec09A = await makeRequest(`/api/v1/collaborations/${collab1Id}/counter-offer`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { source_agency_share_percentage: 60, processing_agency_share_percentage: 50 } // Sum = 110%
        });
        recordTest(
            "B2B-SEC-09A",
            "Commercial counter-offer rejecting terms where shares do not sum to 100%",
            "HTTP 400",
            `HTTP ${sec09A.status}`,
            sec09A.status === 400
        );

        // 9.2 University Spoofing: Using collab1 (approved for Target Univ 1) to create application for Target Univ 2
        const sec09B = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                student_lead_id: studentLead1Id,
                university_id: targetUniv2Id, // Spoofed university!
                intake: "September 2026",
                collaboration_id: collab1Id
            }
        });
        recordTest(
            "B2B-SEC-09B",
            "Anti-Spoofing: Application rejected when university does not match authorized collaboration agreement",
            "HTTP 400",
            `HTTP ${sec09B.status}`,
            sec09B.status === 400
        );

        // ============================================================================
        // 10. AGENCY SUSPENSION AND PARTNERSHIP EXPIRY AT SUBMISSION GATE
        // ============================================================================
        console.log("\n--- SECTION 10: Agency Suspension and Partnership Expiry Gates ---");

        // 10.1 Direct suspension of Agency C
        await Agency.updateOne({ agency_id: agencyCId }, { $set: { status: AGENCY_STATUS.SUSPENDED, suspension_reason: "Fraudulent representation" } });
        const sec10A = await makeRequest("/api/v1/agencies/dashboard", {
            headers: { "Authorization": `Bearer ${agencyCToken}` }
        });
        recordTest(
            "B2B-SEC-10A",
            "Suspended Agency C requests strictly rejected with 403 AGENCY_SUSPENDED",
            "HTTP 403",
            `HTTP ${sec10A.status}`,
            sec10A.status === 403 && sec10A.body?.code === "AGENCY_SUSPENDED"
        );

        // 10.2 Suspended Agency C login blocked
        const sec10B = await makeRequest("/api/v1/agencies/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { email: `charlie_${timestamp}@agencyc.com`, password: "SecurePassword123!" }
        });
        recordTest(
            "B2B-SEC-10B",
            "Suspended Agency C login blocked with 403",
            "HTTP 403",
            `HTTP ${sec10B.status}`,
            sec10B.status === 403
        );

        // 10.3 Suspend Partner Agency B: Verify Agency A cannot submit application via suspended partner
        await Agency.updateOne({ agency_id: agencyBId }, { $set: { status: AGENCY_STATUS.SUSPENDED } });
        const sec10C = await makeRequest(`/api/v1/applications/${collabAppId}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { submission_reference: "SUB_SUSPENDED_PARTNER" }
        });
        recordTest(
            "B2B-SEC-10C",
            "Application submission blocked when processing partner agency is suspended",
            "HTTP 403",
            `HTTP ${sec10C.status}`,
            sec10C.status === 403
        );
        // Restore Agency B
        await Agency.updateOne({ agency_id: agencyBId }, { $set: { status: AGENCY_STATUS.ACTIVE } });

        // 10.4 Expire Partner B's Partnership: Verify submission blocked at gate
        await AgencyUniversityPartnership.updateOne({ partnership_id: partnershipBId }, { $set: { validity_end_date: new Date("2021-01-01") } });
        const sec10D = await makeRequest(`/api/v1/applications/${collabAppId}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { submission_reference: "SUB_EXPIRED_PARTNERSHIP" }
        });
        recordTest(
            "B2B-SEC-10D",
            "Application submission blocked when partner's university partnership has expired",
            "HTTP 400",
            `HTTP ${sec10D.status}`,
            sec10D.status === 400
        );
        // Restore validity
        await AgencyUniversityPartnership.updateOne({ partnership_id: partnershipBId }, { $set: { validity_end_date: new Date("2028-12-31") } });

        // ============================================================================
        // 11. CROSS-AGENCY API ACCESS ATTEMPTS
        // ============================================================================
        console.log("\n--- SECTION 11: Cross-Agency API Access Attempts ---");

        // 11.1 Agency A attempts to access Agency B's partnership
        const sec11A = await makeRequest(`/api/v1/partnerships/${partnershipBId}`, {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        recordTest(
            "B2B-SEC-11A",
            "Cross-agency partnership retrieval rejected (Agency A querying Agency B's partnership)",
            "HTTP 404",
            `HTTP ${sec11A.status}`,
            sec11A.status === 404
        );

        // 11.2 Agency A attempts to update Agency B's partnership
        const sec11B = await makeRequest(`/api/v1/partnerships/${partnershipBId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { turnaround_days: 99 }
        });
        recordTest(
            "B2B-SEC-11B",
            "Cross-agency partnership modification rejected",
            "HTTP 404",
            `HTTP ${sec11B.status}`,
            sec11B.status === 404
        );

        // 11.3 Third-Party Agency C attempts to accept collaboration between A and B
        const sec11C = await makeRequest(`/api/v1/collaborations/${collab1Id}/accept`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${agencyCToken}` }
        });
        recordTest(
            "B2B-SEC-11C",
            "Unauthorized third-party Agency C blocked from accepting private collaboration between A and B",
            "HTTP 403",
            `HTTP ${sec11C.status}`,
            sec11C.status === 403
        );

        // ============================================================================
        // 12. AUDIT HISTORY INTEGRITY
        // ============================================================================
        console.log("\n--- SECTION 12: Audit History Integrity ---");

        // 12.1 Now submit application legally and verify audit entries
        const legitSubmit = await makeRequest(`/api/v1/applications/${collabAppId}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { submission_reference: `SUB_LEGIT_${timestamp}` }
        });
        assert.strictEqual(legitSubmit.status, 200);

        // Inspect Application status_history
        const dbApp = await Application.findOne({ application_id: collabAppId });
        const hasCreatedAudit = dbApp.status_history.some(h => h.new_status === APPLICATION_STATUS.DOCUMENTS_PENDING);
        const hasSubmittedAudit = dbApp.status_history.some(h => h.new_status === APPLICATION_STATUS.SUBMITTED && h.changed_by_agency_id === agencyAId);
        recordTest(
            "B2B-SEC-12A",
            "Application status_history contains immutable chronological audit records with actor IDs and timestamps",
            "true",
            String(hasCreatedAudit && hasSubmittedAudit),
            hasCreatedAudit && hasSubmittedAudit
        );

        // Inspect Collaboration timeline
        const dbCollab = await AgencyCollaboration.findOne({ collaboration_id: collab1Id });
        const hasReqCreated = dbCollab.timeline.some(t => t.action === "REQUEST_CREATED");
        const hasCounterSubmitted = dbCollab.timeline.some(t => t.action === "COUNTER_PROPOSAL_SUBMITTED");
        const hasActivated = dbCollab.timeline.some(t => t.action === "COLLABORATION_ACTIVATED");
        recordTest(
            "B2B-SEC-12B",
            "Collaboration timeline accurately preserves all bilateral negotiation events and actor attributions",
            "true",
            String(hasReqCreated && hasCounterSubmitted && hasActivated),
            hasReqCreated && hasCounterSubmitted && hasActivated
        );

        // Inspect Student Lead notes audit
        const dbLeadAudit = await AgencyStudentLead.findOne({ lead_id: studentLead1Id });
        const hasRevokeNote = dbLeadAudit.counsellor_notes.some(n => n.note.includes("[CONSENT REVOKED]"));
        recordTest(
            "B2B-SEC-12C",
            "Student lead audit log captures consent status transitions with author attribution",
            "true",
            String(hasRevokeNote),
            hasRevokeNote
        );

    } finally {
        console.log("\n--- CLEANING UP AUDIT TEST FIXTURES ---");
        if (cleanupAgencyIds.length > 0) {
            await Agency.deleteMany({ agency_id: { $in: cleanupAgencyIds } });
            await AgencyMember.deleteMany({ agency_id: { $in: cleanupAgencyIds } });
        }
        if (cleanupLeadIds.length > 0) {
            await AgencyStudentLead.deleteMany({ lead_id: { $in: cleanupLeadIds } });
        }
        if (cleanupPartnershipIds.length > 0) {
            await AgencyUniversityPartnership.deleteMany({ partnership_id: { $in: cleanupPartnershipIds } });
        }
        if (cleanupCollabIds.length > 0) {
            await AgencyCollaboration.deleteMany({ collaboration_id: { $in: cleanupCollabIds } });
        }
        if (cleanupAppIds.length > 0) {
            await Application.deleteMany({ application_id: { $in: cleanupAppIds } });
            await ApplicationComment.deleteMany({ application_id: { $in: cleanupAppIds } });
        }
        console.log("✔ Audit fixtures cleaned up.");

        if (server) server.close();
        await disconnectDatabases();
    }

    console.log("\n================================================================================");
    console.log("                        AUDIT EXECUTION SUMMARY                                ");
    console.log("================================================================================");
    const total = testResults.length;
    const passed = testResults.filter(t => t.pass).length;
    const failed = total - passed;

    console.log(`Total Security Audit Tests: ${total}`);
    console.log(`Passed:                     ${passed}`);
    console.log(`Failed:                     ${failed}`);

    if (failed > 0) {
        console.error(`\n❌ ${failed} security tests failed!`);
        process.exit(1);
    } else {
        console.log("\n🎉 ALL ADVANCED B2B SECURITY AUDIT TESTS PASSED PERFECTLY!");
    }
};

runB2BSecurityAudit().catch((err) => {
    console.error("❌ Fatal audit suite error:", err);
    process.exit(1);
});

