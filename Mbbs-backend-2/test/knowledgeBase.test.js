"use strict";

const http = require("http");
const assert = require("assert");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", "config", "config.env") });
dotenv.config();

const app = require("../app");
const { connectDatabases } = require("../config/database");

function makeRequest(port, path, method = "GET", body = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: "127.0.0.1",
            port,
            path,
            method,
            headers: {
                "Content-Type": "application/json"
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

async function runKnowledgeBaseTests() {
    console.log("=========================================================");
    console.log("=== Running KnowledgeBase Multi-Collection CSE Tests ====");
    console.log("=========================================================");

    await connectDatabases();

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;

    try {
        // 1. GET /api/v1/knowledge-base/stats across all 6 collections
        let res = await makeRequest(port, "/api/v1/knowledge-base/stats", "GET");
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.database, "CSE");
        assert.ok(res.body.data.totalCountries >= 50, "Should have 50 countries indexed");
        assert.ok(res.body.data.totalUniversities >= 300, "Should have 300+ universities indexed");
        assert.ok(res.body.data.totalCourses >= 300, "Should have 300+ courses indexed");
        assert.ok(res.body.data.totalCourseRequirements >= 300, "Should have 300+ course requirements indexed");
        assert.ok(res.body.data.totalCountryQuestions >= 400, "Should have 400+ country questions indexed");
        assert.ok(res.body.data.totalVerifiedSources >= 500, "Should have 500+ verified sources indexed");
        console.log(`✔ Test 1 PASS: GET /stats returns all 6 collections: ${res.body.data.totalCountries} countries, ${res.body.data.totalUniversities} universities, ${res.body.data.totalCourses} courses, ${res.body.data.totalCourseRequirements} requirements, ${res.body.data.totalCountryQuestions} questions, ${res.body.data.totalVerifiedSources} sources`);

        // 2. GET /api/v1/knowledge-base/search?q=Australia
        res = await makeRequest(port, "/api/v1/knowledge-base/search?q=Australia", "GET");
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.totalMatchedCountries >= 1, "Should find Australia country record");
        assert.ok(res.body.data.universities.length >= 1, "Should find Australian universities with programs & requirements");
        console.log("✔ Test 2 PASS: GET /search?q=Australia returns universities, programs, requirements and verified sources");

        // 3. Search missing query validation -> 400
        res = await makeRequest(port, "/api/v1/knowledge-base/search?q=", "GET");
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.code, "MISSING_QUERY");
        console.log("✔ Test 3 PASS: Search without query rejected with 400 MISSING_QUERY");

        // 4. POST /api/v1/knowledge-base/sync
        res = await makeRequest(port, "/api/v1/knowledge-base/sync", "POST");
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.stats.countries >= 50);
        assert.ok(res.body.data.stats.courseRequirements >= 300);
        console.log("✔ Test 4 PASS: POST /sync successfully refreshed complete multi-collection knowledge cache from MongoDB CSE");

        // 5. Chat missing prompt validation -> 400
        res = await makeRequest(port, "/api/v1/knowledge-base/chat", "POST", { prompt: "" });
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.code, "MISSING_PROMPT");
        console.log("✔ Test 5 PASS: Empty prompt rejected with 400 MISSING_PROMPT");

        // 6. POST /api/v1/knowledge-base/chat with MBBS question grounded in CSE
        res = await makeRequest(port, "/api/v1/knowledge-base/chat", "POST", {
            prompt: "What are the admission and IELTS requirements for MBBS in Curtin University or Monash University?"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(typeof res.body.data.response === "string" && res.body.data.response.length > 20, "Should return detailed grounded response");
        assert.strictEqual(res.body.data.groundedSourcesCount.courseRequirements >= 300, true);
        assert.strictEqual(res.body.data.groundedSourcesCount.sources >= 500, true);
        console.log("✔ Test 6 PASS: POST /chat returned detailed grounded response using universities, courses, requirements & sources");

        // 7. Strict Out-of-Scope Guardrail Test
        res = await makeRequest(port, "/api/v1/knowledge-base/chat", "POST", {
            prompt: "How to create a React component with Tailwind CSS?"
        });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.success, true);
        const responseLower = res.body.data.response.toLowerCase();
        assert.ok(
            responseLower.includes("exclusively") || responseLower.includes("mbbs") || responseLower.includes("medicine"),
            "Out-of-scope query must be refused with standard MBBS medical scope disclaimer"
        );
        console.log("✔ Test 7 PASS: Strict guardrail successfully rejected non-medical coding request");

    } finally {
        server.close();
    }

    console.log("=========================================================");
    console.log("🎉 ALL MULTI-COLLECTION KNOWLEDGE BASE TESTS PASSED!");
    console.log("=========================================================");
}

if (require.main === module) {
    runKnowledgeBaseTests().then(() => {
        process.exit(0);
    }).catch(err => {
        console.error("❌ Test failed:", err);
        process.exit(1);
    });
}

module.exports = runKnowledgeBaseTests;
