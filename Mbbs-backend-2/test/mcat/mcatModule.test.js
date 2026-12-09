"use strict";

require("dotenv").config({ path: "./config/config.env" });
const { connectDatabases, ucatConnection, disconnectDatabases } = require("../../config/database");

const mcatTopicService = require("../../services/mcat-services/mcatTopic.service");
const mcatQuestionService = require("../../services/mcat-services/mcatQuestion.service");
const mcatTestService = require("../../services/mcat-services/mcatTest.service");
const mcatPreviousYearService = require("../../services/mcat-services/mcatPreviousYear.service");
const mcatStreakService = require("../../services/mcat-services/mcatStreak.service");
const mcatDashboardService = require("../../services/mcat-services/mcatDashboard.service");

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

async function runMcatTestSuite() {
    console.log("==================================================================");
    console.log("          MBBS.NET MCAT API MODULE COMPREHENSIVE TEST SUITE       ");
    console.log("==================================================================");

    await connectDatabases();
    console.log("Connected to mbbs-UCAT database successfully.\n");

    const studentA = "TEST_STUDENT_MCAT_ALPHA";
    const studentB = "TEST_STUDENT_MCAT_BETA";

    // Clean test data before running
    await ucatConnection.db.collection("mcat-test-sessions").deleteMany({
        student_id: { $in: [studentA, studentB] }
    });
    await ucatConnection.db.collection("mcat-streaks").deleteMany({
        student_id: { $in: [studentA, studentB] }
    });

    try {
        // -------------------------------------------------------------
        // TEST GROUP 1: SECTIONS, TOPICS & FILTERS DISCOVERY
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 1: SECTION & TOPIC DISCOVERY ---");
        const sections = await mcatTopicService.getSections();
        assert(Array.isArray(sections) && sections.length === 4, "Test 1: Returns 4 canonical MCAT sections");
        assert(sections[0].key === "chem_phys" && sections[0].topicCount === 82, "Test 2: Section 1 is Chemical and Physical Foundations (82 topics, IDs 1–82)");
        assert(sections[1].key === "cars" && sections[1].topicCount === 18, "Test 3: Section 2 is Critical Analysis and Reasoning Skills (18 topics, IDs 83–100)");
        assert(sections[2].key === "bio_biochem" && sections[2].topicCount === 68, "Test 4: Section 3 is Biological and Biochemical Foundations (68 topics, IDs 101–168)");
        assert(sections[3].key === "psych_soc" && sections[3].topicCount === 63, "Test 5: Section 4 is Psychological, Social, and Biological Foundations of Behavior (63 topics, IDs 169–231)");

        const allTopics = await mcatTopicService.getTopics();
        assert(Array.isArray(allTopics) && allTopics.length === 231, "Test 6: Retrieves all 231 MCAT topics from database");

        const carsTopics = await mcatTopicService.getTopics("cars");
        assert(carsTopics.length === 18 && carsTopics.every(t => t.id >= 83 && t.id <= 100), "Test 7: Filter topics by section 'cars' returns exactly 18 topics");

        const filters = await mcatTopicService.getFilters();
        assert(filters.sections.length === 4 && filters.topics.length === 231, "Test 8: Returns complete dynamic filter metadata");
        assert(filters.questionTypes.includes("Passage-Based") && filters.questionTypes.includes("Conceptual"), "Test 9: Returns valid MCAT question types");

        // -------------------------------------------------------------
        // TEST GROUP 2: QUESTION BANK BROWSING & SECURITY
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 2: QUESTION DISCOVERY & SECURITY ---");
        const questionPage1 = await mcatQuestionService.discoverQuestions({}, { page: 1, limit: 10 });
        assert(questionPage1.items.length === 10, "Test 10: Paginated question discovery works");
        assert(questionPage1.pagination.total === 20000, "Test 11: Total question count matches 20,000 in database");

        const qSample = questionPage1.items[0];
        assert(qSample.correct_answer === undefined && qSample.correctAnswer === undefined, "Test 12: Correct answer is masked during question discovery (Security check)");
        assert(qSample.explanation === undefined, "Test 13: Explanation is masked during question discovery");
        assert(qSample.options && qSample.options.A && qSample.options.B, "Test 14: Options object structure formatted properly");

        const passageQuestions = await mcatQuestionService.discoverQuestions({ questionType: "Passage-Based" }, { page: 1, limit: 5 });
        assert(passageQuestions.items.length === 5 && passageQuestions.items.every(q => q.question_type === "Passage-Based"), "Test 15: Filter questions by question_type works");

        const hardQuestions = await mcatQuestionService.discoverQuestions({ difficulty: "Hard" }, { page: 1, limit: 5 });
        assert(hardQuestions.items.length === 5 && hardQuestions.items.every(q => q.difficulty === "Hard"), "Test 16: Filter questions by difficulty works");

        // -------------------------------------------------------------
        // TEST GROUP 3: CUSTOM TEST CONFIGURATION & VALIDATION
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 3: CUSTOM TEST CONFIGURATION & VALIDATION ---");
        const customTestConfig = await mcatTestService.saveCustomTest(studentA, {
            name: "My Chem/Phys & Bio Practice",
            sections: ["chem_phys", "bio_biochem"],
            topicIds: [1, 2, 101, 102],
            questionCount: 30,
            difficulty: "Medium"
        });
        assert(customTestConfig.questionCount === 30 && customTestConfig.durationMinutes > 0, "Test 17: Custom test configuration created with calculated duration");
        assert(customTestConfig.topicIds.length === 4, "Test 18: Validated topic IDs preserved");

        // Validation Test: Incompatible topic & section combination (Topic 50 is Chem/Phys, but section is CARS)
        try {
            await mcatTestService.saveCustomTest(studentA, {
                sections: ["cars"],
                topicIds: [50] // Topic 50 belongs to chem_phys, not cars!
            });
            assert(false, "Test 19: Incompatible section and topic validation check");
        } catch (err) {
            assert(err.code === "INCOMPATIBLE_TOPIC_SECTION", "Test 19: Incompatible section/topic throws INCOMPATIBLE_TOPIC_SECTION error");
        }

        // Validation Test: Invalid topic ID (> 231)
        try {
            await mcatTestService.saveCustomTest(studentA, {
                topicIds: [9999]
            });
            assert(false, "Test 20: Invalid topic ID rejection");
        } catch (err) {
            assert(err.code === "INVALID_TOPIC_IDS", "Test 20: Invalid topic ID throws INVALID_TOPIC_IDS");
        }

        // Validation Test: Excessive question count (> 233)
        try {
            await mcatTestService.saveCustomTest(studentA, {
                questionCount: 500
            });
            assert(false, "Test 21: Excessive question count rejection");
        } catch (err) {
            assert(err.code === "INVALID_QUESTION_COUNT", "Test 21: Question count > 233 throws INVALID_QUESTION_COUNT");
        }

        // -------------------------------------------------------------
        // TEST GROUP 4: BUILT-IN TESTS & OFFICIAL SECTION DISTRIBUTION
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 4: BUILT-IN TESTS & OFFICIAL 230-QUESTION DISTRIBUTION ---");
        const builtInTests = await mcatTestService.getBuiltInTests();
        assert(builtInTests.length >= 5, "Test 22: Built-in platform tests returned (including full mock & sectional tests)");

        // Start Full-Length Mock Exam (mcat-mock-1) with 230 questions
        const fullMockSession = await mcatTestService.startTest(studentA, {
            testType: "FULL_TEST",
            testId: "mcat-mock-1"
        });
        assert(fullMockSession.sessionId && fullMockSession.totalQuestions === 230, "Test 23: Full Mock Exam has exactly 230 questions (59 + 53 + 59 + 59 = 230)");
        assert(fullMockSession.durationMinutes === 375, "Test 24: Full Mock Exam duration is 375 minutes (6.25 hours)");

        const s1Count = fullMockSession.questions.filter(q => q.topic_id >= 1 && q.topic_id <= 82).length;
        const s2Count = fullMockSession.questions.filter(q => q.topic_id >= 83 && q.topic_id <= 100).length;
        const s3Count = fullMockSession.questions.filter(q => q.topic_id >= 101 && q.topic_id <= 168).length;
        const s4Count = fullMockSession.questions.filter(q => q.topic_id >= 169 && q.topic_id <= 231).length;
        assert(s1Count === 59 && s2Count === 53 && s3Count === 59 && s4Count === 59, "Test 25: Full Mock has exact MCAT section distribution: 59 Chem/Phys, 53 CARS, 59 Bio/Biochem, 59 Psych/Soc");

        // -------------------------------------------------------------
        // TEST GROUP 5: TEST SESSION LIFECYCLE, AUTOSAVE, & TIMERS
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 5: TEST SESSION LIFECYCLE & STRICT AUTOSAVE VALIDATIONS ---");
        // Start 20-question custom practice test
        const testSession = await mcatTestService.startTest(studentA, {
            testType: "CUSTOM_TEST",
            name: "MCAT Comprehensive Unit Test",
            questionCount: 20,
            difficulty: "MIXED"
        });
        assert(testSession.sessionId && testSession.totalQuestions === 20, "Test 26: Test session started with 20 questions");
        assert(testSession.questions[0].correctAnswer === undefined, "Test 27: Live session questions mask correct answers");

        // Fetch active session
        const fetchedSession = await mcatTestService.getActiveSession(testSession.sessionId, studentA);
        assert(fetchedSession.sessionId === testSession.sessionId && fetchedSession.status === "IN_PROGRESS", "Test 28: Active session retrieved by student");
        assert(fetchedSession.remainingTimeSeconds > 0, "Test 29: Server-calculated remaining time is positive");

        // Security Test: Student B cannot access Student A's session
        try {
            await mcatTestService.getActiveSession(testSession.sessionId, studentB);
            assert(false, "Test 30: Cross-student session access check");
        } catch (err) {
            assert(err.code === "SESSION_NOT_FOUND", "Test 30: Cross-student session access strictly blocked (SESSION_NOT_FOUND)");
        }

        // Autosave valid answer
        const q1 = testSession.questions[0];
        const autosaveResult = await mcatTestService.autosave(testSession.sessionId, studentA, {
            questionId: q1.id,
            answer: "B",
            timeSpent: 50,
            isFlagged: true,
            currentQuestionIndex: 1
        });
        assert(autosaveResult.success && autosaveResult.savedAnswer === "B" && autosaveResult.isFlagged === true, "Test 31: Autosave updates answer, flag, and time spent");

        // Autosave Validation Test: Invalid Question ID (not in session)
        try {
            await mcatTestService.autosave(testSession.sessionId, studentA, {
                questionId: 99999,
                answer: "A"
            });
            assert(false, "Test 32: Autosave with non-existent questionId check");
        } catch (err) {
            assert(err.code === "INVALID_QUESTION_ID", "Test 32: Non-existent questionId rejected with INVALID_QUESTION_ID");
        }

        // Autosave Validation Test: Invalid Answer Option (not A, B, C, D)
        try {
            await mcatTestService.autosave(testSession.sessionId, studentA, {
                questionId: q1.id,
                answer: "Z"
            });
            assert(false, "Test 33: Autosave with invalid answer option check");
        } catch (err) {
            assert(err.code === "INVALID_ANSWER_OPTION", "Test 33: Invalid answer option 'Z' rejected with INVALID_ANSWER_OPTION");
        }

        // Cross-student autosave attempt should be blocked
        try {
            await mcatTestService.autosave(testSession.sessionId, studentB, {
                questionId: q1.id,
                answer: "C"
            });
            assert(false, "Test 34: Cross-student autosave check");
        } catch (err) {
            assert(err.code === "SESSION_NOT_FOUND", "Test 34: Cross-student autosave blocked (SESSION_NOT_FOUND)");
        }

        // Timer Enforcement Test: Expired session cannot be autosaved
        await ucatConnection.db.collection("mcat-test-sessions").updateOne(
            { sessionId: testSession.sessionId },
            { $set: { expires_at: new Date(Date.now() - 10000) } } // expired 10 seconds ago
        );

        try {
            await mcatTestService.autosave(testSession.sessionId, studentA, {
                questionId: q1.id,
                answer: "A"
            });
            assert(false, "Test 35: Expired session autosave block check");
        } catch (err) {
            assert(err.code === "SESSION_EXPIRED", "Test 35: Autosave on expired session strictly blocked with SESSION_EXPIRED");
        }

        // Submit test
        const submitResult = await mcatTestService.submitTest(testSession.sessionId, studentA, {
            answers: [
                { questionId: q1.id, answer: "B", timeSpent: 50 }
            ]
        });
        assert(submitResult.status === "COMPLETED", "Test 36: Test submission successful and session completed");
        assert(submitResult.result.totalQuestions === 20, "Test 37: Total questions in result match session length");
        assert(submitResult.result.rawScore >= 0 && submitResult.result.accuracy >= 0, "Test 38: Raw score and accuracy computed");
        assert(
            submitResult.result.chem_phys_performance &&
            submitResult.result.cars_performance &&
            submitResult.result.bio_biochem_performance &&
            submitResult.result.psych_soc_performance,
            "Test 39: All 4 MCAT section performances evaluated"
        );
        assert(submitResult.streak.currentStreak >= 1, "Test 40: Practice streak updated on test submission");

        // Duplicate submission prevention
        try {
            await mcatTestService.submitTest(testSession.sessionId, studentA, { answers: [] });
            assert(false, "Test 41: Duplicate submission check");
        } catch (err) {
            assert(err.code === "DUPLICATE_SUBMISSION", "Test 41: Duplicate submission rejected with DUPLICATE_SUBMISSION");
        }

        // Result API after completion (correct answers unmasked for review)
        const finalResult = await mcatTestService.getTestResult(testSession.sessionId, studentA);
        assert(finalResult.sessionId === testSession.sessionId, "Test 42: Final result retrieved with review");
        assert(finalResult.questions[0].correctAnswer !== undefined, "Test 43: Correct answer unmasked for post-test review");
        assert(finalResult.questions[0].explanation !== undefined, "Test 44: Explanation unmasked for post-test review");

        // History API
        const history = await mcatTestService.getTestHistory(studentA, { page: 1, limit: 10 });
        assert(history.items.length >= 1 && history.items[0].sessionId === testSession.sessionId, "Test 45: Student test history includes completed session");

        // -------------------------------------------------------------
        // TEST GROUP 6: PREVIOUS YEAR / PRACTICE PAPERS
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 6: PRACTICE PAPERS ---");
        const pyqPapers = await mcatPreviousYearService.getPapers();
        assert(pyqPapers.length === 10, "Test 46: All 10 MCAT practice papers listed");
        assert(pyqPapers[0].source_kind === "generated_practice" && pyqPapers[0].is_previous_year === false, "Test 47: Practice papers contain source_kind: 'generated_practice' and is_previous_year: false");

        const firstPaper = pyqPapers[0];
        const paperDetails = await mcatPreviousYearService.getPaperById(firstPaper.id);
        assert(paperDetails.name === firstPaper.name && paperDetails.questionCount === 233, "Test 48: Paper details retrieved with 233 question count");

        // Start practice paper test session (233 questions)
        const pyqSession = await mcatPreviousYearService.startPaperTest(firstPaper.id, studentA);
        assert(pyqSession.sessionId && pyqSession.totalQuestions === 233 && pyqSession.durationMinutes === 375, "Test 49: Practice paper session initialized with 233 questions and 375 minutes");

        const pyqS1Count = pyqSession.questions.filter(q => q.topic_id >= 1 && q.topic_id <= 82).length;
        const pyqS2Count = pyqSession.questions.filter(q => q.topic_id >= 83 && q.topic_id <= 100).length;
        const pyqS3Count = pyqSession.questions.filter(q => q.topic_id >= 101 && q.topic_id <= 168).length;
        const pyqS4Count = pyqSession.questions.filter(q => q.topic_id >= 169 && q.topic_id <= 231).length;
        assert(pyqS1Count === 59 && pyqS2Count === 53 && pyqS3Count === 59 && pyqS4Count === 62, "Test 50: Practice paper section distribution is: 59 Chem/Phys, 53 CARS, 59 Bio/Biochem, 62 Psych/Soc (233 total)");

        // Submit practice paper session
        const pyqSubmit = await mcatPreviousYearService.submitPaperTest(pyqSession.sessionId, studentA, { answers: [] });
        assert(pyqSubmit.status === "COMPLETED" && pyqSubmit.result.totalQuestions === 233, "Test 51: Practice paper graded and completed");

        // -------------------------------------------------------------
        // TEST GROUP 7: STREAKS
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 7: STREAKS ---");
        const streakRecord = await mcatStreakService.recordStreakActivity(studentA, { activityType: "PRACTICE_TEST", questionsAttempted: 30, durationMinutes: 45 });
        assert(streakRecord.success && streakRecord.currentStreak >= 1, "Test 52: Streak recording works");

        const studentStreak = await mcatStreakService.getStreak(studentA);
        assert(studentStreak.currentStreak >= 1, "Test 53: Streak retrieval works");

        // -------------------------------------------------------------
        // TEST GROUP 8: DASHBOARD & LEARNING REPORT
        // -------------------------------------------------------------
        console.log("\n--- TEST GROUP 8: DASHBOARD & LEARNING REPORT ---");
        const summary = await mcatDashboardService.getSummary(studentA);
        assert(summary.completedTests >= 2 && summary.currentStreak >= 1, "Test 54: Dashboard summary returns real KPI metrics");

        const learningReport = await mcatDashboardService.getLearningReport(studentA);
        assert(learningReport.kpi && learningReport.sections.length === 4 && learningReport.tests.length >= 2, "Test 55: Learning report returns KPI cards, 4 section breakdowns, and tests table");

        const reportFilters = await mcatDashboardService.getLearningReportFilters();
        assert(reportFilters.sections.length === 4 && reportFilters.topics.length === 231, "Test 56: Learning report filters return 4 sections & 231 topics");

        console.log("\n==================================================================");
        console.log(`MCAT Test Suite Completed: ${passed} Passed, ${failed} Failed`);
        console.log("==================================================================");

    } catch (err) {
        console.error("Test Suite execution error:", err);
        failed++;
    } finally {
        // Clean up test data
        await ucatConnection.db.collection("mcat-test-sessions").deleteMany({
            student_id: { $in: [studentA, studentB] }
        });
        await ucatConnection.db.collection("mcat-streaks").deleteMany({
            student_id: { $in: [studentA, studentB] }
        });
        await disconnectDatabases();
    }
}

runMcatTestSuite();
