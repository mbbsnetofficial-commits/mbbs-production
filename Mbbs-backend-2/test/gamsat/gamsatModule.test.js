"use strict";

require("dotenv").config({ path: "./config/config.env" });
const { connectDatabases, ucatConnection, disconnectDatabases } = require("../../config/database");

const gamsatTopicService = require("../../services/gamsat-services/gamsatTopic.service");
const gamsatQuestionService = require("../../services/gamsat-services/gamsatQuestion.service");
const gamsatTestService = require("../../services/gamsat-services/gamsatTest.service");
const gamsatPreviousYearService = require("../../services/gamsat-services/gamsatPreviousYear.service");
const gamsatStreakService = require("../../services/gamsat-services/gamsatStreak.service");
const gamsatDashboardService = require("../../services/gamsat-services/gamsatDashboard.service");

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

async function runGamsatTestSuite() {
    console.log("==================================================================");
    console.log("        MBBS.NET GAMSAT API MODULE COMPREHENSIVE TEST SUITE        ");
    console.log("==================================================================");

    await connectDatabases();
    console.log("Connected to mbbs-UCAT database successfully.\n");

    const studentA = "TEST_STUDENT_GAMSAT_ALPHA";
    const studentB = "TEST_STUDENT_GAMSAT_BETA";

    // Clean test data before running
    await ucatConnection.db.collection("gamsat-test-sessions").deleteMany({
        student_id: { $in: [studentA, studentB] }
    });
    await ucatConnection.db.collection("gamsat-streaks").deleteMany({
        student_id: { $in: [studentA, studentB] }
    });

    try {
        // -------------------------------------------------------------
        // TEST GROUP 1: SECTIONS, TOPICS & FILTERS DISCOVERY
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 1: TOPIC & SECTION DISCOVERY ---");
        const sections = await gamsatTopicService.getSections();
        assert(Array.isArray(sections) && sections.length === 3, "Test 1: Returns 3 canonical GAMSAT sections");
        assert(sections[0].key === "WRITTEN_COMMUNICATION", "Test 2: Section 1 is Written Communication");
        assert(sections[1].key === "HUMANITIES_AND_SOCIAL_SCIENCES", "Test 3: Section 2 is Humanities & Social Sciences");
        assert(sections[2].key === "BIOLOGICAL_AND_PHYSICAL_SCIENCES", "Test 4: Section 3 is Biological & Physical Sciences");

        const allTopics = await gamsatTopicService.getTopics();
        assert(Array.isArray(allTopics) && allTopics.length === 150, "Test 5: Retrieves all 150 GAMSAT topics from database");

        const s3Topics = await gamsatTopicService.getTopics("BIOLOGICAL_AND_PHYSICAL_SCIENCES");
        assert(s3Topics.length > 0 && s3Topics.some(t => t.chapter === "Biology"), "Test 6: Filters topics by section key");

        const filters = await gamsatTopicService.getFilters();
        assert(filters.sections.length === 3 && filters.topics.length === 150, "Test 7: Returns complete dynamic filter metadata");
        assert(filters.questionTypes.includes("Biology") && filters.questionTypes.includes("Chemistry"), "Test 8: Returns valid GAMSAT question types");

        // -------------------------------------------------------------
        // TEST GROUP 2: QUESTION BANK BROWSING & SECURITY
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 2: QUESTION DISCOVERY & SECURITY ---");
        const questionPage1 = await gamsatQuestionService.discoverQuestions({}, { page: 1, limit: 10 });
        assert(questionPage1.items.length === 10, "Test 9: Paginated question discovery works");
        assert(questionPage1.pagination.total === 20000, "Test 10: Total question count matches 20,000 in database");

        const qSample = questionPage1.items[0];
        assert(qSample.correct_answer === undefined && qSample.correctAnswer === undefined, "Test 11: Correct answer is masked during question discovery (Security check)");
        assert(qSample.explanation === undefined, "Test 12: Explanation is masked during question discovery");
        assert(qSample.options && qSample.options.A && qSample.options.B, "Test 13: Options object structure formatted properly");

        const bioQuestions = await gamsatQuestionService.discoverQuestions({ questionType: "Biology" }, { page: 1, limit: 5 });
        assert(bioQuestions.items.length === 5 && bioQuestions.items.every(q => q.question_type === "Biology"), "Test 14: Filter questions by question_type works");

        const hardQuestions = await gamsatQuestionService.discoverQuestions({ difficulty: "Hard" }, { page: 1, limit: 5 });
        assert(hardQuestions.items.length === 5 && hardQuestions.items.every(q => q.difficulty === "Hard"), "Test 15: Filter questions by difficulty works");

        // -------------------------------------------------------------
        // TEST GROUP 3: CUSTOM TEST VALIDATION & CONFIGURATION
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 3: CUSTOM TEST CONFIGURATION ---");
        const customTestConfig = await gamsatTestService.saveCustomTest(studentA, {
            name: "My Biology Focus Test",
            topicIds: [3062, 3063],
            questionCount: 20,
            difficulty: "Medium"
        });
        assert(customTestConfig.questionCount === 20 && customTestConfig.durationMinutes > 0, "Test 16: Custom test configuration created with calculated duration");
        assert(customTestConfig.topicIds.length === 2, "Test 17: Validated topic IDs preserved");

        // Test invalid topic IDs rejection
        try {
            await gamsatTestService.saveCustomTest(studentA, {
                topicIds: [999999]
            });
            assert(false, "Test 18: Invalid topic ID rejection");
        } catch (err) {
            assert(err.code === "INVALID_TOPIC_IDS", "Test 18: Invalid topic ID throws INVALID_TOPIC_IDS error");
        }

        // Test invalid question count rejection
        try {
            await gamsatTestService.saveCustomTest(studentA, {
                questionCount: 500
            });
            assert(false, "Test 19: Excessive question count rejection");
        } catch (err) {
            assert(err.code === "INVALID_QUESTION_COUNT", "Test 19: Question count > 137 throws INVALID_QUESTION_COUNT");
        }

        // -------------------------------------------------------------
        // TEST GROUP 4: BUILT-IN TESTS & TEST SESSION LIFECYCLE
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 4: TEST SESSION LIFECYCLE (START, AUTOSAVE, SUBMIT, SCORE) ---");
        const builtInTests = await gamsatTestService.getBuiltInTests();
        assert(builtInTests.length >= 4, "Test 20: Built-in platform tests returned");

        // Start 25-question custom practice test
        const testSession = await gamsatTestService.startTest(studentA, {
            testType: "CUSTOM_TEST",
            name: "GAMSAT Unit Test Run",
            questionCount: 25,
            difficulty: "MIXED"
        });
        assert(testSession.sessionId && testSession.totalQuestions === 25, "Test 21: Test session started with 25 questions");
        assert(testSession.questions[0].correctAnswer === undefined, "Test 22: Live session questions mask correct answers");

        // Fetch active session
        const fetchedSession = await gamsatTestService.getActiveSession(testSession.sessionId, studentA);
        assert(fetchedSession.sessionId === testSession.sessionId && fetchedSession.status === "IN_PROGRESS", "Test 23: Active session retrieved by student");

        // Test Student Data Isolation: Student B cannot access Student A's session
        try {
            await gamsatTestService.getActiveSession(testSession.sessionId, studentB);
            assert(false, "Test 24: Student Isolation check (Unauthorised access to another student's session)");
        } catch (err) {
            assert(err.code === "SESSION_NOT_FOUND", "Test 24: Cross-student session access strictly blocked (SESSION_NOT_FOUND)");
        }

        // Autosave an answer
        const q1 = testSession.questions[0];
        const autosaveResult = await gamsatTestService.autosave(testSession.sessionId, studentA, {
            questionId: q1.id,
            answer: "A",
            timeSpent: 45,
            isFlagged: true,
            currentQuestionIndex: 1
        });
        assert(autosaveResult.success && autosaveResult.savedAnswer === "A" && autosaveResult.isFlagged === true, "Test 25: Autosave updates answer, flag, and time spent");

        // Cross-student autosave attempt should be blocked
        try {
            await gamsatTestService.autosave(testSession.sessionId, studentB, {
                questionId: q1.id,
                answer: "B"
            });
            assert(false, "Test 26: Cross-student autosave check");
        } catch (err) {
            assert(err.code === "SESSION_NOT_FOUND", "Test 26: Cross-student autosave blocked (SESSION_NOT_FOUND)");
        }

        // Submit test
        const submitResult = await gamsatTestService.submitTest(testSession.sessionId, studentA, {
            answers: [
                { questionId: q1.id, answer: "A", timeSpent: 45 }
            ]
        });
        assert(submitResult.status === "COMPLETED", "Test 27: Test submission successful and session completed");
        assert(submitResult.result.totalQuestions === 25, "Test 28: Total questions in result match session length");
        assert(submitResult.result.rawScore >= 0 && submitResult.result.accuracy >= 0, "Test 29: Raw score and accuracy computed");
        assert(submitResult.result.section1_performance && submitResult.result.section2_performance && submitResult.result.section3_performance, "Test 30: All 3 GAMSAT section performances evaluated");
        assert(submitResult.streak.currentStreak >= 1, "Test 31: Practice streak updated on test submission");

        // Duplicate submission prevention
        try {
            await gamsatTestService.submitTest(testSession.sessionId, studentA, { answers: [] });
            assert(false, "Test 32: Duplicate submission check");
        } catch (err) {
            assert(err.code === "DUPLICATE_SUBMISSION", "Test 32: Duplicate submission rejected with DUPLICATE_SUBMISSION");
        }

        // Result API after completion (correct answers now unmasked for review)
        const finalResult = await gamsatTestService.getTestResult(testSession.sessionId, studentA);
        assert(finalResult.sessionId === testSession.sessionId, "Test 33: Final result retrieved with review");
        assert(finalResult.questions[0].correctAnswer !== undefined, "Test 34: Correct answer unmasked for post-test review");
        assert(finalResult.questions[0].explanation !== undefined, "Test 35: Explanation unmasked for post-test review");

        // History API
        const history = await gamsatTestService.getTestHistory(studentA, { page: 1, limit: 10 });
        assert(history.items.length >= 1 && history.items[0].sessionId === testSession.sessionId, "Test 36: Student test history includes completed session");

        // -------------------------------------------------------------
        // TEST GROUP 5: PREVIOUS YEAR PAPERS LIFECYCLE
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 5: PREVIOUS YEAR PRACTICE PAPERS ---");
        const pyqPapers = await gamsatPreviousYearService.getPapers();
        assert(pyqPapers.length === 7, "Test 37: All 7 GAMSAT previous-year style papers listed");
        assert(pyqPapers[0].name.includes("GAMSAT"), "Test 38: Previous year paper names match GAMSAT style");

        const firstPaper = pyqPapers[0];
        const paperDetails = await gamsatPreviousYearService.getPaperById(firstPaper.id);
        assert(paperDetails.name === firstPaper.name && paperDetails.questionCount === 137, "Test 39: Paper details retrieved with 137 question count");

        // Start previous-year test session (137 questions)
        const pyqSession = await gamsatPreviousYearService.startPaperTest(firstPaper.id, studentA);
        assert(pyqSession.sessionId && pyqSession.totalQuestions === 137 && pyqSession.durationMinutes === 270, "Test 40: Previous year session initialized with 137 questions and 270 minutes");

        // Submit previous-year session
        const pyqSubmit = await gamsatPreviousYearService.submitPaperTest(pyqSession.sessionId, studentA, { answers: [] });
        assert(pyqSubmit.status === "COMPLETED" && pyqSubmit.result.totalQuestions === 137, "Test 41: Previous year test graded and completed");

        // -------------------------------------------------------------
        // TEST GROUP 6: STREAKS
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 6: STREAKS ---");
        const streakRecord = await gamsatStreakService.recordStreakActivity(studentA, { activityType: "PRACTICE_TEST", questionsAttempted: 25, durationMinutes: 30 });
        assert(streakRecord.success && streakRecord.currentStreak >= 1, "Test 42: Streak recording works");

        const studentStreak = await gamsatStreakService.getStreak(studentA);
        assert(studentStreak.currentStreak >= 1, "Test 43: Streak retrieval works");

        // -------------------------------------------------------------
        // TEST GROUP 7: DASHBOARD & LEARNING REPORT
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 7: DASHBOARD & LEARNING REPORT ---");
        const summary = await gamsatDashboardService.getSummary(studentA);
        assert(summary.completedTests >= 2 && summary.currentStreak >= 1, "Test 44: Dashboard summary returns real KPI metrics");

        const learningReport = await gamsatDashboardService.getLearningReport(studentA);
        assert(learningReport.kpi && learningReport.tests.length >= 2, "Test 45: Learning report returns KPI cards and tests table");

        // -------------------------------------------------------------
        // TEST GROUP 8: 5+ TESTS COMPLETION, PERSISTENCE & RETEST LIFECYCLE
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 8: 5+ COMPLETED TESTS PERSISTENCE & RETEST LIFECYCLE ---");
        // Start and submit 4 more PYQ tests for studentA to simulate 5+ completed tests
        for (let i = 1; i <= 4; i++) {
            const paper = pyqPapers[i];
            const session = await gamsatPreviousYearService.startPaperTest(paper.id, studentA);
            await gamsatPreviousYearService.submitPaperTest(session.sessionId, studentA, {
                answers: [{ questionId: session.questions[0].id, answer: "A", timeSpent: 10 }]
            });
        }

        // Check dashboard summary reflects all 6 completed tests
        const updatedSummary = await gamsatDashboardService.getSummary(studentA);
        assert(updatedSummary.completedTests >= 6, "Test 47: Total completed tests count is 6 (5+ completed tests)");

        // Check getPapers for studentA returns completed status and RETEST action for all completed papers
        const studentPapers = await gamsatPreviousYearService.getPapers(studentA);
        const completedPapers = studentPapers.filter(p => p.isCompleted && p.status === "COMPLETED" && p.action === "RETEST");
        assert(completedPapers.length === 5, "Test 48: All 5 completed PYQ tests persist with status COMPLETED and action RETEST");

        const unstartedPapers = studentPapers.filter(p => !p.isCompleted && p.status === "NOT_STARTED" && p.action === "START");
        assert(unstartedPapers.length === 2, "Test 49: Unstarted PYQ papers retain status NOT_STARTED and action START");

        // Check Learning Report returns all completed tests without losing older completed tests
        const updatedReport = await gamsatDashboardService.getLearningReport(studentA, { limit: 50 });
        assert(updatedReport.tests.length >= 6, "Test 50: Learning report retains all 6 completed test records without clipping");
        assert(updatedReport.availableTests.length === 11, "Test 51: Full catalogue provides 11 total tests with live status");

        // Retest first paper: starting again creates a new IN_PROGRESS session
        const retestSession = await gamsatPreviousYearService.startPaperTest(firstPaper.id, studentA);
        assert(retestSession.sessionId !== pyqSession.sessionId, "Test 52: Retesting generates a new unique test session");
        assert(retestSession.status === "IN_PROGRESS", "Test 53: Retest session starts in IN_PROGRESS state");

        // -------------------------------------------------------------
        // TEST GROUP 9: BUILT-IN TESTS COMPLETION & RETEST LIFECYCLE
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 9: BUILT-IN TESTS COMPLETION & RETEST LIFECYCLE ---");
        // Start and submit the Full Mock Exam (GM-GAMSAT_MOCK_1)
        const mockSession = await gamsatTestService.startTest(studentA, {
            testId: "GM-GAMSAT_MOCK_1",
            testType: "FULL_TEST"
        });
        assert(mockSession.sessionId && mockSession.totalQuestions === 137, "Test 55: Built-in Full Mock Exam started with 137 questions");

        await gamsatTestService.submitTest(mockSession.sessionId, studentA, {
            answers: [{ questionId: mockSession.questions[0].id, answer: "A", timeSpent: 20 }]
        });

        // Start and submit Section 1 Mock Exam (GM-GAMSAT_SECTION1_MOCK)
        const sec1Session = await gamsatTestService.startTest(studentA, {
            testId: "GM-GAMSAT_SECTION1_MOCK",
            testType: "SECTIONAL_TEST"
        });
        assert(sec1Session.sessionId && sec1Session.totalQuestions === 50, "Test 56: Built-in Section 1 Mock Exam started with 50 questions");

        await gamsatTestService.submitTest(sec1Session.sessionId, studentA, {
            answers: [{ questionId: sec1Session.questions[0].id, answer: "B", timeSpent: 15 }]
        });

        // Verify getBuiltInTests for studentA returns updated live status
        const studentBuiltIns = await gamsatTestService.getBuiltInTests(studentA);
        const completedBuiltIns = studentBuiltIns.filter(b => b.isCompleted && b.status === "COMPLETED" && b.action === "RETEST");
        assert(completedBuiltIns.length === 2, "Test 57: Completed built-in tests persist with COMPLETED status and RETEST action");

        const unstartedBuiltIns = studentBuiltIns.filter(b => !b.isCompleted && b.status === "NOT_STARTED" && b.action === "START");
        assert(unstartedBuiltIns.length === 2, "Test 58: Remaining built-in tests remain in NOT_STARTED state with START action");

        // Retest built-in Full Mock Exam
        const retestMock = await gamsatTestService.startTest(studentA, {
            testId: "GM-GAMSAT_MOCK_1",
            testType: "FULL_TEST"
        });
        assert(retestMock.sessionId !== mockSession.sessionId, "Test 59: Retesting built-in test generates fresh session ID");
        assert(retestMock.status === "IN_PROGRESS", "Test 60: Retest session is in IN_PROGRESS state");

        console.log("\n==================================================================");
        console.log(`GAMSAT Test Suite Completed: ${passed} Passed, ${failed} Failed`);
        console.log("==================================================================");

    } catch (err) {
        console.error("Test Suite execution error:", err);
        failed++;
    } finally {
        // Clean up test data
        await ucatConnection.db.collection("gamsat-test-sessions").deleteMany({
            student_id: { $in: [studentA, studentB] }
        });
        await ucatConnection.db.collection("gamsat-streaks").deleteMany({
            student_id: { $in: [studentA, studentB] }
        });
        await disconnectDatabases();
    }
}

runGamsatTestSuite();
