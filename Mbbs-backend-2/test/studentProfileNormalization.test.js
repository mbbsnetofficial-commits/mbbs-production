"use strict";

const assert = require("assert");
const {
    normalizeStudentProfile,
    normalizePersonal,
    normalizeAcademic,
    normalizeEntrance,
    normalizePreferences,
    normalizeGoals,
    normalizeVisibility,
    _deriveName,
    _calculatePercentage,
    _calculatePcbPercentage
} = require("../utilities/studentProfileNormalization.utility");

console.log("=========================================================");
console.log("=== Running Student Profile Normalization Tests =========");
console.log("=========================================================");

// 1. Empty profile normalization
{
    const res = normalizeStudentProfile({});
    assert.deepStrictEqual(res.personal.location, { country: "", state: "", city: "", address: "", pincode: "" });
    assert.strictEqual(res.academic.secondary.marks, null);
    assert.deepStrictEqual(res.entrance.exams, []);
    assert.deepStrictEqual(res.preferences.destinations.countries, []);
    assert.strictEqual(res.visibility.discoverable, true);
    console.log("✔ Test 1 PASS: Empty profile normalized to safe defaults without throwing");
}

// 2. Canonical-only profile
{
    const canonicalInput = {
        personal: {
            firstName: "Aarav",
            lastName: "Sharma",
            dateOfBirth: new Date("2004-05-10"),
            gender: "Male",
            nationality: "Indian",
            location: { country: "India", state: "Maharashtra", city: "Mumbai", address: "Marine Drive", pincode: "400020" }
        },
        academic: {
            school: { name: "Bombay Scottish School", country: "India", state: "Maharashtra", city: "Mumbai" },
            secondary: { board: "ICSE", passingYear: 2020, marks: 480, maximumMarks: 500, percentage: 96.0 },
            higherSecondary: { board: "ISC", passingYear: 2022, marks: 470, maximumMarks: 500, percentage: 94.0 },
            subjects: {
                physics: { marks: 95, maximumMarks: 100 },
                chemistry: { marks: 92, maximumMarks: 100 },
                biology: { marks: 98, maximumMarks: 100 },
                english: { marks: 90, maximumMarks: 100 }
            }
        },
        entrance: {
            exams: [
                { exam: "NEET", year: 2023, score: 650, maximumScore: 720, percentile: 99.1, rank: 4500, rollNumber: "MH012345", qualified: true }
            ]
        },
        preferences: {
            study: { course: "MBBS", specialization: "Surgery", durationYears: 6, language: "English" },
            destinations: { countries: ["Georgia", "Russia"], universities: ["Tbilisi State Medical University"] },
            intake: { preferredIntakes: ["September 2024"] },
            budget: { minimum: 5000, maximum: 7000, currency: "USD" },
            requirements: { hostelRequired: true, scholarshipRequired: false }
        },
        goals: { intendedCareer: "Surgeon", futurePracticeCountry: "India", postgraduateInterest: "MS", futureSpecialization: "Orthopedics" },
        visibility: { discoverable: true }
    };

    const res = normalizeStudentProfile(canonicalInput);
    assert.strictEqual(res.personal.firstName, "Aarav");
    assert.strictEqual(res.academic.secondary.marks, 480);
    assert.strictEqual(res.academic.pcbPercentage, 95.0);
    assert.strictEqual(res.entrance.exams.length, 1);
    assert.strictEqual(res.preferences.budget.maximum, 7000);
    console.log("✔ Test 2 PASS: Canonical-only profile preserved with exact values and derived PCB");
}

// 3. Legacy-only profile
{
    const legacyInput = {
        personal: {
            fullName: "Priya Patel",
            city: "Ahmedabad",
            state: "Gujarat",
            country: "India",
            address: "SG Highway",
            pincode: "380054"
        },
        academic: {
            schoolName: "Delhi Public School",
            tenthMarks: 450,
            tenthBoard: "CBSE",
            tenthPassingYear: 2021,
            twelfthMarks: 460,
            twelfthBoard: "CBSE",
            twelfthPassingYear: 2023,
            physicsMarks: 88,
            chemistryMarks: 92,
            biologyMarks: 94,
            englishMarks: 85
        },
        entrance: {
            neetScore: 590,
            neetRollNumber: "GJ098765",
            neetYear: 2023,
            neetQualified: true,
            ucatScore: 2800
        },
        preferences: {
            course: "MBBS",
            specialization: "General Medicine",
            preferredCountries: ["Uzbekistan", "Kazakhstan"],
            preferredUniversities: ["Tashkent Medical Academy"],
            preferredBudgetUsd: 6000,
            preferredIntake: "Fall 2024",
            preferredLanguage: "English"
        }
    };

    const res = normalizeStudentProfile(legacyInput);
    assert.strictEqual(res.personal.firstName, "Priya");
    assert.strictEqual(res.personal.lastName, "Patel");
    assert.strictEqual(res.personal.location.city, "Ahmedabad");
    assert.strictEqual(res.academic.school.name, "Delhi Public School");
    assert.strictEqual(res.academic.secondary.marks, 450);
    assert.strictEqual(res.academic.higherSecondary.marks, 460);
    assert.strictEqual(res.academic.subjects.physics.marks, 88);
    assert.strictEqual(res.academic.pcbPercentage, 91.33);
    assert.strictEqual(res.entrance.exams.length, 2);
    assert.strictEqual(res.entrance.exams[0].exam, "NEET");
    assert.strictEqual(res.entrance.exams[0].score, 590);
    assert.strictEqual(res.entrance.exams[1].exam, "UCAT");
    assert.strictEqual(res.entrance.exams[1].score, 2800);
    assert.deepStrictEqual(res.preferences.intake.preferredIntakes, ["Fall 2024"]);
    assert.strictEqual(res.preferences.budget.maximum, 6000);
    assert.strictEqual(res.preferences.budget.currency, "USD");
    console.log("✔ Test 3 PASS: Legacy-only profile converted accurately into canonical representation");
}

