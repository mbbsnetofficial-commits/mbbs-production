"use strict";

const http = require("http");
const assert = require("assert");
const jwt = require("jsonwebtoken");
const app = require("../app");
const mongoose = require("mongoose");
const { connectDatabases } = require("../config/database");
const Auth = require("../models/Auth");
const AuthSession = require("../models/AuthSession");
const StudentProfile = require("../models/invite-models/StudentProfile");

const secretKey = process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";

function makeRequest(port, path, method, headers = {}, body = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: "127.0.0.1",
            port,
            path,
            method,
            headers: {
                "Content-Type": "application/json",
                ...headers
            }
        };

        const req = http.request(options, (res) => {
            let data = "";
            res.on("data", chunk => { data += chunk; });
            res.on("end", () => {
                let parsed = null;
                try {
                    parsed = JSON.parse(data);
                } catch (e) {
                    parsed = data;
                }
                resolve({
                    statusCode: res.statusCode,
                    headers: res.headers,
                    body: parsed
                });
            });
        });

        req.on("error", reject);
        if (body) {
            req.write(typeof body === "string" ? body : JSON.stringify(body));
        }
        req.end();
    });
}

async function runScreenshotCoverageTests() {
    console.log("===================================================================");
    console.log("=== Running Student Profile UI Screenshots Fields Coverage Test ===");
    console.log("===================================================================");

    await connectDatabases();

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;

    const studentId = `STU_SCREENSHOT_${Date.now()}`;
    const userObjectId = new mongoose.Types.ObjectId();
    const sessionObjectId = new mongoose.Types.ObjectId();

    await Auth.create({
        _id: userObjectId,
        student_id: studentId,
        fullName: "Sajay Medical Aspirant",
        email: "sajay@mbbs.org",
        phoneNumber: "+919876543210",
        token_version: 0,
        is_active: true
    });

    await AuthSession.create({
        _id: sessionObjectId,
        user_id: userObjectId,
        refresh_jti: "test-jti-scr",
        refresh_token_hash: "test-hash-scr",
        ip_address: "127.0.0.1",
        user_agent: "test-agent",
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

    const token = jwt.sign({
        id: userObjectId.toString(),
        student_id: studentId,
        session_id: sessionObjectId.toString(),
        token_type: "access",
        token_version: 0
    }, secretKey, { algorithm: "HS256", expiresIn: "1h" });

    const authHeader = { Authorization: `Bearer ${token}` };

    try {
        await StudentProfile.deleteMany({ studentId });

        // 1. Create Profile with exact UI payload from all 3 screenshots
        const payloadFromScreenshots = {
            // Screenshot 1: Personal Information
            personal: {
                fullName: "Sajay Kumar",
                dateOfBirth: "2005-08-15",
                gender: "Male",
                nationality: "Indian",
                email: "sajay.k@mbbs.org",
                phone: "+919876543210",
                location: {
                    city: "Chennai",
                    state: "Tamil Nadu",
                    country: "India"
                }
            },
            // Screenshot 1: Academic Records
            academic: {
                schoolName: "St. Xavier Higher Secondary School",
                boardOfEducation: "CBSE",
                twelfthPassingYear: 2023,
                subjects: {
                    physics: { marks: 92, maximumMarks: 100 },
                    chemistry: { marks: 95, maximumMarks: 100 },
                    biology: { marks: 98, maximumMarks: 100 },
                    english: { marks: 88, maximumMarks: 100 }
                }
            },
            // Screenshot 2: NEET & Entrance Examinations
            entrance: {
                examinationType: "NEET",
                examYear: 2024,
                rollNumber: "2401008899",
                score: 665,
                qualified: true
            },
            // Screenshot 2: MBBS Matching Preferences
            preferences: {
                preferredCountries: ["Georgia", "Russia", "Kazakhstan"],
                targetIntake: "September 2024",
                annualBudget: "5000 USD",
                instructionMedium: "English",
                hostelRequired: true
            },
            // Screenshot 3: Essential Documents
            documents: {
                passport: {
                    name: "International Passport",
                    description: "Valid front & back photo ID page",
                    status: "Not Uploaded",
                    url: ""
                },
                tenthCertificate: {
                    name: "Class 10th Certificate",
                    description: "Date of birth proof",
                    status: "Not Uploaded",
                    url: ""
                },
                twelfthMarksheet: {
                    name: "Class 12th PCB Marksheet",
                    description: "Physics, Chemistry, Biology scores",
                    status: "Not Uploaded",
                    url: ""
                },
                neetScorecard: {
                    name: "NEET Official Scorecard",
                    description: "NTA verified scorecard PDF",
                    status: "Not Uploaded",
                    url: ""
                }
            }
        };

        let res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeader, payloadFromScreenshots);
        assert.strictEqual(res.statusCode, 201);
        assert.strictEqual(res.body.success, true);

        const data = res.body.data;

        // Verify Personal Info Fields
        assert.strictEqual(data.personal.fullName, "Sajay Kumar");
        assert.strictEqual(data.personal.gender, "Male");
        assert.strictEqual(data.personal.nationality, "Indian");
        assert.strictEqual(data.personal.city, "Chennai");
        assert.strictEqual(data.personal.state, "Tamil Nadu");
        assert.strictEqual(data.personal.country, "India");
        console.log("✔ Test 1 PASS: Personal Information fields match UI requirements");

        // Verify Academic Records Fields & Auto PCB calculation
        assert.strictEqual(data.academic.schoolName, "St. Xavier Higher Secondary School");
        assert.strictEqual(data.academic.boardOfEducation, "CBSE");
        assert.strictEqual(data.academic.twelfthPassingYear, 2023);
        assert.strictEqual(data.academic.physicsMarks, 92);
        assert.strictEqual(data.academic.chemistryMarks, 95);
        assert.strictEqual(data.academic.biologyMarks, 98);
        assert.strictEqual(data.academic.englishMarks, 88);
        assert.strictEqual(data.academic.pcbAggregate, 95.0); // (92+95+98)/3
        console.log("✔ Test 2 PASS: Academic Records fields and PCB Aggregate calculation match UI requirements");

        // Verify NEET Entrance Fields
        assert.strictEqual(data.entrance.examinationType, "NEET");
        assert.strictEqual(data.entrance.examYear, 2024);
        assert.strictEqual(data.entrance.rollNumber, "2401008899");
        assert.strictEqual(data.entrance.score, 665);
        assert.strictEqual(data.entrance.maximumScore, 720);
        assert.strictEqual(data.entrance.qualified, true);
        console.log("✔ Test 3 PASS: NEET & Entrance Examinations fields match UI requirements");

        // Verify Preferences Fields
        assert.strictEqual(data.preferences.preferredCountriesDisplay, "Georgia, Russia, Kazakhstan");
        assert.strictEqual(data.preferences.targetIntake, "September 2024");
        assert.strictEqual(data.preferences.instructionMedium, "English");
        assert.strictEqual(data.preferences.hostelRequired, true);
        console.log("✔ Test 4 PASS: MBBS Matching Preferences fields match UI requirements");

        // Verify Documents Fields
        assert.strictEqual(data.documents.passport.name, "International Passport");
        assert.strictEqual(data.documents.passport.status, "Not Uploaded");
        assert.strictEqual(data.documents.tenthCertificate.name, "Class 10th Certificate");
        assert.strictEqual(data.documents.twelfthMarksheet.name, "Class 12th PCB Marksheet");
        assert.strictEqual(data.documents.neetScorecard.name, "NEET Official Scorecard");
        console.log("✔ Test 5 PASS: Essential Documents cards structure matches UI requirements");

        // Verify GET /documents endpoint
        res = await makeRequest(port, "/api/v1/student/profile/documents", "GET", authHeader);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.passport.name, "International Passport");
        assert.strictEqual(res.body.data.neetScorecard.description, "NTA verified scorecard PDF");
        console.log("✔ Test 6 PASS: GET /api/v1/student/profile/documents returns all document cards");

        // 7. Verify PUT Flat updates (simulating frontend saving edits)
        res = await makeRequest(port, "/api/v1/student/profile", "PUT", authHeader, {
            schoolName: "Delhi Public School",
            physicsMarks: 96,
            chemistryMarks: 94,
            biologyMarks: 95,
            score: 680,
            hostelRequired: false,
            annualBudget: "7000 USD"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.academic.schoolName, "Delhi Public School");
        assert.strictEqual(res.body.data.academic.pcbAggregate, 95.0);
        assert.strictEqual(res.body.data.entrance.score, 680);
        assert.strictEqual(res.body.data.preferences.hostelRequired, false);
        console.log("✔ Test 7 PASS: PUT profile accepts convenient flat updates from UI forms");

        // 8. Verify Visibility Toggle endpoint (Discoverable vs Paused)
        res = await makeRequest(port, "/api/v1/student/profile/visibility", "PATCH", authHeader, {
            discoverable: false
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.discoverable, false);
        assert.strictEqual(res.body.data.status, "Inactive");
        assert.strictEqual(res.body.data.displayText, "Inactive — Profile is currently not discoverable by universities.");

        res = await makeRequest(port, "/api/v1/student/profile/visibility", "PATCH", authHeader, {
            discoverable: true
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.discoverable, true);
        assert.strictEqual(res.body.data.status, "Active");
        assert.strictEqual(res.body.data.displayText, "Active — Profile is discoverable by universities.");
        console.log("✔ Test 8 PASS: University Discovery Visibility toggle endpoint works end-to-end (Discoverable / Paused)");

        console.log("===================================================================");
        console.log("🎉 ALL SCREENSHOTS FIELDS & DOCUMENTS COVERAGE TESTS PASSED!");
        console.log("===================================================================");

    } finally {
        await StudentProfile.deleteMany({ studentId });
        await Auth.deleteMany({ student_id: studentId });
        await AuthSession.deleteMany({ user_id: userObjectId });
        server.close();
    }
}

runScreenshotCoverageTests()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error("❌ Test failed:", err);
        process.exit(1);
    });
