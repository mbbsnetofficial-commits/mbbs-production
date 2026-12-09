"use strict";

const assert = require("assert");
const swagger = require("../swagger.b2b");

console.log("================================================================================");
console.log("   MBBS.NET — SWAGGER ROUTE DOCUMENTATION ALIGNMENT TEST SUITE                 ");
console.log("================================================================================");

const paths = Object.keys(swagger.paths);
console.log(`✔ Loaded ${paths.length} documented OpenAPI paths in swagger.b2b.js`);

// 1. Verify Offer Condition update route alignment
const conditionPath = "/api/v1/offers/{offerId}/conditions/{conditionId}";
assert.ok(paths.includes(conditionPath), `Swagger must document ${conditionPath}`);
const conditionEndpoint = swagger.paths[conditionPath];
assert.ok(conditionEndpoint.patch, "Must have patch method");
assert.strictEqual(conditionEndpoint.patch.tags.includes("B2B Application Offers & Admissions"), true);
const paramNames = conditionEndpoint.patch.parameters.map(p => p.name);
assert.ok(paramNames.includes("offerId"), "Must include offerId path parameter");
assert.ok(paramNames.includes("conditionId"), "Must include conditionId path parameter");
console.log("✔ Test 1 PASS: Condition update endpoint is documented exactly as implemented (PATCH /api/v1/offers/{offerId}/conditions/{conditionId})");

// 2. Verify Partner Discovery route alignment
const discoveryPath = "/api/v1/partnerships/discover";
assert.ok(paths.includes(discoveryPath), `Swagger must document ${discoveryPath}`);
assert.ok(swagger.paths[discoveryPath].get, "Must have get method");
console.log("✔ Test 2 PASS: Partner Discovery endpoint documented at GET /api/v1/partnerships/discover");

// 3. Verify Collaboration Completion route alignment
const completePath = "/api/v1/collaborations/{collaborationId}/complete";
assert.ok(paths.includes(completePath), `Swagger must document ${completePath}`);
assert.ok(swagger.paths[completePath].post, "Must have post method");
console.log("✔ Test 3 PASS: Collaboration Completion endpoint documented at POST /api/v1/collaborations/{collaborationId}/complete");

// 4. Verify Student Consent Revocation route alignment
const revokePath = "/api/v1/agency/students/{leadId}/consent/revoke";
assert.ok(paths.includes(revokePath), `Swagger must document ${revokePath}`);
assert.ok(swagger.paths[revokePath].post, "Must have post method");
console.log("✔ Test 4 PASS: Student Consent Revocation documented at POST /api/v1/agency/students/{leadId}/consent/revoke");

// 5. Verify Partnership Expiry batch route alignment
const expirePath = "/api/v1/admin/b2b/partnerships/expire";
assert.ok(paths.includes(expirePath), `Swagger must document ${expirePath}`);
assert.ok(swagger.paths[expirePath].post, "Must have post method");
console.log("✔ Test 5 PASS: Partnership Expiry evaluation documented at POST /api/v1/admin/b2b/partnerships/expire");

// 6. Verify Agency Login route alignment
const loginPath = "/api/v1/agencies/login";
assert.ok(paths.includes(loginPath), `Swagger must document ${loginPath}`);
assert.ok(swagger.paths[loginPath].post, "Must have post method");
console.log("✔ Test 6 PASS: Agency Login alias documented at POST /api/v1/agencies/login");

console.log("\n================================================================================");
console.log("   ALL SWAGGER ALIGNMENT TESTS PASSED PERFECTLY! 🎉                            ");
console.log("================================================================================");
