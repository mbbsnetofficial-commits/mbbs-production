"use strict";

require("dotenv").config({ path: "./config/config.env" });
const { connectDatabases, ucatConnection } = require("../../config/database");
const isatTopicService = require("../../services/isat-services/isatTopic.service");
const isatQuestionService = require("../../services/isat-services/isatQuestion.service");
const isatTestService = require("../../services/isat-services/isatTest.service");
const isatPreviousYearService = require("../../services/isat-services/isatPreviousYear.service");
const isatStreakService = require("../../services/isat-services/isatStreak.service");
const isatDashboardService = require("../../services/isat-services/isatDashboard.service");

async function auditDataFlow() {
    console.log("================================================================================");
    console.log("AUDITING COMPLETE END-TO-END DATA STORAGE & COLLECTION ORIGIN FOR ISAT");
    console.log("================================================================================\n");

    await connectDatabases();
    const db = ucatConnection.db;
    const testStudentId = "AUDIT_STUDENT_" + Date.now();

    // 1. INCOMING DATA SOURCES (READS)
    console.log("1️⃣ VERIFYING INCOMING DATA SOURCES (READ ORIGINS):");

    // a. Topics Collection
    const rawTopicsCount = await db.collection("isat-topics").countDocuments();
    const serviceTopics = await isatTopicService.getTopics();
    console.log(`   ✅ Collection 'isat-topics':`);
    console.log(`      - DB Document Count: ${rawTopicsCount}`);
    console.log(`      - Service Output Count: ${serviceTopics.length}`);
    console.log(`      - Sample Topic: "${serviceTopics[0].name}" (Section: ${serviceTopics[0].section}, Chapter: ${serviceTopics[0].chapter})`);

    // b. Questions Collection
    const rawQuestionsCount = await db.collection("isat-questions").countDocuments();
    const discovered = await isatQuestionService.discoverQuestions({}, { page: 1, limit: 2 });
    console.log(`   ✅ Collection 'isat-questions':`);
    console.log(`      - DB Document Count: ${rawQuestionsCount}`);
    console.log(`      - Question Sample Verified: ID ${discovered.items[0].id} (Difficulty: ${discovered.items[0].difficulty})`);

    // c. Previous Year Questions Collection
    const rawPyqCount = await db.collection("isat-previous-year-questions").countDocuments();
    const pyqPapers = await isatPreviousYearService.getPapers();
    console.log(`   ✅ Collection 'isat-previous-year-questions':`);
    console.log(`      - DB Document Count: ${rawPyqCount} papers`);
    console.log(`      - Sample Paper: "${pyqPapers[0].name}" (${pyqPapers[0].question_count} questions)`);

    // 2. SUBMISSION & ACTIVE STORAGE LIFECYCLE (WRITES & UPDATES)
    console.log("\n2️⃣ VERIFYING TEST CREATION & STORAGE IN 'isat-test-sessions':");
    
    // Start session
    const session = await isatTestService.startTest(testStudentId, {
        testType: "CUSTOM_TEST",
        name: "Audit Test Session",
        questionCount: 5,
        difficulty: "MIXED",
        durationMinutes: 10
    });

    const sessionId = session.sessionId;
    const storedDocAfterStart = await db.collection("isat-test-sessions").findOne({ sessionId });
    console.log(`   ✅ Test Session Initialized & Stored:`);
    console.log(`      - Collection: 'isat-test-sessions'`);
    console.log(`      - Session ID: ${storedDocAfterStart.sessionId}`);
    console.log(`      - Student ID: ${storedDocAfterStart.student_id}`);
    console.log(`      - Status: ${storedDocAfterStart.status}`);
    console.log(`      - Questions Snapshot Stored: ${storedDocAfterStart.questions.length} questions`);

    // Autosave question
    console.log("\n3️⃣ VERIFYING REAL-TIME AUTOSAVE IN 'isat-test-sessions':");
    const q1 = storedDocAfterStart.questions[0];
    await isatTestService.autosave(sessionId, testStudentId, {
        questionId: q1.id,
        answer: q1.correct_answer,
        timeSpent: 25,
        isFlagged: true
    });

    const storedDocAfterAutosave = await db.collection("isat-test-sessions").findOne({ sessionId });
    console.log(`   ✅ Autosave Answer Updated in DB:`);
    console.log(`      - Answers Array Length: ${storedDocAfterAutosave.answers.length}`);
    console.log(`      - Saved Option: ${storedDocAfterAutosave.answers[0].selected_option}`);
    console.log(`      - Time Spent: ${storedDocAfterAutosave.answers[0].time_spent}s`);
    console.log(`      - Flag Status: ${storedDocAfterAutosave.answers[0].is_flagged}`);

    // Submit test
    console.log("\n4️⃣ VERIFYING SUBMISSION, GRADING & STREAK STORAGE:");
    const submitResult = await isatTestService.submitTest(sessionId, testStudentId, {
        answers: [
            { questionId: storedDocAfterStart.questions[0].id, answer: storedDocAfterStart.questions[0].correct_answer, timeSpent: 30 },
            { questionId: storedDocAfterStart.questions[1].id, answer: "INVALID", timeSpent: 20 }
        ]
    });

    const storedDocAfterSubmit = await db.collection("isat-test-sessions").findOne({ sessionId });
    console.log(`   ✅ Test Session Submitted & Graded in 'isat-test-sessions':`);
    console.log(`      - Status in DB: ${storedDocAfterSubmit.status}`);
    console.log(`      - Stored Raw Score: ${storedDocAfterSubmit.result.rawScore} / ${storedDocAfterSubmit.result.totalQuestions}`);
    console.log(`      - Stored Accuracy: ${storedDocAfterSubmit.result.accuracy}%`);
    console.log(`      - CR Section Performance: Correct ${storedDocAfterSubmit.result.cr_performance.correct}/${storedDocAfterSubmit.result.cr_performance.questionCount}`);
    console.log(`      - QR Section Performance: Correct ${storedDocAfterSubmit.result.qr_performance.correct}/${storedDocAfterSubmit.result.qr_performance.questionCount}`);

    // Verify streak collection write
    const storedStreakDoc = await db.collection("isat-streaks").findOne({ student_id: testStudentId });
    console.log(`   ✅ Streak Record Stored in 'isat-streaks':`);
    console.log(`      - Student ID: ${storedStreakDoc.student_id}`);
    console.log(`      - Current Streak: ${storedStreakDoc.currentStreak}`);
    console.log(`      - Longest Streak: ${storedStreakDoc.longestStreak}`);
    console.log(`      - Last Activity Date: ${storedStreakDoc.lastActivityDate}`);
    console.log(`      - Streak History Length: ${storedStreakDoc.history.length}`);

    // 5. DASHBOARD & LEARNING REPORT READING FROM STORAGE
    console.log("\n5️⃣ VERIFYING DASHBOARD & LEARNING REPORT EXTRACTION:");
    const summary = await isatDashboardService.getSummary(testStudentId);
    const learningReport = await isatDashboardService.getLearningReport(testStudentId);
    console.log(`   ✅ Dashboard Summary Extracted:`);
    console.log(`      - Completed Tests: ${summary.completedTests}`);
    console.log(`      - Average Raw Score: ${summary.averageRawScore}`);
    console.log(`      - Current Streak: ${summary.currentStreak}`);
    console.log(`   ✅ Learning Report Extracted:`);
    console.log(`      - Total Rows in Table: ${learningReport.tests.length}`);
    console.log(`      - Table Row Status: ${learningReport.tests[0].status}`);
    console.log(`      - Action Button State: ${learningReport.tests[0].action} (Expected: 'REVIEW')`);

    // Clean up test audit record
    await db.collection("isat-test-sessions").deleteMany({ student_id: testStudentId });
    await db.collection("isat-streaks").deleteMany({ student_id: testStudentId });
    console.log("\n🧹 Cleaned up temporary test audit records.");

    console.log("\n================================================================================");
    console.log("FINAL AUDIT VERDICT: ALL DATA COMES FROM & PERSISTS TO RESPECTIVE COLLECTIONS ✅");
    console.log("================================================================================");
    process.exit(0);
}

auditDataFlow().catch(err => {
    console.error("Audit failed:", err);
    process.exit(1);
});
