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
const { ApplicationOffer, OFFER_STATUS, OFFER_TYPE } = require("../model/b2b-models/ApplicationOffer");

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

const runOfferTests = async () => {
    console.log("================================================================================");
    console.log("   MBBS.NET — B2B OFFER & ADMISSION MANAGEMENT INTEGRATION TEST SUITE          ");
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
    const cleanupPartnershipIds = [];
    const cleanupCollabIds = [];
    const cleanupAppIds = [];
    const cleanupOfferIds = [];

    try {
        let targetUnivId = "09bdf4dd9e6d2872e83618a9";
        const univDoc = await cseConnection.collection("universities").findOne();
        if (univDoc) targetUnivId = String(univDoc._id);

        let adminDoc = await PlatformAdmin.findOne({ is_active: true });
        if (!adminDoc) {
            adminDoc = await PlatformAdmin.create({
                id: 999997,
                username: "offer_admin",
                password_hash: "hash",
                is_active: true,
                token_version: 0
            });
        }
        const signingKey = getAdminSigningKey();
        const adminToken = jwt.sign(
            { id: adminDoc._id, admin_id: adminDoc.id, username: adminDoc.username, role: "platform_admin", token_type: "admin_access", token_version: adminDoc.token_version || 0 },
            signingKey.key,
            { algorithm: "HS256", expiresIn: "1h" }
        );

        // 1. Setup Agency A (Source) & Agency B (Partner) & Agency C (Third Party)
        console.log("\n--- SETUP: Agencies & Collaboration ---");
        const regARes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Offer Agency A ${timestamp} Ltd`,
                brand_name: `OffAgA_${timestamp}`,
                registration_number: `REG-OFA-${timestamp}`,
                country: "India",
                city: "Pune",
                primary_contact: { name: "Ananya Source", email: `ananya_${timestamp}@agencya.com`, phone: "+919811112201" },
                password: "SecurePassword123!"
            }
        });
        const agencyAId = regARes.body.data.agency.agency_id;
        const agencyAToken = regARes.body.data.token;
        cleanupAgencyIds.push(agencyAId);

        const regBRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Offer Agency B ${timestamp} Ltd`,
                brand_name: `OffAgB_${timestamp}`,
                registration_number: `REG-OFB-${timestamp}`,
                country: "India",
                city: "Nagpur",
                primary_contact: { name: "Brijesh Partner", email: `brijesh_${timestamp}@agencyb.com`, phone: "+919822223302" },
                password: "SecurePassword123!"
            }
        });
        const agencyBId = regBRes.body.data.agency.agency_id;
        const agencyBToken = regBRes.body.data.token;
        cleanupAgencyIds.push(agencyBId);

        const regCRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `Offer Agency C ${timestamp} Ltd`,
                brand_name: `OffAgC_${timestamp}`,
                registration_number: `REG-OFC-${timestamp}`,
                country: "India",
                city: "Jaipur",
                primary_contact: { name: "Chetan Intruder", email: `chetan_${timestamp}@agencyc.com`, phone: "+919833334403" },
                password: "SecurePassword123!"
            }
        });
        const agencyCId = regCRes.body.data.agency.agency_id;
        const agencyCToken = regCRes.body.data.token;
        cleanupAgencyIds.push(agencyCId);

        await Agency.updateOne({ agency_id: agencyAId }, { $set: { verification_status: "verified", status: "active" } });
        await Agency.updateOne({ agency_id: agencyBId }, { $set: { verification_status: "verified", status: "active" } });
        await Agency.updateOne({ agency_id: agencyCId }, { $set: { verification_status: "verified", status: "active" } });

        // Agency B Partnership
        const partRes = await makeRequest("/api/v1/partnerships", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: {
                university_id: targetUnivId,
                validity_start_date: "2026-01-01",
                validity_end_date: "2028-12-31",
                supported_intakes: ["September 2026"]
            }
        });
        const partnershipBId = partRes.body.data.partnership.partnership_id;
        cleanupPartnershipIds.push(partnershipBId);
        await makeRequest(`/api/v1/admin/b2b/partnerships/${partnershipBId}/verify`, {
            method: "PATCH",
            headers: { "Authorization": `Bearer ${adminToken}` }
        });

        // Student Lead
        const leadRes = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                first_name: "Kavya",
                last_name: "Iyer",
                email: `kavya_${timestamp}@gmail.com`,
                phone: "+919855556605",
                student_consent: { is_consented: true }
            }
        });
        const studentLeadId = leadRes.body?.data?.lead?.lead_id;
        cleanupLeadIds.push(studentLeadId);

        // Collaboration
        const collabRes = await makeRequest("/api/v1/collaborations", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                processing_agency_id: agencyBId,
                student_lead_id: studentLeadId,
                partnership_id: partnershipBId,
                university_id: targetUnivId,
                intake: "September 2026",
                commercial_terms: {
                    source_agency_share_percentage: 60,
                    processing_agency_share_percentage: 40
                }
            }
        });
        if (collabRes.status !== 201) {
            console.error("Collab create failed:", collabRes.status, collabRes.body);
        }
        const collabId = collabRes.body?.data?.collaboration?.collaboration_id;
        cleanupCollabIds.push(collabId);
        // Accept by Agency B
        await makeRequest(`/api/v1/collaborations/${collabId}/accept`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });

        // Application
        const appRes = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                student_lead_id: studentLeadId,
                university_id: targetUnivId,
                intake: "September 2026",
                collaboration_id: collabId
            }
        });
        const applicationId = appRes.body.data.application.application_id;
        cleanupAppIds.push(applicationId);

        // Upload and verify docs so application can be submitted
        const mandatoryDocs = ["PASSPORT", "10TH_MARKSHEET", "12TH_PCB_MARKSHEET", "NEET_SCORECARD", "PASSPORT_SIZE_PHOTO"];
        for (const doc of mandatoryDocs) {
            await makeRequest(`/api/v1/applications/${applicationId}/documents`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
                body: { document_type: doc, file_url: `https://docs.mbbs.net/${doc.toLowerCase()}.pdf` }
            });
            await makeRequest(`/api/v1/applications/${applicationId}/documents/verify`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
                body: { document_type: doc, verification_status: "verified" }
            });
        }
        await makeRequest(`/api/v1/applications/${applicationId}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { submission_reference: `SUB_APP_${timestamp}` }
        });
        console.log(`✔ Setup completed. Application ${applicationId} is in 'submitted' status.`);

        // -------------------------------------------------------------------------
        // SECTION 1: Offer Issuance & Permission Enforcements
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 1: Offer Issuance & Access Controls ---");

        // Test 1: Unauthorized third-party Agency C blocked from issuing offer
        const unauthIssue = await makeRequest("/api/v1/offers", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyCToken}` },
            body: {
                application_id: applicationId,
                offer_type: "conditional",
                financials: { annual_tuition_fee: 45000 },
                offer_letter: { file_url: "https://docs.mbbs.net/offers/offer.pdf", expiry_date: "2026-12-31" }
            }
        });
        assert.strictEqual(unauthIssue.status, 403);
        console.log("✔ Test 1 PASS: Unauthorized Agency C blocked from issuing offer (403).");

        // Test 2: Source Agency A cannot issue university offer when processing is assigned to Agency B
        const sourceIssue = await makeRequest("/api/v1/offers", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: {
                application_id: applicationId,
                offer_type: "conditional",
                financials: { annual_tuition_fee: 45000 },
                offer_letter: { file_url: "https://docs.mbbs.net/offers/offer.pdf", expiry_date: "2026-12-31" }
            }
        });
        assert.strictEqual(sourceIssue.status, 403);
        console.log("✔ Test 2 PASS: Source Agency A blocked from issuing university offer (Reserved for Partner B) (403).");

        // Test 3: Processing Agency B successfully issues Conditional Offer with conditions and deposit
        const validOfferRes = await makeRequest("/api/v1/offers", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: {
                application_id: applicationId,
                offer_type: "conditional",
                conditions: [
                    { condition_id: "CND_1", condition_text: "Minimum 70% PCB aggregate in 12th standard" },
                    { condition_id: "CND_2", condition_text: "Apostilled English medical fitness certificate" }
                ],
                financials: {
                    tuition_fee_currency: "USD",
                    annual_tuition_fee: 42000,
                    deposit_required: true,
                    deposit_amount: 5000,
                    deposit_currency: "USD",
                    deposit_deadline: "2026-08-15",
                    scholarship_granted: true,
                    scholarship_amount: 3000
                },
                offer_letter: {
                    file_url: "https://docs.mbbs.net/offers/curtin_kavya_offer.pdf",
                    file_name: "curtin_kavya_conditional_offer.pdf",
                    expiry_date: "2026-08-30"
                },
                remarks: "Issued by Curtin University International Admissions Board."
            }
        });
        assert.strictEqual(validOfferRes.status, 201);
        const offerId = validOfferRes.body.data.offer.offer_id;
        cleanupOfferIds.push(offerId);
        assert.strictEqual(validOfferRes.body.data.offer.status, "issued");
        assert.strictEqual(validOfferRes.body.data.offer.conditions.length, 2);
        console.log(`✔ Test 3 PASS: Agency B issued conditional offer ${offerId} (201).`);

        // Test 4: Application status auto-synchronized to 'conditional_offer'
        const checkAppAfterOffer = await makeRequest(`/api/v1/applications/${applicationId}`, {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.strictEqual(checkAppAfterOffer.body.data.application.status, "conditional_offer");
        console.log("✔ Test 4 PASS: Application status automatically synchronized to 'conditional_offer'.");

        // -------------------------------------------------------------------------
        // SECTION 2: Offer Retrieval & Condition Tracking
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 2: Retrieval & Condition Fulfillment ---");

        // Test 5: List offers for Agency A
        const listOffersRes = await makeRequest(`/api/v1/offers?application_id=${applicationId}`, {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.strictEqual(listOffersRes.status, 200);
        assert.strictEqual(listOffersRes.body.data.total, 1);
        console.log("✔ Test 5 PASS: Agency A successfully lists offers for their student.");

        // Test 6: Agency C blocked from viewing offer details
        const getOfferC = await makeRequest(`/api/v1/offers/${offerId}`, {
            headers: { "Authorization": `Bearer ${agencyCToken}` }
        });
        assert.strictEqual(getOfferC.status, 403);
        console.log("✔ Test 6 PASS: Agency C blocked from viewing private offer (403).");

        // Test 7: Fulfill condition CND_1
        const updateCondRes = await makeRequest(`/api/v1/offers/${offerId}/conditions/CND_1`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { is_met: true, proof_url: "https://docs.mbbs.net/kavya_12th_verified.pdf" }
        });
        assert.strictEqual(updateCondRes.status, 200);
        const cnd1 = updateCondRes.body.data.offer.conditions.find(c => c.condition_id === "CND_1");
        assert.strictEqual(cnd1.is_met, true);
        console.log("✔ Test 7 PASS: Condition CND_1 marked fulfilled with proof URL.");

        // -------------------------------------------------------------------------
        // SECTION 3: Student Acceptance / Rejection Authority
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 3: Student Offer Acceptance & Lead Ownership ---");

        // Test 8: Processing Agency B cannot accept offer on behalf of student (Must be Lead Owner Agency A)
        const partnerAcceptAttempt = await makeRequest(`/api/v1/offers/${offerId}/accept`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { signed_offer_url: "https://docs.mbbs.net/signed_fake.pdf" }
        });
        assert.strictEqual(partnerAcceptAttempt.status, 403);
        console.log("✔ Test 8 PASS: Partner Agency B blocked from accepting on behalf of student (Lead ownership protected) (403).");

        // Test 9: Source Agency A accepts offer on behalf of student
        const acceptOfferRes = await makeRequest(`/api/v1/offers/${offerId}/accept`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { signed_offer_url: "https://docs.mbbs.net/kavya_curtin_signed_offer.pdf", remarks: "Student signed and uploaded." }
        });
        assert.strictEqual(acceptOfferRes.status, 200);
        assert.strictEqual(acceptOfferRes.body.data.offer.status, "accepted");
        assert.strictEqual(acceptOfferRes.body.data.offer.student_acceptance.status, "accepted");
        console.log("✔ Test 9 PASS: Source Agency A recorded student acceptance (Status -> accepted).");

        // Test 10: Application status auto-advanced to 'offer_accepted'
        const checkAppAfterAccept = await makeRequest(`/api/v1/applications/${applicationId}`, {
            headers: { "Authorization": `Bearer ${agencyAToken}` }
        });
        assert.strictEqual(checkAppAfterAccept.body.data.application.status, "offer_accepted");
        console.log("✔ Test 10 PASS: Application status synchronized to 'offer_accepted'.");

        // -------------------------------------------------------------------------
        // SECTION 4: Deposit & Admission Confirmation
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 4: Deposit Payment & Admission Confirmation ---");

        // Test 11: Record deposit payment
        const depositRes = await makeRequest(`/api/v1/offers/${offerId}/deposit`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { payment_reference: `DEP_SWIFT_${timestamp}`, deposit_amount: 5000 }
        });
        assert.strictEqual(depositRes.status, 200);
        assert.strictEqual(depositRes.body.data.offer.financials.deposit_paid, true);
        console.log("✔ Test 11 PASS: Deposit payment recorded ($5,000 via SWIFT).");

        // Test 12: Confirm final admission
        const confirmRes = await makeRequest(`/api/v1/offers/${offerId}/confirm-admission`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyBToken}` },
            body: { remarks: "Curtin admissions confirmed enrolment and issued Confirmation of Enrolment (CoE)." }
        });
        assert.strictEqual(confirmRes.status, 200);
        assert.strictEqual(confirmRes.body.data.offer.status, "confirmed");

        const checkAppAfterConfirm = await makeRequest(`/api/v1/applications/${applicationId}`, {
            headers: { "Authorization": `Bearer ${agencyBToken}` }
        });
        assert.strictEqual(checkAppAfterConfirm.body.data.application.status, "admission_confirmed");
        console.log("✔ Test 12 PASS: University admission confirmed; application status is 'admission_confirmed'.");

        // -------------------------------------------------------------------------
        // SECTION 5: Collaboration Completion Lifecycle (Separate from Commission)
        // -------------------------------------------------------------------------
        console.log("\n--- SECTION 5: Collaboration Completion Lifecycle ---");

        // Test 13: Unauthorized Agency C blocked from completing collaboration
        const unauthComplete = await makeRequest(`/api/v1/collaborations/${collabId}/complete`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${agencyCToken}` }
        });
        assert.strictEqual(unauthComplete.status, 403);
        console.log("✔ Test 13 PASS: Unauthorized Agency C blocked from completing collaboration (403).");

        // Test 14: Agency A completes collaboration agreement
        const completeRes = await makeRequest(`/api/v1/collaborations/${collabId}/complete`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${agencyAToken}` },
            body: { notes: "All university admission responsibilities completed. CoE issued to student." }
        });
        assert.strictEqual(completeRes.status, 200);
        assert.strictEqual(completeRes.body.data.collaboration.status, "completed");
        console.log("✔ Test 14 PASS: Collaboration agreement formally marked as 'completed'.");

        // Test 15: Verify timeline audit history records COLLABORATION_COMPLETED
        const finalCollabDoc = await AgencyCollaboration.findOne({ collaboration_id: collabId });
        const hasCompletedEvent = finalCollabDoc.timeline.some(t => t.action === "COLLABORATION_COMPLETED");
        assert.ok(hasCompletedEvent, "Timeline must contain COLLABORATION_COMPLETED event");
        console.log("✔ Test 15 PASS: Timeline audit history integrity confirmed for collaboration completion.");

        console.log("\n================================================================================");
        console.log("   ALL 15 OFFER & ADMISSION MANAGEMENT INTEGRATION TESTS PASSED PERFECTLY! 🎉   ");
        console.log("================================================================================");

    } finally {
        console.log("\n--- CLEANING UP TEST FIXTURES ---");
        if (cleanupAgencyIds.length > 0) {
            await Agency.deleteMany({ agency_id: { $in: cleanupAgencyIds } });
            await AgencyMember.deleteMany({ agency_id: { $in: cleanupAgencyIds } });
        }
        if (cleanupLeadIds.length > 0) await AgencyStudentLead.deleteMany({ lead_id: { $in: cleanupLeadIds } });
        if (cleanupPartnershipIds.length > 0) await AgencyUniversityPartnership.deleteMany({ partnership_id: { $in: cleanupPartnershipIds } });
        if (cleanupCollabIds.length > 0) await AgencyCollaboration.deleteMany({ collaboration_id: { $in: cleanupCollabIds } });
        if (cleanupAppIds.length > 0) await Application.deleteMany({ application_id: { $in: cleanupAppIds } });
        if (cleanupOfferIds.length > 0) await ApplicationOffer.deleteMany({ offer_id: { $in: cleanupOfferIds } });
        console.log("✔ Fixtures cleaned up.");

        if (server) server.close();
        await disconnectDatabases();
    }
};

runOfferTests().catch((err) => {
    console.error("❌ Fatal offer management test error:", err);
    process.exit(1);
});
