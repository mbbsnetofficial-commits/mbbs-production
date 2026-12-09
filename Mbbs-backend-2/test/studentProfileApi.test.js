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

async function runProfileApiTests() {
    console.log("=========================================================");
    console.log("=== Running Comprehensive Student Profile API Tests =====");
    console.log("=========================================================");

    await connectDatabases();

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;

    const studentAId = `STU_API_${Date.now()}_A`;
    const studentBId = `STU_API_${Date.now()}_B`;
    const userAObjectId = new mongoose.Types.ObjectId();
    const userBObjectId = new mongoose.Types.ObjectId();
    const sessionAObjectId = new mongoose.Types.ObjectId();
    const sessionBObjectId = new mongoose.Types.ObjectId();

    await Auth.create([
        {
            _id: userAObjectId,
            student_id: studentAId,
            fullName: "Rohan Verma",
            firstName: "Rohan",
            lastName: "Verma",
            email: "rohan@test.com",
            token_version: 0,
            is_active: true
        },
        {
            _id: userBObjectId,
            student_id: studentBId,
            fullName: "Student B",
            firstName: "StudentB",
            lastName: "User",
            email: "studentb@test.com",
            token_version: 0,
            is_active: true
        }
    ]);

    await AuthSession.create([
        {
            _id: sessionAObjectId,
            user_id: userAObjectId,
            refresh_jti: "test-jti-a",
            refresh_token_hash: "test-hash-a",
            is_revoked: false,
            expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
        },
        {
            _id: sessionBObjectId,
            user_id: userBObjectId,
            refresh_jti: "test-jti-b",
            refresh_token_hash: "test-hash-b",
            is_revoked: false,
            expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
    ]);

    const tokenA = jwt.sign({
        id: userAObjectId.toString(),
        student_id: studentAId,
        session_id: sessionAObjectId.toString(),
        token_type: "access",
        token_version: 0
    }, secretKey, { algorithm: "HS256", expiresIn: "1h" });

    const tokenB = jwt.sign({
        id: userBObjectId.toString(),
        student_id: studentBId,
        session_id: sessionBObjectId.toString(),
        token_type: "access",
        token_version: 0
    }, secretKey, { algorithm: "HS256", expiresIn: "1h" });
    const authHeaderA = { Authorization: `Bearer ${tokenA}` };
    const authHeaderB = { Authorization: `Bearer ${tokenB}` };

    try {
        // Cleanup test students if any
        await StudentProfile.deleteMany({ studentId: { $in: [studentAId, studentBId] } });

        // 1. GET empty profile
        let res = await makeRequest(port, "/api/v1/student/profile", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.profileCompletion, 0);
        assert.deepStrictEqual(res.body.data.entrance.exams, []);
        assert.strictEqual(res.body.data.visibility.discoverable, true);
        console.log("✔ Test 1 PASS: GET empty profile returns canonical structure with 0% completion");

        // 2. Personal validation (invalid date)
        res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeaderA, {
            personal: { dateOfBirth: "not-a-date" }
        });
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.code, "VALIDATION_ERROR");
        console.log("✔ Test 2 PASS: Invalid dateOfBirth rejected with 400");

        // 3. Academic validation (marks > maxMarks)
        res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeaderA, {
            academic: { secondary: { marks: 550, maximumMarks: 500 } }
        });
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.code, "VALIDATION_ERROR");
        console.log("✔ Test 3 PASS: Secondary marks exceeding maximumMarks rejected with 400");

        // 4. Budget validation (minimum > maximum)
        res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeaderA, {
            preferences: { budget: { minimum: 10000, maximum: 5000 } }
        });
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.code, "VALIDATION_ERROR");
        console.log("✔ Test 4 PASS: Minimum budget exceeding maximum budget rejected with 400");

        // 5. Entrance exam score validation (score > maximumScore)
        res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeaderA, {
            entrance: { exams: [{ exam: "NEET", score: 800, maximumScore: 720 }] }
        });
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.code, "VALIDATION_ERROR");
        console.log("✔ Test 5 PASS: Exam score exceeding maximumScore rejected with 400");

        // 6. POST create complete canonical profile
        const createPayload = {
            personal: {
                firstName: "Rohan",
                lastName: "Verma",
                dateOfBirth: "2004-09-15",
                gender: "Male",
                nationality: "Indian",
                location: { country: "India", state: "Delhi", city: "New Delhi", address: "Connaught Place", pincode: "110001" }
            },
            academic: {
                school: { name: "Modern School", country: "India", state: "Delhi", city: "New Delhi" },
                secondary: { board: "CBSE", passingYear: 2020, marks: 460, maximumMarks: 500 },
                higherSecondary: { board: "CBSE", passingYear: 2022, marks: 470, maximumMarks: 500 },
                subjects: {
                    physics: { marks: 92, maximumMarks: 100 },
                    chemistry: { marks: 95, maximumMarks: 100 },
                    biology: { marks: 96, maximumMarks: 100 },
                    english: { marks: 90, maximumMarks: 100 }
                }
            },
            entrance: {
                exams: [
                    { exam: "NEET", year: 2023, score: 640, maximumScore: 720, percentile: 98.7, rank: 6200, rollNumber: "DL010203", qualified: true },
                    { exam: "NEET", year: 2024, score: 670, maximumScore: 720, percentile: 99.4, rank: 2500, rollNumber: "DL010204", qualified: true }
                ]
            },
            preferences: {
                study: { course: "MBBS", specialization: "Cardiology", durationYears: 6, language: "English" },
                destinations: { countries: ["Georgia", "Russia"], universities: ["Tbilisi State Medical University"] },
                intake: { preferredIntakes: ["September 2024"] },
                budget: { minimum: 4000, maximum: 6500, currency: "USD" },
                requirements: { hostelRequired: true, scholarshipRequired: false }
            },
            goals: { intendedCareer: "Cardiologist", futurePracticeCountry: "India", postgraduateInterest: "MD", futureSpecialization: "Cardiology" },
            visibility: { discoverable: true },
            profileCompletion: 0 // Client attempt to manipulate completion
        };

        res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeaderA, createPayload);
        assert.strictEqual(res.statusCode, 201);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.profileCompletion, 100, "Backend derived completion is 100%, ignoring client 0");
        assert.strictEqual(res.body.data.academic.secondary.percentage, 92.0);
        assert.strictEqual(res.body.data.academic.pcbPercentage, 94.33);
        assert.strictEqual(res.body.data.entrance.exams.length, 2, "Both exam attempts preserved");
        console.log("✔ Test 6 PASS: POST creates complete canonical profile with derived PCB and 100% completion");

        // 7. Duplicate POST returns 409
        res = await makeRequest(port, "/api/v1/student/profile", "POST", authHeaderA, createPayload);
        assert.strictEqual(res.statusCode, 409);
        assert.strictEqual(res.body.code, "PROFILE_ALREADY_EXISTS");
        console.log("✔ Test 7 PASS: Duplicate POST returns 409 Conflict");

        // 8. GET populated profile
        res = await makeRequest(port, "/api/v1/student/profile", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.personal.firstName, "Rohan");
        assert.strictEqual(res.body.data.academic.pcbPercentage, 94.33);
        assert.strictEqual(res.body.data.goals.intendedCareer, "Cardiologist");
        console.log("✔ Test 8 PASS: GET populated profile returns full canonical structure");

        // 9. PUT partial update with legacy + canonical mixed payload (Canonical precedence)
        const updatePayload = {
            academic: {
                tenthMarks: 400, // Legacy
                secondary: { marks: 475, maximumMarks: 500 } // Canonical wins
            },
            visibility: { discoverable: false }
        };

        res = await makeRequest(port, "/api/v1/student/profile", "PUT", authHeaderA, updatePayload);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.academic.secondary.marks, 475);
        assert.strictEqual(res.body.data.academic.secondary.percentage, 95.0);
        assert.strictEqual(res.body.data.visibility.discoverable, false);
        // Ensure other sections remain intact (Partial update preserved)
        assert.strictEqual(res.body.data.personal.firstName, "Rohan");
        assert.strictEqual(res.body.data.preferences.study.course, "MBBS");
        console.log("✔ Test 9 PASS: PUT partial update successfully applied with canonical precedence");

        // 10. GET /completion endpoint
        res = await makeRequest(port, "/api/v1/student/profile/completion", "GET", authHeaderA);
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.data.percentage, 100);
        assert.strictEqual(res.body.data.completedSections.length, 4);
        console.log("✔ Test 10 PASS: GET /completion returns 100% completion breakdown");

        // 11. Security & Ownership isolation (Student B cannot access or update Student A)
        res = await makeRequest(port, "/api/v1/student/profile", "GET", authHeaderB);
        assert.strictEqual(res.statusCode, 200);
        assert.deepStrictEqual(res.body.data.personal, {}, "Student B sees their own empty profile, not Student A's");

        res = await makeRequest(port, "/api/v1/student/profile", "PUT", authHeaderB, {
            studentId: studentAId, // Attempt to tamper ownership in body
            personal: { firstName: "HackedName" }
        });
        assert.strictEqual(res.statusCode, 200);

        // Verify Student A was NOT modified
        const studentAProfile = await StudentProfile.findOne({ studentId: studentAId });
        assert.strictEqual(studentAProfile.personal.firstName, "Rohan");
        console.log("✔ Test 11 PASS: Ownership strictly isolated via JWT; payload studentId tampering safely ignored");

    } finally {
        await StudentProfile.deleteMany({ studentId: { $in: [studentAId, studentBId] } });
        await Auth.deleteMany({ _id: { $in: [userAObjectId, userBObjectId] } });
        await AuthSession.deleteMany({ _id: { $in: [sessionAObjectId, sessionBObjectId] } });
        server.close();
    }

    console.log("=========================================================");
    console.log("🎉 ALL STUDENT PROFILE API INTEGRATION TESTS PASSED!");
    console.log("=========================================================");
}

if (require.main === module) {
    runProfileApiTests().then(() => {
        process.exit(0);
    }).catch(err => {
        console.error("❌ Test failed:", err);
        process.exit(1);
    });
}

module.exports = runProfileApiTests;
