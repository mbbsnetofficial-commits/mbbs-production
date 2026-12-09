"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();

const app = require("../app");
const { connectDatabases, disconnectDatabases, cseConnection } = require("../config/database");
const { Agency } = require("../model/b2b-models/Agency");
const { AgencyMember } = require("../model/b2b-models/AgencyMember");
const { AgencyStudentLead } = require("../model/b2b-models/AgencyStudentLead");
const { Application } = require("../model/b2b-models/Application");
const { ApplicationComment } = require("../model/b2b-models/ApplicationComment");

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
    console.log("   COURSEFINDER.AI — APPLICATION MANAGEMENT TEST SUITE   ");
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
    let agencyToken, agencyId;
    let studentLeadId;
    let targetUnivId = "09bdf4dd9e6d2872e83618a9";
    let applicationId;

    try {
        const univ = await cseConnection.collection("universities").findOne();
        if (univ) targetUnivId = String(univ._id);

        // 1. Setup Agency & Student Lead
        console.log("\n--- TEST SUITE 1: Agency & Student Setup ---");
        const regRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `App Management Test Agency ${timestamp} Ltd`,
                brand_name: `AppAgency ${timestamp}`,
                registration_number: `REG-APP-${timestamp}`,
                country: "India",
                city: "Pune",
                primary_contact: {
                    name: "Karan Johar",
                    email: `karan_${timestamp}@appagency.com`,
                    phone: "+919855555555"
                },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regRes.status, 201);
        agencyToken = regRes.body.data.token;
        agencyId = regRes.body.data.agency.agency_id;

        // Register Student Lead
        const leadRes = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyToken}`
            },
            body: {
                first_name: "Rahul",
                last_name: "Mehra",
                email: `rahul_${timestamp}@gmail.com`,
                phone: "+919866666666",
                academic_profile: {
                    twelfth_pcb_percentage: 82.0,
                    neet_status: "QUALIFIED",
                    neet_score: 530
                }
            }
        });
        assert.strictEqual(leadRes.status, 201);
        studentLeadId = leadRes.body.data.lead.lead_id;
        console.log(`✔ Registered Agency ${agencyId} and Student Lead ${studentLeadId}.`);

        // 2. Create Application
        console.log("\n--- TEST SUITE 2: Application Creation & Checklist ---");
        const createAppRes = await makeRequest("/api/v1/applications", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyToken}`
            },
            body: {
                student_lead_id: studentLeadId,
                university_id: targetUnivId,
                intake: "September 2026",
                course_name: "Bachelor of Medicine, Bachelor of Surgery (MBBS)",
                degree_type: "MBBS",
                annual_tuition_fee_usd: 45000
            }
        });
        assert.strictEqual(createAppRes.status, 201);
        applicationId = createAppRes.body.data.application.application_id;
        assert.strictEqual(createAppRes.body.data.application.status, "documents_pending");
        assert.ok(createAppRes.body.data.application.document_checklist.length >= 5);
        console.log(`✔ Created application ${applicationId} with initialized document checklist.`);

        // 3. Upload Checklist Documents
        console.log("\n--- TEST SUITE 3: Document Uploads & State Transition ---");
        const mandatoryDocs = [
            { type: "PASSPORT", url: "https://docs.mbbs.net/passport_rahul.pdf" },
            { type: "10TH_MARKSHEET", url: "https://docs.mbbs.net/10th_rahul.pdf" },
            { type: "12TH_PCB_MARKSHEET", url: "https://docs.mbbs.net/12th_pcb_rahul.pdf" },
            { type: "NEET_SCORECARD", url: "https://docs.mbbs.net/neet_rahul.pdf" },
            { type: "PASSPORT_SIZE_PHOTO", url: "https://docs.mbbs.net/photo_rahul.jpg" }
        ];

        for (const doc of mandatoryDocs) {
            const upRes = await makeRequest(`/api/v1/applications/${applicationId}/documents`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${agencyToken}`
                },
                body: {
                    document_type: doc.type,
                    file_url: doc.url,
                    file_name: path.basename(doc.url)
                }
            });
            assert.strictEqual(upRes.status, 200);
        }
        console.log("✔ Uploaded all mandatory checklist documents.");

        // Check that application auto-advanced to under_internal_review
        const getAppAfterUpload = await makeRequest(`/api/v1/applications/${applicationId}`, {
            headers: { "Authorization": `Bearer ${agencyToken}` }
        });
        assert.strictEqual(getAppAfterUpload.status, 200);
        assert.strictEqual(getAppAfterUpload.body.data.application.status, "under_internal_review");
        console.log("✔ Auto-transitioned application status to 'under_internal_review'.");

        // 4. Verify Checklist Documents
        console.log("\n--- TEST SUITE 4: Verification & Readiness ---");
        for (const doc of mandatoryDocs) {
            const vRes = await makeRequest(`/api/v1/applications/${applicationId}/documents/verify`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${agencyToken}`
                },
                body: {
                    document_type: doc.type,
                    verification_status: "verified"
                }
            });
            assert.strictEqual(vRes.status, 200);
        }
        console.log("✔ Verified all required academic documents.");

        // Check readiness
        const getAppAfterVerify = await makeRequest(`/api/v1/applications/${applicationId}`, {
            headers: { "Authorization": `Bearer ${agencyToken}` }
        });
        assert.strictEqual(getAppAfterVerify.status, 200);
        assert.strictEqual(getAppAfterVerify.body.data.application.status, "ready_to_submit");
        console.log("✔ Auto-transitioned application status to 'ready_to_submit'.");

        // 5. Submit Application to University
        console.log("\n--- TEST SUITE 5: Submission & Status Updates ---");
        const submitRes = await makeRequest(`/api/v1/applications/${applicationId}/submit`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyToken}`
            },
            body: {
                submission_reference: `UNIV_APP_CURTIN_${timestamp}`
            }
        });
        assert.strictEqual(submitRes.status, 200);
        assert.strictEqual(submitRes.body.data.application.status, "submitted");
        assert.strictEqual(submitRes.body.data.application.submission_details.submission_reference, `UNIV_APP_CURTIN_${timestamp}`);
        console.log(`✔ Formally submitted application to university admissions office.`);

        // 6. Transition Status to Offer Received
        const statusUpdateRes = await makeRequest(`/api/v1/applications/${applicationId}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyToken}`
            },
            body: {
                new_status: "offer_received",
                remarks: "Official admission offer issued by international admissions board."
            }
        });
        assert.strictEqual(statusUpdateRes.status, 200);
        assert.strictEqual(statusUpdateRes.body.data.application.status, "offer_received");
        console.log("✔ Transitioned application status to 'offer_received'.");

        // 7. Add Comments & Verify Scoped Visibility
        console.log("\n--- TEST SUITE 6: Threaded Application Communication ---");
        const comment1 = await makeRequest(`/api/v1/applications/${applicationId}/comments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${agencyToken}`
            },
            body: {
                content: "Student submitted valid apostilled mark sheets.",
                visibility: "collaboration"
            }
        });
        assert.strictEqual(comment1.status, 201);

        const listCommentsRes = await makeRequest(`/api/v1/applications/${applicationId}/comments`, {
            headers: { "Authorization": `Bearer ${agencyToken}` }
        });
        assert.strictEqual(listCommentsRes.status, 200);
        assert.strictEqual(listCommentsRes.body.data.total, 1);
        console.log("✔ Added and retrieved scoped application comments.");

        console.log("\n=========================================================");
        console.log("   ALL APPLICATION MANAGEMENT TESTS PASSED CLEANLY!      ");
        console.log("=========================================================\n");

    } finally {
        if (agencyId) await Agency.deleteMany({ agency_id: agencyId });
        if (agencyId) await AgencyMember.deleteMany({ agency_id: agencyId });
        if (studentLeadId) await AgencyStudentLead.deleteMany({ lead_id: studentLeadId });
        if (applicationId) await Application.deleteMany({ application_id: applicationId });
        if (applicationId) await ApplicationComment.deleteMany({ application_id: applicationId });
        console.log("✔ Cleaned up test application and lead records.");
        if (server) server.close();
        await disconnectDatabases();
    }
};

runTests().catch((err) => {
    console.error("❌ Test failed:", err);
    process.exit(1);
});

