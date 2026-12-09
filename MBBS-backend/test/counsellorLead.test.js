"use strict";

const assert = require("assert");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../config/config.env") });
dotenv.config();

const app = require("../app");
const { connectDatabases, disconnectDatabases } = require("../config/database");
const { Agency } = require("../model/b2b-models/Agency");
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

const runTests = async () => {
    console.log("=========================================================");
    console.log("  COURSEFINDER.AI — COUNSELLOR & STUDENT LEAD TEST SUITE ");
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
    let counsellor1Id;
    let counsellor1Token;
    let counsellor2Id;
    let lead1Id;
    let lead2Id;

    try {
        // 1. Setup Agency & Owner
        console.log("\n--- TEST SUITE 1: Agency Setup ---");
        const regRes = await makeRequest("/api/v1/agencies/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                legal_business_name: `EduRecruit Global ${timestamp} Ltd`,
                brand_name: `EduRecruit ${timestamp}`,
                registration_number: `REG-EDR-${timestamp}`,
                country: "India",
                city: "Delhi",
                primary_contact: {
                    name: "Vikram Malhotra",
                    email: `owner_${timestamp}@edurecruit.com`,
                    phone: "+919123456789"
                },
                password: "SecurePassword123!"
            }
        });
        assert.strictEqual(regRes.status, 201, `Failed to register agency: ${JSON.stringify(regRes.body)}`);
        ownerToken = regRes.body.data.token;
        createdAgencyId = regRes.body.data.agency.agency_id;
        console.log(`✔ Agency registered: ${createdAgencyId} with Owner token.`);

        // 2. Owner creates Counsellor 1
        console.log("\n--- TEST SUITE 2: Counsellor Creation & RBAC ---");
        const c1Res = await makeRequest("/api/v1/agency/counsellors", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                email: `counsellor1_${timestamp}@edurecruit.com`,
                password: "CounsellorPass123!",
                full_name: "Ananya Sharma",
                phone: "+919876501234",
                designation: "Senior Admissions Counsellor"
            }
        });
        assert.strictEqual(c1Res.status, 201);
        counsellor1Id = c1Res.body.data.counsellor._id;
        assert.strictEqual(c1Res.body.data.counsellor.role, "AGENCY_COUNSELOR");
        console.log(`✔ Created Counsellor 1 (${counsellor1Id}) successfully.`);

        // 3. Owner creates Counsellor 2
        const c2Res = await makeRequest("/api/v1/agency/counsellors", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                email: `counsellor2_${timestamp}@edurecruit.com`,
                password: "CounsellorPass123!",
                full_name: "Rohan Verma",
                phone: "+919876505678",
                designation: "Regional Counsellor"
            }
        });
        assert.strictEqual(c2Res.status, 201);
        counsellor2Id = c2Res.body.data.counsellor._id;
        console.log(`✔ Created Counsellor 2 (${counsellor2Id}) successfully.`);

        // 4. Duplicate counsellor creation fails
        const dupCounsellorRes = await makeRequest("/api/v1/agency/counsellors", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                email: `counsellor1_${timestamp}@edurecruit.com`,
                password: "CounsellorPass123!",
                full_name: "Duplicate Ananya"
            }
        });
        assert.strictEqual(dupCounsellorRes.status, 409);
        console.log("✔ Prevented duplicate counsellor email within same agency (409).");

        // 5. Counsellor 1 logs in
        console.log("\n--- TEST SUITE 3: Counsellor Authentication & Leads ---");
        const loginRes = await makeRequest("/api/v1/agencies/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: {
                email: `counsellor1_${timestamp}@edurecruit.com`,
                password: "CounsellorPass123!"
            }
        });
        assert.strictEqual(loginRes.status, 200, `Login failed: ${JSON.stringify(loginRes.body)}`);
        counsellor1Token = loginRes.body.data.token;
        console.log("✔ Counsellor 1 logged in successfully and acquired bearer JWT.");

        // 6. Counsellor 1 cannot create another counsellor (Role Check)
        const cCreateFail = await makeRequest("/api/v1/agency/counsellors", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${counsellor1Token}`
            },
            body: {
                email: `illegal_${timestamp}@edurecruit.com`,
                password: "Password123!",
                full_name: "Illegal User"
            }
        });
        assert.strictEqual(cCreateFail.status, 403);
        console.log("✔ Counsellor restricted from creating team members (403).");

        // 7. Counsellor 1 registers Student Lead 1 (Auto-assigned to Counsellor 1)
        console.log("\n--- TEST SUITE 4: Student Lead Capture & Portfolio ---");
        const lead1Res = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${counsellor1Token}`
            },
            body: {
                first_name: "Pooja",
                last_name: "Patel",
                email: `pooja_${timestamp}@gmail.com`,
                phone: "+919876543210",
                date_of_birth: "2005-04-12",
                gender: "female",
                nationality: "Indian",
                academic_profile: {
                    tenth_percentage: 88.5,
                    twelfth_pcb_percentage: 82.0,
                    neet_status: "QUALIFIED",
                    neet_score: 540,
                    neet_year: 2025
                },
                target_preferences: {
                    preferred_countries: ["Australia", "Georgia"],
                    preferred_intake: "September 2026",
                    max_budget_usd: 15000
                }
            }
        });
        assert.strictEqual(lead1Res.status, 201);
        lead1Id = lead1Res.body.data.lead.lead_id;
        assert.strictEqual(lead1Res.body.data.lead.assigned_counsellor_id, counsellor1Id);
        assert.strictEqual(lead1Res.body.data.lead.lead_status, "new_lead");
        console.log(`✔ Counsellor 1 registered Lead 1 (${lead1Id}) auto-assigned to self.`);

        // 8. Owner registers Student Lead 2 and assigns explicitly to Counsellor 2
        const lead2Res = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                first_name: "Arjun",
                last_name: "Nair",
                email: `arjun_${timestamp}@gmail.com`,
                phone: "+919876543211",
                assigned_counsellor_id: counsellor2Id,
                academic_profile: {
                    twelfth_pcb_percentage: 75.0,
                    neet_status: "QUALIFIED",
                    neet_score: 480
                }
            }
        });
        assert.strictEqual(lead2Res.status, 201);
        lead2Id = lead2Res.body.data.lead.lead_id;
        assert.strictEqual(lead2Res.body.data.lead.assigned_counsellor_id, counsellor2Id);
        console.log(`✔ Owner registered Lead 2 (${lead2Id}) assigned to Counsellor 2.`);

        // 9. Prevent duplicate student registration
        const dupLeadRes = await makeRequest("/api/v1/agency/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                first_name: "Arjun Duplicate",
                last_name: "Nair",
                email: `arjun_${timestamp}@gmail.com`,
                phone: "+919876543211"
            }
        });
        assert.strictEqual(dupLeadRes.status, 409);
        console.log("✔ Prevented duplicate student email registration in same agency (409).");

        // 10. Role-based Student Portfolio Isolation
        console.log("\n--- TEST SUITE 5: Portfolio Isolation & Reassignment ---");
        const c1LeadsList = await makeRequest("/api/v1/agency/students", {
            headers: { "Authorization": `Bearer ${counsellor1Token}` }
        });
        assert.strictEqual(c1LeadsList.status, 200);
        assert.strictEqual(c1LeadsList.body.data.total, 1, "Counsellor 1 should only see their assigned lead");
        assert.strictEqual(c1LeadsList.body.data.leads[0].lead_id, lead1Id);
        console.log("✔ Counsellor 1 can only see their own assigned leads (Strict Isolation).");

        const ownerLeadsList = await makeRequest("/api/v1/agency/students", {
            headers: { "Authorization": `Bearer ${ownerToken}` }
        });
        assert.strictEqual(ownerLeadsList.status, 200);
        assert.strictEqual(ownerLeadsList.body.data.total, 2, "Owner sees all agency leads");
        console.log("✔ Agency Owner sees all student leads across the agency (2 leads).");

        // 11. Counsellor 1 attempts to access Lead 2 (Assigned to Counsellor 2)
        const forbiddenLeadRes = await makeRequest(`/api/v1/agency/students/${lead2Id}`, {
            headers: { "Authorization": `Bearer ${counsellor1Token}` }
        });
        assert.strictEqual(forbiddenLeadRes.status, 403);
        console.log("✔ Blocked unauthorized cross-counsellor access to Lead 2 (403).");

        // 12. Update Lead Details & Add Note
        console.log("\n--- TEST SUITE 6: Updates & Counseling Notes ---");
        const updateLeadRes = await makeRequest(`/api/v1/agency/students/${lead1Id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${counsellor1Token}`
            },
            body: {
                lead_status: "counseling",
                academic_profile: {
                    neet_score: 560
                }
            }
        });
        assert.strictEqual(updateLeadRes.status, 200);
        assert.strictEqual(updateLeadRes.body.data.lead.lead_status, "counseling");
        assert.strictEqual(updateLeadRes.body.data.lead.academic_profile.neet_score, 560);
        console.log("✔ Counsellor 1 updated student lead status to 'counseling' and updated NEET score.");

        // 13. Add Counseling Session Note
        const noteRes = await makeRequest(`/api/v1/agency/students/${lead1Id}/notes`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${counsellor1Token}`
            },
            body: {
                note: "Student prefers Curtin University or Tbilisi State Medical University. Parents budget verified."
            }
        });
        assert.strictEqual(noteRes.status, 201);
        assert.strictEqual(noteRes.body.data.notes.length, 1);
        assert.strictEqual(noteRes.body.data.notes[0].author_name, "Ananya Sharma");
        console.log("✔ Added counseling session note with author attribution.");

        // 14. Owner reassigns Lead 1 from Counsellor 1 to Counsellor 2
        console.log("\n--- TEST SUITE 7: Reassignment & Performance ---");
        const reassignRes = await makeRequest("/api/v1/agency/counsellors/reassign", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: {
                fromCounsellorId: counsellor1Id,
                toCounsellorId: counsellor2Id
            }
        });
        assert.strictEqual(reassignRes.status, 200);
        assert.strictEqual(reassignRes.body.data.reassigned_count, 1);
        console.log("✔ Reassigned Lead 1 from Counsellor 1 to Counsellor 2.");

        // 15. Check Counsellor 2 Performance Metrics
        const perfRes = await makeRequest(`/api/v1/agency/counsellors/${counsellor2Id}/performance`, {
            headers: { "Authorization": `Bearer ${ownerToken}` }
        });
        assert.strictEqual(perfRes.status, 200);
        assert.strictEqual(perfRes.body.data.performance.total_students, 2);
        console.log("✔ Counsellor 2 now holds 2 active students in their caseload.");

        // 16. Deactivate Counsellor 1
        const deactivateRes = await makeRequest(`/api/v1/agency/counsellors/${counsellor1Id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${ownerToken}`
            },
            body: { is_active: false }
        });
        assert.strictEqual(deactivateRes.status, 200);
        assert.strictEqual(deactivateRes.body.data.counsellor.is_active, false);
        console.log("✔ Deactivated Counsellor 1 successfully.");

        console.log("\n=========================================================");
        console.log("   ALL COUNSELLOR & STUDENT LEAD TESTS PASSED CLEANLY!   ");
        console.log("=========================================================\n");

    } finally {
        if (createdAgencyId) {
            await Agency.deleteMany({ agency_id: createdAgencyId });
            await AgencyMember.deleteMany({ agency_id: createdAgencyId });
            await AgencyStudentLead.deleteMany({ agency_id: createdAgencyId });
            console.log("✔ Cleaned up test agency, members, and student lead records.");
        }
        if (server) server.close();
        await disconnectDatabases();
    }
};

runTests().catch((err) => {
    console.error("❌ Test failed:", err);
    process.exit(1);
});
