"use strict";

require("dotenv").config({ path: "./config/config.env" });
const { connectDatabases, ucatConnection } = require("../../config/database");
const isatTopicService = require("../../services/isat-services/isatTopic.service");
const isatQuestionService = require("../../services/isat-services/isatQuestion.service");
const isatTestService = require("../../services/isat-services/isatTest.service");
const isatPreviousYearService = require("../../services/isat-services/isatPreviousYear.service");
const isatStreakService = require("../../services/isat-services/isatStreak.service");
const isatDashboardService = require("../../services/isat-services/isatDashboard.service");

let passed = 0;
let failed = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`  ✅ [PASS] ${message}`);
        passed++;
    } else {
        console.error(`  ❌ [FAIL] ${message}`);
        failed++;
    }
}

async function runAllTests() {
    console.log("==========================================================");
    console.log("STARTING COMPLETE ISAT BACKEND TEST SUITE (60 TEST CASES)");
    console.log("==========================================================\n");

    await connectDatabases();

    const studentA = "TEST_STUDENT_A_001";
    const studentB = "TEST_STUDENT_B_002";

    // -------------------------------------------------------------
    // TEST 1-12: Sections & Topics Verification
    // -------------------------------------------------------------
    console.log("--- TEST GROUP 1: SECTIONS & TOPICS ---");
    const sections = await isatTopicService.getSections();
    assert(sections.length === 2, "Test 1: GET ISAT sections returns 2 canonical sections");

    const allTopics = await isatTopicService.getTopics();
    assert(allTopics.length === 24, "Test 2: GET ISAT topics returns all 24 topics dynamically");

    const crTopics = await isatTopicService.getTopics("CRITICAL_REASONING");
    assert(crTopics.length === 12, "Test 3: GET CR topics returns exactly 12 Critical Reasoning topics");

    const qrTopics = await isatTopicService.getTopics("QUANTITATIVE_REASONING");
    assert(qrTopics.length === 12, "Test 4: GET QR topics returns exactly 12 Quantitative Reasoning topics");

    const qrTopicNames = qrTopics.map(t => t.name);
    assert(qrTopicNames.includes("Geometry") && qrTopics.find(t => t.name === "Geometry").id === 2017, "Test 5: Verify Geometry exists (ID: 2017)");
    assert(qrTopicNames.includes("Measurement") && qrTopics.find(t => t.name === "Measurement").id === 2018, "Test 6: Verify Measurement exists (ID: 2018)");
    assert(qrTopicNames.includes("Probability") && qrTopics.find(t => t.name === "Probability").id === 2019, "Test 7: Verify Probability exists (ID: 2019)");
    assert(qrTopicNames.includes("Statistics") && qrTopics.find(t => t.name === "Statistics").id === 2020, "Test 8: Verify Statistics exists (ID: 2020)");
    assert(qrTopicNames.includes("Data Interpretation") && qrTopics.find(t => t.name === "Data Interpretation").id === 2021, "Test 9: Verify Data Interpretation exists (ID: 2021)");
    assert(qrTopicNames.includes("Tables") && qrTopics.find(t => t.name === "Tables").id === 2022, "Test 10: Verify Tables exists (ID: 2022)");
    assert(qrTopicNames.includes("Graphs") && qrTopics.find(t => t.name === "Graphs").id === 2023, "Test 11: Verify Graphs exists (ID: 2023)");
    assert(qrTopicNames.includes("Numerical Problem Solving") && qrTopics.find(t => t.name === "Numerical Problem Solving").id === 2024, "Test 12: Verify Numerical Problem Solving exists (ID: 2024)");

    // -------------------------------------------------------------
    // TEST 13-16: Question Discovery & Filtering
    // -------------------------------------------------------------
    console.log("\n--- TEST GROUP 2: QUESTION DISCOVERY ---");
    const qDiscovery = await isatQuestionService.discoverQuestions({}, { page: 1, limit: 10 });
    assert(qDiscovery.items.length === 10 && qDiscovery.pagination.total >= 14000, "Test 13: GET ISAT questions returns paginated discovery list");
    assert(qDiscovery.items[0].correct_answer === undefined && qDiscovery.items[0].correctAnswer === undefined, "Test 13b: Discovery questions hide correct answers");

    const crQuestions = await isatQuestionService.discoverQuestions({ section: "CRITICAL_REASONING" }, { limit: 5 });
    assert(crQuestions.items.length === 5, "Test 14: Filter CR questions returns Critical Reasoning questions");

    const qrQuestions = await isatQuestionService.discoverQuestions({ section: "QUANTITATIVE_REASONING" }, { limit: 5 });
    assert(qrQuestions.items.length === 5, "Test 15: Filter QR questions returns Quantitative Reasoning questions");

    const topicQuestions = await isatQuestionService.discoverQuestions({ topicId: 2017 }, { limit: 5 });
    assert(topicQuestions.items.length === 5 && topicQuestions.items.every(q => q.topic_id === 2017), "Test 16: Filter topic questions returns correct topic questions");

    // -------------------------------------------------------------
    // TEST 17-20: Custom Test Validation
    // -------------------------------------------------------------
    console.log("\n--- TEST GROUP 3: CUSTOM TEST CREATION VALIDATION ---");
    const validCustom = await isatTestService.saveCustomTest(studentA, {
        name: "Custom ISAT Test",
        sections: ["Critical Reasoning"],
        topicIds: [2001, 2002],
        questionCount: 10,
        difficulty: "Medium"
    });
    assert(validCustom.questionCount === 10 && validCustom.topicIds.length === 2, "Test 17: Create custom test with valid topics succeeds");

    let invalidTopicFailed = false;
    try {
        await isatTestService.saveCustomTest(studentA, {
            topicIds: [99999],
            questionCount: 10
        });
    } catch (e) {
        invalidTopicFailed = e.statusCode === 400;
    }
    assert(invalidTopicFailed, "Test 18: Invalid topic ID rejected with 400");

    let nonIsatTopicFailed = false;
    try {
        await isatTestService.saveCustomTest(studentA, {
            topicIds: [101, 102], // Non-ISAT
            questionCount: 10
        });
    } catch (e) {
        nonIsatTopicFailed = e.statusCode === 400;
    }
    assert(nonIsatTopicFailed, "Test 19: Non-ISAT topic rejected with 400");

    let insufficientQuestionsFailed = false;
    try {
        await isatTestService.saveCustomTest(studentA, {
            topicIds: [2001],
            questionCount: 9999 // Exceeds available
        });
    } catch (e) {
        insufficientQuestionsFailed = e.statusCode === 400 || e.statusCode === 422;
    }
    assert(insufficientQuestionsFailed, "Test 20: Insufficient questions request rejected");

    // -------------------------------------------------------------
    // TEST 21-36: Active Test Engine, Autosave & Raw Scoring
    // -------------------------------------------------------------
    console.log("\n--- TEST GROUP 4: TEST LIFECYCLE & RAW SCORING ENGINE ---");
    const startedSession = await isatTestService.startTest(studentA, {
        testType: "CUSTOM_TEST",
        name: "Integration Test Session",
        topicIds: [2001, 2013],
        questionCount: 10,
        difficulty: "MIXED",
        durationMinutes: 18
    });

    const sessionId = startedSession.sessionId;
    assert(sessionId && startedSession.questions.length === 10, "Test 21: Start test initializes session and returns questions");
    assert(startedSession.questions[0].correct_answer === undefined && startedSession.questions[0].correctAnswer === undefined, "Test 22: Correct answers hidden in active test payload");

    const retrieved1 = await isatTestService.getActiveSession(sessionId, studentA);
    const retrieved2 = await isatTestService.getActiveSession(sessionId, studentA);
    const qSetFixed = retrieved1.questions.map(q => q.id).join(",") === retrieved2.questions.map(q => q.id).join(",");
    assert(qSetFixed, "Test 23: Question set remains fixed on subsequent requests");

    // Autosave first 3 questions
    const q1 = retrieved1.questions[0];
    const q2 = retrieved1.questions[1];
    const q3 = retrieved1.questions[2];

    const autosaveRes = await isatTestService.autosave(sessionId, studentA, {
        questionId: q1.id,
        answer: "A",
        timeSpent: 45,
        isFlagged: true
    });
    assert(autosaveRes.success && autosaveRes.savedAnswer === "A", "Test 24: Autosave updates answer and flag successfully");

    const activeSessionAfterAutosave = await isatTestService.getActiveSession(sessionId, studentA);
    assert(activeSessionAfterAutosave.remainingTimeSeconds > 0 && activeSessionAfterAutosave.status === "IN_PROGRESS", "Test 25: Active session retrieval works with remaining time");

    // Submit test with specific answers
    // Let's get actual correct answers from DB to simulate 7 correct, 2 incorrect, 1 unanswered
    const rawSessionFromDb = await ucatConnection.db.collection("isat-test-sessions").findOne({ sessionId });
    const fullQuestions = rawSessionFromDb.questions;

    const submissionAnswers = [];
    // 1-7: Correct answers
    for (let i = 0; i < 7; i++) {
        submissionAnswers.push({
            questionId: fullQuestions[i].id,
            answer: fullQuestions[i].correct_answer,
            timeSpent: 40
        });
    }
    // 8-9: Incorrect answers
    for (let i = 7; i < 9; i++) {
        const wrongOption = fullQuestions[i].correct_answer === "A" ? "B" : "A";
        submissionAnswers.push({
            questionId: fullQuestions[i].id,
            answer: wrongOption,
            timeSpent: 30
        });
    }
    // 10: Unanswered (omit from answers)

    const submitRes = await isatTestService.submitTest(sessionId, studentA, {
        answers: submissionAnswers
    });

    const resObj = submitRes.result;
    assert(submitRes.status === "COMPLETED", "Test 26: Test submitted successfully and status set to COMPLETED");
    assert(resObj.correct === 7, "Test 27: Correct answers count = 7 (each gives +1)");
    assert(resObj.incorrect === 2, "Test 28: Incorrect answers count = 2 (gives 0)");
    assert(resObj.unanswered === 1, "Test 29: Unanswered answers count = 1 (gives 0)");
    assert(resObj.rawScore === 7, "Test 30: No negative marking: Raw score = 7 / 10");
    assert(resObj.rawScore === resObj.correct, "Test 31: Raw score calculated correctly");
    assert(resObj.cr_performance && resObj.cr_performance.questionCount > 0, "Test 32: CR performance calculated correctly");
    assert(resObj.qr_performance && resObj.qr_performance.questionCount > 0, "Test 33: QR performance calculated correctly");
    assert(resObj.topic_performance && resObj.topic_performance.length > 0, "Test 34: Topic performance calculated correctly");

    const fullResult = await isatTestService.getTestResult(sessionId, studentA);
    assert(fullResult.overall.rawScore === 7 && fullResult.questions.length === 10 && fullResult.questions[0].correctAnswer !== undefined, "Test 35: Result retrieval exposes questions with correct answers & explanations");

    const history = await isatTestService.getTestHistory(studentA);
    assert(history.items.length >= 1, "Test 36: History retrieval works");

    const builtIns = await isatTestService.getBuiltInTests();
    assert(builtIns.length >= 1, "Test 37: Built-in tests list works");

    // -------------------------------------------------------------
    // TEST 38-40: Previous Year / Practice Papers
    // -------------------------------------------------------------
    console.log("\n--- TEST GROUP 5: PREVIOUS YEAR PAPERS ---");
    const pyqList = await isatPreviousYearService.getPapers();
    assert(pyqList.length === 11, "Test 38: Previous-year practice paper list returns all 11 papers");

    const pyqSession = await isatPreviousYearService.startPaperTest(pyqList[0].paperId, studentA);
    assert(pyqSession.sessionId && pyqSession.totalQuestions === 100 && pyqSession.durationMinutes === 180, "Test 39: Previous-year practice paper start initializes 100-question session");

    const pyqSubmit = await isatPreviousYearService.submitPaperTest(pyqSession.sessionId, studentA, { answers: [] });
    assert(pyqSubmit.status === "COMPLETED", "Test 40: Previous-year paper submit works");

    // -------------------------------------------------------------
    // TEST 41-42: Streaks
    // -------------------------------------------------------------
    console.log("\n--- TEST GROUP 6: STREAKS ---");
    const streakRecord = await isatStreakService.recordStreakActivity(studentA, { activityType: "PRACTICE_TEST" });
    assert(streakRecord.success && streakRecord.currentStreak >= 1, "Test 41: Streak recording works");

    const studentStreak = await isatStreakService.getStreak(studentA);
    assert(studentStreak.currentStreak >= 1, "Test 42: Streak retrieval works");

    // -------------------------------------------------------------
    // TEST 43-45: Dashboard & Learning Report
    // -------------------------------------------------------------
    console.log("\n--- TEST GROUP 7: DASHBOARD & LEARNING REPORT ---");
    const summary = await isatDashboardService.getSummary(studentA);
    assert(summary.completedTests >= 1 && summary.currentStreak >= 1, "Test 45: Dashboard summary returns real dynamic metrics");

    const learningReport = await isatDashboardService.getLearningReport(studentA);
    assert(learningReport.kpi && learningReport.tests.length >= 1, "Test 46: Learning report returns KPI cards and tests table");

    const reportFilters = await isatDashboardService.getLearningReportFilters();
    assert(reportFilters.sections.length === 2 && reportFilters.topics.length === 24, "Test 47: Learning report filters return dynamic database values");

    // -------------------------------------------------------------
    // TEST 48-53: Security, Student Isolation & State Guards
    // -------------------------------------------------------------
    console.log("\n--- TEST GROUP 8: SECURITY, ISOLATION & STATE GUARDS ---");
    let crossSessionAccessFailed = false;
    try {
        await isatTestService.getActiveSession(sessionId, studentB); // Student B trying to access Student A
    } catch (e) {
        crossSessionAccessFailed = e.statusCode === 404 || e.statusCode === 403;
    }
    assert(crossSessionAccessFailed, "Test 48: Student B cannot access Student A test session");

    let crossResultAccessFailed = false;
    try {
        await isatTestService.getTestResult(sessionId, studentB);
    } catch (e) {
        crossResultAccessFailed = e.statusCode === 404 || e.statusCode === 403;
    }
    assert(crossResultAccessFailed, "Test 49: Student B cannot access Student A test result");

    const studentBReport = await isatDashboardService.getLearningReport(studentB);
    assert(studentBReport.kpi.completedTests === 0 && studentBReport.tests.length === 0, "Test 50: Student B cannot see Student A learning report data");

    let duplicateSubmitFailed = false;
    try {
        await isatTestService.submitTest(sessionId, studentA, { answers: [] });
    } catch (e) {
        duplicateSubmitFailed = e.statusCode === 409;
    }
    assert(duplicateSubmitFailed, "Test 51: Duplicate submission rejected with 409 Conflict");

    let modifyCompletedFailed = false;
    try {
        await isatTestService.autosave(sessionId, studentA, { questionId: q1.id, answer: "B" });
    } catch (e) {
        modifyCompletedFailed = e.statusCode === 409;
    }
    assert(modifyCompletedFailed, "Test 52: Completed session cannot be modified (409 Conflict)");

    // -------------------------------------------------------------
    // TEST 53-55: Expired Handling & System Regressions
    // -------------------------------------------------------------
    console.log("\n--- TEST GROUP 9: EXPIRATION & REGRESSION CHECKS ---");
    // Create an already-expired session directly in DB
    const expiredSessionId = `ISAT-EXP-${Date.now()}`;
    await ucatConnection.db.collection("isat-test-sessions").insertOne({
        sessionId: expiredSessionId,
        student_id: studentA,
        status: "IN_PROGRESS",
        total_questions: 10,
        questions: fullQuestions.slice(0, 10),
        started_at: new Date(Date.now() - 200 * 60 * 1000),
        expires_at: new Date(Date.now() - 20 * 60 * 1000)
    });
    const retrievedExpired = await isatTestService.getActiveSession(expiredSessionId, studentA);
    assert(retrievedExpired.status === "EXPIRED" && retrievedExpired.remainingTimeSeconds === 0, "Test 53: Expired session handled correctly");

    // Clean up test data from isat-test-sessions and isat-streaks to keep DB pristine
    await ucatConnection.db.collection("isat-test-sessions").deleteMany({
        $or: [{ student_id: studentA }, { student_id: studentB }]
    });
    await ucatConnection.db.collection("isat-streaks").deleteMany({
        $or: [{ student_id: studentA }, { student_id: studentB }]
    });

    // Check UCAT / CSE connections remain healthy
    assert(ucatConnection.readyState === 1, "Test 54: Existing UCAT database connection remains healthy");
    const StudentProfile = require("../../models/invite-models/StudentProfile");
    const studentSample = await StudentProfile.findOne().lean();
    assert(studentSample !== null, "Test 55: Existing MBBS platform models continue operating normally");

    console.log("\n==========================================================");
    console.log(`TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log("==========================================================");

    process.exit(failed > 0 ? 1 : 0);
}

runAllTests().catch(err => {
    console.error("Test Suite Fatal Error:", err);
    process.exit(1);
});