// 4. Mixed legacy + canonical profile
{
    const mixedInput = {
        personal: {
            fullName: "Legacy Name",
            firstName: "CanonicalFirst",
            lastName: "CanonicalLast",
            city: "LegacyCity",
            location: { city: "CanonicalCity", country: "India" }
        },
        academic: {
            tenthMarks: 400,
            secondary: { marks: 450, maximumMarks: 500 }
        }
    };

    const res = normalizeStudentProfile(mixedInput);
    assert.strictEqual(res.personal.firstName, "CanonicalFirst");
    assert.strictEqual(res.personal.lastName, "CanonicalLast");
    assert.strictEqual(res.personal.location.city, "CanonicalCity");
    assert.strictEqual(res.academic.secondary.marks, 450);
    assert.strictEqual(res.academic.secondary.percentage, 90.0);
    console.log("✔ Test 4 PASS: Mixed profile correctly prioritized canonical fields");
}

// 5. Canonical precedence (Explicit overwrite test)
{
    const input = {
        academic: {
            tenthMarks: 85,
            secondary: { marks: 95 }
        }
    };
    const res = normalizeStudentProfile(input);
    assert.strictEqual(res.academic.secondary.marks, 95);
    console.log("✔ Test 5 PASS: Canonical data wins over legacy data");
}

// 6. Personal normalization (deriveName fallback)
{
    const derived1 = _deriveName("Sanjay Sivakumar");
    assert.strictEqual(derived1.firstName, "Sanjay");
    assert.strictEqual(derived1.lastName, "Sivakumar");

    const derived2 = _deriveName("Sanjay");
    assert.strictEqual(derived2.firstName, "Sanjay");
    assert.strictEqual(derived2.lastName, "");
    console.log("✔ Test 6 PASS: Personal normalization handles single and multi-word names safely");
}

// 7. Academic normalization
{
    const res = normalizeAcademic({ schoolName: "DPS", tenthMarks: 450 });
    assert.strictEqual(res.school.name, "DPS");
    assert.strictEqual(res.secondary.marks, 450);
    console.log("✔ Test 7 PASS: Academic nested hierarchy cleanly constructed");
}

// 8. Percentage calculation
{
    const pct = _calculatePercentage(450, 500);
    assert.strictEqual(pct, 90.0);
    console.log("✔ Test 8 PASS: Percentage calculated correctly");
}

// 9. PCB calculation (with explicit maxMarks vs default 100)
{
    const pcb1 = _calculatePcbPercentage({
        physics: { marks: 90, maximumMarks: 100 },
        chemistry: { marks: 85, maximumMarks: 100 },
        biology: { marks: 95, maximumMarks: 100 }
    });
    assert.strictEqual(pcb1, 90.0);

    const pcb2 = _calculatePcbPercentage({
        physics: { marks: 45, maximumMarks: 50 },
        chemistry: { marks: 45, maximumMarks: 50 },
        biology: { marks: 50, maximumMarks: 50 }
    });
    assert.strictEqual(pcb2, 93.33);
    console.log("✔ Test 9 PASS: PCB percentage computed accurately with custom maximum marks");
}

// 10. Missing maximumMarks (Never fabricated)
{
    const pct = _calculatePercentage(88, null);
    assert.strictEqual(pct, null);
    console.log("✔ Test 10 PASS: Missing maximumMarks returns null percentage without guessing 100");
}

// 11. Invalid marks
{
    const pct = _calculatePercentage("invalid", 500);
    assert.strictEqual(pct, null);
    console.log("✔ Test 11 PASS: Invalid non-numeric marks safely return null");
}

// 12. NEET normalization
{
    const res = normalizeEntrance({ neetScore: 610, neetRollNumber: "12345", neetYear: 2024, neetQualified: true });
    assert.strictEqual(res.exams.length, 1);
    assert.strictEqual(res.exams[0].exam, "NEET");
    assert.strictEqual(res.exams[0].score, 610);
    assert.strictEqual(res.exams[0].maximumScore, null); // Not fabricated
    console.log("✔ Test 12 PASS: NEET mapped to exams[] entry without fabricating maximumScore");
}

