"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");
const bcrypt = require("bcryptjs");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();

// Ensure default P2P decommissioning applies for this test suite
delete process.env.ENABLE_LEGACY_P2P;

const app = require("../app");
const { connectDatabases, disconnectDatabases, cseConnection } = require("../config/database");
const { Agency } = require("../model/b2b-models/Agency");
const { AgencyMember, AGENCY_ROLES } = require("../model/b2b-models/AgencyMember");
const { AgencyStudentLead } = require("../model/b2b-models/AgencyStudentLead");
const { Application } = require("../model/b2b-models/Application");
const { ApplicationOffer } = require("../model/b2b-models/ApplicationOffer");
const { InternalOpsStaff, INTERNAL_ROLES } = require("../model/b2b-models/InternalOpsStaff");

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

const runHubAndSpokeTestSuite = async () => {
    console.log("================================================================================");
    console.log("   MBBS.NET — HUB-AND-SPOKE MASTER PARTNER ARCHITECTURAL VERIFICATION SUITE   ");
    console.log("   Agency A (Lead Owner) -> MBBS.net Central Desk -> University Admissions Desk   ");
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
    const cleanupAgencyIds = [];
    const cleanupLeadIds = [];
    const cleanupAppIds = [];
    const cleanupOfferIds = [];
    const cleanupStaffIds = [];

    let agencyAToken, agencyAId, memberAId;
    let studentLeadId;
    let targetUnivId = "09bdf4dd9e6d2872e83618a9";
    let applicationId;
    let offerId;
    let opsLeadToken, admissionsOfficerToken;
    let opsLeadStaffId, admissionsOfficerStaffId;

    try {
        const univ = await cseConnection.collection("universities").findOne();
        if (univ) targetUnivId = String(univ._id);

        // =========================================================================
        // SECTION 1: Verification of Decommissioned P2P Subsystems (410 Gone)
        // =========================================================================
        console.log("\n--- SECTION 1: Decommissioned Peer-to-Peer Route Gating ---");

        const collab410Res = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: { target_agency_id: "ANY_AGENCY" }
        });
        assert.strictEqual(collab410Res.status, 410, "POST /api/v1/collaborations must return 410 Gone");
        assert.strictEqual(collab410Res.body.code, "ENDPOINT_DECOMMISSIONED");
        console.log("✔ Test 1 PASS: /api/v1/collaborations is decommissioned with HTTP 410 Gone.");

        const adminPartnership410Res = await makeRequest("/api/v1/admin/b2b/partnerships/expire", {
            method: "POST",
            headers: { "Content-Type": "application/json" }
        });
        assert.strictEqual(adminPartnership410Res.status, 410, "POST /api/v1/admin/b2b/partnerships/* must return 410 Gone");
        assert.strictEqual(adminPartnership410Res.body.code, "ENDPOINT_DECOMMISSIONED");
        console.log("✔ Test 2 PASS: /api/v1/admin/b2b/partnerships is decommissioned with HTTP 410 Gone.");

        // =========================================================================
        // SECTION 2: Agency A Onboarding & Partnership Deprecation Warnings
        // =========================================================================
        console.log("\n--- SECTION 2: Agency A Setup & Deprecation Headers ---");

        const regARes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `HubSpoke Agency A ${timestamp} Ltd`,
                brand_name: `Agency A ${timestamp}`,
                registration_number: `REG-A-${timestamp}`,
                country: "India",
                city: "New Delhi",
                primary_contact: {
                    name: "Aakash Sharma",
                    email: `aakash_${timestamp}@agencya.com`,
                    phone: "+919811111111"
                },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regARes.status, 201, `Failed to register agency: ${JSON.stringify(regARes.body)}`);
        agencyAId = regARes.body.data.agency.agency_id;
        agencyAToken = regARes.body.data.token;
        cleanupAgencyIds.push(agencyAId);
        await Agency.updateOne({ agency_id: agencyAId }, { $set: { verification_status: "verified", status: "active" } });
        console.log(`✔ Registered and verified Agency A: ${agencyAId}`);

        // Verify Warning header on deprecated partnership endpoints
        const partPostRes = await makeRequest("/api/v1/partnerships", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyAToken}`
            },
            body: {
                university_id: targetUnivId,
                status: "active"
            }
        });
        assert.ok(partPostRes.headers["warning"], "POST /api/v1/partnerships must include Warning header");
        assert.ok(partPostRes.headers["warning"].includes("299"), "Warning header must carry code 299");
        console.log("✔ Test 3 PASS: POST /api/v1/partnerships emits HTTP 299 Deprecation Warning.");

        const partDiscoverRes = await makeRequest("/api/v1/partnerships/discover", {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.ok(partDiscoverRes.headers["warning"], "GET /api/v1/partnerships/discover must include Warning header");
        assert.ok(partDiscoverRes.headers["warning"].includes("299"), "Warning header must carry code 299");
        console.log("✔ Test 4 PASS: GET /api/v1/partnerships/discover emits HTTP 299 Deprecation Warning.");

        // =========================================================================
        // SECTION 3: Agency A Student Lead Intake (Lead Ownership Protected)
        // =========================================================================
        console.log("\n--- SECTION 3: Student Lead Intake & Multi-Tenant Lead Isolation ---");

        const leadRes = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyAToken}`
            },
            body: {
                first_name: "Siddharth",
                last_name: "Verma",
                email: `siddharth_${timestamp}@student.com`,
                phone: `+9197${String(timestamp).slice(-8)}`,
                date_of_birth: "2004-05-15",
                nationality: "Indian",
                academic_profile: {
                    tenth_percentage: 89.5,
                    twelfth_pcb_percentage: 86.0,
                    neet_status: "QUALIFIED",
                    neet_score: 590
                }
            }
        });
        assert.strictEqual(leadRes.status, 201, `Failed to create lead: ${JSON.stringify(leadRes.body)}`);
        studentLeadId = leadRes.body.data.lead.lead_id;
        cleanupLeadIds.push(studentLeadId);
        assert.strictEqual(leadRes.body.data.lead.agency_id, agencyAId);
        console.log(`✔ Test 5 PASS: Student Lead created (${studentLeadId}), strictly isolated to Agency A.`);

        // =========================================================================
        // SECTION 4: Direct Application Submission to Central Desk (Zero Peer-to-Peer)
        // =========================================================================
        console.log("\n--- SECTION 4: Direct Application Intake to MBBS.net Central Desk ---");

        const createAppRes = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyAToken}`
            },
            body: {
                student_lead_id: studentLeadId,
                university_id: targetUnivId,
                intake: "September 2026",
                course_name: "Bachelor of Medicine, Bachelor of Surgery (MBBS)",
                degree_type: "MBBS",
                annual_tuition_fee_usd: 42000
            }
        });
        assert.strictEqual(createAppRes.status, 201);
        applicationId = createAppRes.body.data.application.application_id;
        cleanupAppIds.push(applicationId);

        const createdApp = createAppRes.body.data.application;
        assert.strictEqual(createdApp.processing_desk, "MBBS_NET_CENTRAL_DESK");
        assert.strictEqual(createdApp.collaboration_id, null);
        assert.strictEqual(createdApp.source_agency_id, agencyAId);
        assert.strictEqual(createdApp.status, "documents_pending");
        assert.ok(createdApp.document_checklist.length >= 5);
        console.log(`✔ Test 6 PASS: Application ${applicationId} submitted directly to MBBS_NET_CENTRAL_DESK with no collaboration requirement.`);

        // Upload all mandatory checklist documents
        const mandatoryDocs = [
            { type: "PASSPORT", url: `https://docs.mbbs.net/${timestamp}/passport.pdf` },
            { type: "10TH_MARKSHEET", url: `https://docs.mbbs.net/${timestamp}/10th.pdf` },
            { type: "12TH_PCB_MARKSHEET", url: `https://docs.mbbs.net/${timestamp}/12th.pdf` },
            { type: "NEET_SCORECARD", url: `https://docs.mbbs.net/${timestamp}/neet.pdf` },
            { type: "PASSPORT_SIZE_PHOTO", url: `https://docs.mbbs.net/${timestamp}/photo.jpg` }
        ];

        for (const doc of mandatoryDocs) {
            const upRes = await makeRequest(`/api/v1/applications/${applicationId}/documents`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${agencyAToken}`
                },
                body: {
                    document_type: doc.type,
                    file_url: doc.url,
                    file_name: path.basename(doc.url)
                }
            });
            assert.strictEqual(upRes.status, 200);
        }
        console.log("✔ Test 7 PASS: Agency A uploaded all mandatory compliance documents.");

        // =========================================================================
        // SECTION 5: Internal Operations Staff Setup & Central Queue Triage
        // =========================================================================
        console.log("\n--- SECTION 5: Internal Admissions Desk Authentication & Triage Queue ---");

        opsLeadStaffId = `STF_LEAD_${timestamp}`;
        admissionsOfficerStaffId = `STF_OFFICER_${timestamp}`;
        cleanupStaffIds.push(opsLeadStaffId, admissionsOfficerStaffId);

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash("OpsPassword123!", salt);

        await InternalOpsStaff.create([
            {
                staff_id: opsLeadStaffId,
                email: `ops_lead_${timestamp}@mbbs.net`,
                password_hash: hashedPassword,
                full_name: "Vikram Malhotra (Ops Lead)",
                role: INTERNAL_ROLES.OPS_LEAD,
                is_active: true
            },
            {
                staff_id: admissionsOfficerStaffId,
                email: `admissions_officer_${timestamp}@mbbs.net`,
                password_hash: hashedPassword,
                full_name: "Pooja Hegde (Admissions Desk)",
                role: INTERNAL_ROLES.ADMISSIONS_OFFICER,
                is_active: true
            }
        ]);

        const leadLoginRes = await makeRequest("/api/v1/internal/ops/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: `ops_lead_${timestamp}@mbbs.net`,
                password: "OpsPassword123!"
            }
        });
        assert.strictEqual(leadLoginRes.status, 200, `Failed to login ops lead: ${JSON.stringify(leadLoginRes.body)}`);
        opsLeadToken = leadLoginRes.body.data.token;

        const officerLoginRes = await makeRequest("/api/v1/internal/ops/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: `admissions_officer_${timestamp}@mbbs.net`,
                password: "OpsPassword123!"
            }
        });
        assert.strictEqual(officerLoginRes.status, 200, `Failed to login admissions officer: ${JSON.stringify(officerLoginRes.body)}`);
        admissionsOfficerToken = officerLoginRes.body.data.token;
        console.log(`✔ Authenticated Internal Staff: Ops Lead (${opsLeadStaffId}) & Admissions Officer (${admissionsOfficerStaffId}).`);

        // Central Queue Triage Query
        const queueRes = await makeRequest("/api/v1/internal/ops/applications/queue?status=under_internal_review", {
            headers: { "Authorization": `Bearer ${admissionsOfficerToken}` }
        });
        assert.strictEqual(queueRes.status, 200);
        assert.ok(queueRes.body.data.queue.length >= 1);

        const queueItem = queueRes.body.data.queue.find(q => q.application_id === applicationId);
        assert.ok(queueItem, "Created application must appear in Central Admissions Queue");
        assert.strictEqual(typeof queueItem.days_in_queue, "number");
        assert.strictEqual(queueItem.readiness.uploaded_docs_count, 5);
        assert.strictEqual(queueItem.student.full_name, "Siddharth Verma");
        assert.strictEqual(queueItem.student.neet_score, 590);
        console.log(`✔ Test 8 PASS: Central Queue retrieved application with metrics (Days in queue: ${queueItem.days_in_queue}, Uploaded docs: 5).`);

        // =========================================================================
        // SECTION 6: Central Desk Assignment & Document Compliance Verification
        // =========================================================================
        console.log("\n--- SECTION 6: Application Assignment & Central Document Verification ---");

        const assignRes = await makeRequest(`/api/v1/internal/ops/applications/${applicationId}/assign`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${opsLeadToken}`
            },
            body: {
                assigned_officer_id: admissionsOfficerStaffId,
                priority: "urgent"
            }
        });
        assert.strictEqual(assignRes.status, 200, `Failed to assign application: ${JSON.stringify(assignRes.body)}`);
        const assignedApp = assignRes.body.data.application;
        assert.strictEqual(assignedApp.internal_assignment.assigned_officer_id, admissionsOfficerStaffId);
        assert.strictEqual(assignedApp.internal_assignment.priority, "urgent");
        console.log(`✔ Test 9 PASS: Ops Lead successfully assigned application to Admissions Officer (${admissionsOfficerStaffId}, Priority: urgent).`);

        // Verify all 5 documents by Central Desk
        for (const doc of mandatoryDocs) {
            const verifyDocRes = await makeRequest(`/api/v1/internal/ops/applications/${applicationId}/documents/verify`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${admissionsOfficerToken}`
                },
                body: {
                    document_type: doc.type,
                    status: "verified"
                }
            });
            assert.strictEqual(verifyDocRes.status, 200);
        }

        const appAfterVerify = await Application.findOne({ application_id: applicationId }).lean();
        assert.strictEqual(appAfterVerify.status, "ready_to_submit");
        console.log("✔ Test 10 PASS: All mandatory documents verified by Central Desk; Application auto-transitioned to 'ready_to_submit'.");

        // =========================================================================
        // SECTION 7: University Dispatch (Submission to Direct University Desk)
        // =========================================================================
        console.log("\n--- SECTION 7: Direct University Dispatch ---");

        const dispatchRef = `UNIV_DISP_${timestamp}`;
        const dispatchRes = await makeRequest(`/api/v1/internal/ops/applications/${applicationId}/dispatch`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${admissionsOfficerToken}`
            },
            body: {
                university_submission_reference: dispatchRef,
                university_portal_url: "https://admissions.medicaluniversity.edu/portal/verify",
                notes: "Dossier officially submitted to Dean of International Admissions."
            }
        });
        assert.strictEqual(dispatchRes.status, 200);
        const dispatchedApp = dispatchRes.body.data.application;
        assert.strictEqual(dispatchedApp.status, "submitted");
        assert.strictEqual(dispatchedApp.dispatch_details.university_submission_reference, dispatchRef);
        assert.strictEqual(dispatchedApp.dispatch_details.dispatched_by_officer_id, admissionsOfficerStaffId);
        console.log(`✔ Test 11 PASS: Application dispatched to University Admissions Desk (Reference: ${dispatchRef}, Status -> submitted).`);

        // =========================================================================
        // SECTION 8: Offer Issuance by MBBS.net Central Desk
        // =========================================================================
        console.log("\n--- SECTION 8: Official University Offer Issuance by Central Desk ---");

        const issueOfferRes = await makeRequest(`/api/v1/internal/ops/applications/${applicationId}/offers`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${admissionsOfficerToken}`
            },
            body: {
                offer_type: "conditional",
                financials: {
                    annual_tuition_fee: 42000,
                    deposit_required: 5000,
                    currency: "USD",
                    deposit_due_date: "2026-08-31"
                },
                offer_letter: {
                    file_url: `https://docs.mbbs.net/${timestamp}/official_offer.pdf`,
                    issue_date: "2026-06-01",
                    expiry_date: "2026-09-01"
                },
                conditions: [
                    {
                        condition_id: "CND_1",
                        condition_text: "Submit Apostilled 12th PCB Marksheet before orientation.",
                        is_met: false
                    }
                ],
                remarks: "Official Conditional Offer issued via MBBS.net University Admissions Desk."
            }
        });
        assert.strictEqual(issueOfferRes.status, 201);
        offerId = issueOfferRes.body.data.offer.offer_id;
        cleanupOfferIds.push(offerId);

        const issuedOffer = issueOfferRes.body.data.offer;
        assert.strictEqual(issuedOffer.issued_by_type, "INTERNAL_DESK");
        assert.strictEqual(issuedOffer.issued_by_officer_id, admissionsOfficerStaffId);
        assert.strictEqual(issuedOffer.source_agency_id, agencyAId);
        assert.strictEqual(issuedOffer.status, "issued");

        const appAfterOffer = await Application.findOne({ application_id: applicationId }).lean();
        assert.strictEqual(appAfterOffer.status, "conditional_offer");
        console.log(`✔ Test 12 PASS: Central Desk issued official university offer ${offerId} (Application status -> conditional_offer).`);

        // =========================================================================
        // SECTION 9: Agency A Student Offer Acceptance & Deposit
        // =========================================================================
        console.log("\n--- SECTION 9: Student Offer Acceptance & Deposit Recording ---");

        // Agency A reads offer
        const getOfferRes = await makeRequest(`/api/v1/offers/${offerId}`, {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.strictEqual(getOfferRes.status, 200);
        assert.strictEqual(getOfferRes.body.data.offer.offer_id, offerId);

        // Agency A accepts offer on behalf of student
        const acceptRes = await makeRequest(`/api/v1/offers/${offerId}/accept`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyAToken}`
            },
            body: {
                signed_offer_url: `https://docs.mbbs.net/${timestamp}/signed_offer.pdf`,
                remarks: "Student accepted university admission terms and signed the offer letter."
            }
        });
        assert.strictEqual(acceptRes.status, 200);
        assert.strictEqual(acceptRes.body.data.offer.status, "accepted");

        const appAfterAccept = await Application.findOne({ application_id: applicationId }).lean();
        assert.strictEqual(appAfterAccept.status, "offer_accepted");
        console.log("✔ Test 13 PASS: Agency A accepted offer; Application status synchronized to 'offer_accepted'.");

        // Agency A records tuition deposit payment
        const depositRes = await makeRequest(`/api/v1/offers/${offerId}/deposit`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyAToken}`
            },
            body: {
                payment_reference: `DEP_SWIFT_${timestamp}`,
                deposit_amount: 5000
            }
        });
        assert.strictEqual(depositRes.status, 200);
        assert.strictEqual(depositRes.body.data.offer.financials.deposit_paid, true);
        console.log("✔ Test 14 PASS: Tuition deposit payment recorded ($5,000 USD via SWIFT).");

        // =========================================================================
        // SECTION 10: Condition Fulfillment & Final Admission Confirmation
        // =========================================================================
        console.log("\n--- SECTION 10: Final Admission Confirmation by Central Admissions Desk ---");

        // Central Admissions Officer fulfills condition CND_1
        const fulfillCondRes = await makeRequest(`/api/v1/offers/${offerId}/conditions/CND_1`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${admissionsOfficerToken}`
            },
            body: {
                is_met: true,
                proof_url: `https://docs.mbbs.net/${timestamp}/apostilled_marksheet.pdf`
            }
        });
        assert.strictEqual(fulfillCondRes.status, 200);
        const cond1 = fulfillCondRes.body.data.offer.conditions.find(c => c.condition_id === "CND_1");
        assert.strictEqual(cond1.is_met, true);
        console.log("✔ Test 15 PASS: Central Admissions Officer marked condition CND_1 as fulfilled.");

        // Central Admissions Officer confirms final university admission
        const confirmAdmissionRes = await makeRequest(`/api/v1/offers/${offerId}/confirm-admission`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${admissionsOfficerToken}`
            },
            body: {
                remarks: "University Registrar issued official Confirmation of Enrolment (CoE) and student visa support letter."
            }
        });
        assert.strictEqual(confirmAdmissionRes.status, 200);
        assert.strictEqual(confirmAdmissionRes.body.data.offer.status, "confirmed");

        const finalApp = await Application.findOne({ application_id: applicationId }).lean();
        assert.strictEqual(finalApp.status, "admission_confirmed");
        console.log("✔ Test 16 PASS: Final admission confirmed by Central Desk; Application status is 'admission_confirmed'.");

        console.log("\n================================================================================");
        console.log("   🎉 ALL 16 ARCHITECTURAL HUB-AND-SPOKE MASTER PARTNER TESTS PASSED 100%!     ");
        console.log("================================================================================\n");

    } finally {
        console.log("--- CLEANING UP TEST ARTIFACTS ---");
        try {
            if (cleanupOfferIds.length) {
                await ApplicationOffer.deleteMany({ offer_id: { $in: cleanupOfferIds } });
            }
            if (cleanupAppIds.length) {
                await Application.deleteMany({ application_id: { $in: cleanupAppIds } });
            }
            if (cleanupLeadIds.length) {
                await AgencyStudentLead.deleteMany({ lead_id: { $in: cleanupLeadIds } });
            }
            if (cleanupAgencyIds.length) {
                await Agency.deleteMany({ agency_id: { $in: cleanupAgencyIds } });
                await AgencyMember.deleteMany({ agency_id: { $in: cleanupAgencyIds } });
            }
            if (cleanupStaffIds.length) {
                await InternalOpsStaff.deleteMany({ staff_id: { $in: cleanupStaffIds } });
            }
            console.log("✔ Cleaned up temporary test data.");
        } catch (cleanupErr) {
            console.error("Cleanup warning:", cleanupErr.message);
        }

        if (server) {
            await new Promise((resolve) => server.close(resolve));
            console.log("✔ Closed HTTP test server.");
        }

        await disconnectDatabases();
        console.log("✔ Disconnected MongoDB clusters.");
    }
};

runHubAndSpokeTestSuite().catch((err) => {
    console.error("❌ Test Suite Failure:", err);
    process.exit(1);
});