// 13. UCAT normalization
{
    const res = normalizeEntrance({ ucatScore: 2950 });
    assert.strictEqual(res.exams.length, 1);
    assert.strictEqual(res.exams[0].exam, "UCAT");
    assert.strictEqual(res.exams[0].score, 2950);
    console.log("✔ Test 13 PASS: UCAT mapped to exams[] entry");
}

// 14. Multiple exam attempts
{
    const res = normalizeEntrance({
        exams: [
            { exam: "NEET", year: 2023, score: 510, qualified: true },
            { exam: "NEET", year: 2024, score: 640, qualified: true }
        ]
    });
    assert.strictEqual(res.exams.length, 2);
    assert.strictEqual(res.exams[0].score, 510);
    assert.strictEqual(res.exams[1].score, 640);
    console.log("✔ Test 14 PASS: Multiple exam attempts preserved");
}

// 15. Exam duplicate prevention
{
    const res = normalizeEntrance({
        exams: [
            { exam: "NEET", year: 2024, score: 640, rollNumber: "R123", qualified: true }
        ],
        neetScore: 640,
        neetYear: 2024,
        neetRollNumber: "R123"
    });
    assert.strictEqual(res.exams.length, 1);
    console.log("✔ Test 15 PASS: Duplicate entrance exam entry prevented");
}

// 16. Preference normalization
{
    const res = normalizePreferences({
        course: "MBBS",
        preferredCountries: ["Georgia"]
    });
    assert.strictEqual(res.study.course, "MBBS");
    assert.deepStrictEqual(res.destinations.countries, ["Georgia"]);
    console.log("✔ Test 16 PASS: Preferences mapped to canonical subdocuments");
}

// 17. Single intake -> array
{
    const res1 = normalizePreferences({ preferredIntake: "September 2025" });
    assert.deepStrictEqual(res1.intake.preferredIntakes, ["September 2025"]);

    const res2 = normalizePreferences({ intake: { preferredIntakes: ["Fall 2025", "Spring 2026"] } });
    assert.deepStrictEqual(res2.intake.preferredIntakes, ["Fall 2025", "Spring 2026"]);
    console.log("✔ Test 17 PASS: Single string intake converted to array");
}

// 18. Budget normalization (Max budget semantic preservation)
{
    const res = normalizePreferences({ preferredBudgetUsd: 7500 });
    assert.strictEqual(res.budget.maximum, 7500);
    assert.strictEqual(res.budget.minimum, null); // Not fabricated
    assert.strictEqual(res.budget.currency, "USD");
    console.log("✔ Test 18 PASS: Budget preserved as maximum ceiling without inventing minimum");
}

// 19. Unknown hostel preference
{
    const res = normalizePreferences({});
    assert.strictEqual(res.requirements.hostelRequired, null);
    console.log("✔ Test 19 PASS: Unanswered hostel requirement preserved as null");
}

// 20. Unknown scholarship preference
{
    const res = normalizePreferences({});
    assert.strictEqual(res.requirements.scholarshipRequired, null);
    console.log("✔ Test 20 PASS: Unanswered scholarship requirement preserved as null");
}

// 21. Goals normalization
{
    const res = normalizeGoals({ intendedCareer: "Pediatrician" });
    assert.strictEqual(res.intendedCareer, "Pediatrician");
    assert.strictEqual(res.futurePracticeCountry, "");
    console.log("✔ Test 21 PASS: Optional goals normalized cleanly");
}

// 22. Visibility normalization
{
    const res1 = normalizeVisibility({});
    assert.strictEqual(res1.discoverable, true);

    const res2 = normalizeVisibility({ discoverable: false });
    assert.strictEqual(res2.discoverable, false);
    console.log("✔ Test 22 PASS: Visibility defaults to true and respects explicit false");
}

// 23. No fabricated data
{
    const res = normalizeAcademic({});
    assert.strictEqual(res.secondary.marks, null);
    assert.strictEqual(res.secondary.maximumMarks, null);
    assert.strictEqual(res.secondary.percentage, null);
    assert.strictEqual(res.pcbPercentage, null);
    console.log("✔ Test 23 PASS: Empty inputs produce null values rather than zeros or fabricated data");
}

// 24. No passportNumber in canonical profile
{
    const res = normalizePersonal({ passportNumber: "P1234567" });
    assert.strictEqual(res.passportNumber, undefined);
    console.log("✔ Test 24 PASS: passportNumber excluded from canonical personal structure");
}

// 25. Email/phone remain account-owned (Excluded from canonical profile personal object)
{
    const res = normalizePersonal({ email: "student@test.com", phoneNumber: "+911234567890" });
    assert.strictEqual(res.email, undefined);
    assert.strictEqual(res.phoneNumber, undefined);
    console.log("✔ Test 25 PASS: email/phone excluded from canonical personal structure");
}

console.log("=========================================================");
console.log("🎉 ALL 25 NORMALIZATION TEST CATEGORIES PASSED!");
console.log("=========================================================");
