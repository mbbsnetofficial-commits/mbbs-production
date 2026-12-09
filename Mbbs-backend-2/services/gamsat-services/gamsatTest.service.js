"use strict";

const gamsatQuestionRepository = require("../../repositories/gamsat-repositories/gamsatQuestion.repository");
const gamsatTopicRepository = require("../../repositories/gamsat-repositories/gamsatTopic.repository");
const gamsatTestSessionRepository = require("../../repositories/gamsat-repositories/gamsatTestSession.repository");
const gamsatPlatformTestRepository = require("../../repositories/gamsat-repositories/gamsatPlatformTest.repository");
const gamsatStreakRepository = require("../../repositories/gamsat-repositories/gamsatStreak.repository");

class GamsatTestService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Map a topic chapter or question type to GAMSAT Section (1, 2, or 3)
     */
    _resolveSection(topic, questionType) {
        const chapter = topic ? topic.chapter : (questionType || "");
        const norm = chapter.toLowerCase();

        if (norm.includes("written communication")) {
            return { sectionKey: "SECTION_1", sectionName: "Written Communication" };
        }
        if (
            norm.includes("reasoning and critical") ||
            norm.includes("critical reasoning") ||
            norm.includes("ethical") ||
            norm.includes("philosophical") ||
            norm.includes("social") ||
            norm.includes("cultural") ||
            norm.includes("interpretation and perspective") ||
            norm.includes("interpretation")
        ) {
            return { sectionKey: "SECTION_2", sectionName: "Humanities & Social Sciences" };
        }
        return { sectionKey: "SECTION_3", sectionName: "Biological & Physical Sciences" };
    }

    /**
     * Validate and Save Custom Test Configuration
     */
    async saveCustomTest(studentIdentifier, {
        name = "GAMSAT Custom Practice Test",
        sections = [],
        topicIds = [],
        questionCount = 25,
        difficulty = "MIXED",
        durationMinutes = null
    }) {
        const count = Number(questionCount) || 25;
        if (count < 1 || count > 137) {
            throw this._createError("Question count must be between 1 and 137.", 400, "INVALID_QUESTION_COUNT");
        }

        // 1. Validate topic IDs against gamsat-topics
        let targetTopicIds = [];
        if (topicIds && topicIds.length > 0) {
            const validTopics = await gamsatTopicRepository.findTopicsByIds(topicIds);
            if (validTopics.length !== topicIds.length) {
                const foundIds = new Set(validTopics.map(t => t.id));
                const invalidIds = topicIds.filter(id => !foundIds.has(Number(id)));
                throw this._createError(
                    `The following topic IDs are invalid or do not belong to GAMSAT: ${invalidIds.join(", ")}`,
                    400,
                    "INVALID_TOPIC_IDS"
                );
            }
            targetTopicIds = topicIds.map(Number);
        } else if (sections && sections.length > 0) {
            const topics = await Promise.all(sections.map(s => gamsatTopicRepository.findTopicsBySection(s)));
            targetTopicIds = topics.flat().map(t => t.id);
        } else {
            const allTopics = await gamsatTopicRepository.findAllTopics();
            targetTopicIds = allTopics.map(t => t.id);
        }

        // 2. Validate sufficient questions exist
        const availableCount = await gamsatQuestionRepository.countQuestionsByFilter({
            topicIds: targetTopicIds,
            difficulty: difficulty !== "ALL" && difficulty !== "MIXED" ? difficulty : null
        });

        if (availableCount < count) {
            throw this._createError(
                `Requested ${count} questions, but only ${availableCount} matching questions are available in the GAMSAT question bank for the selected criteria.`,
                422,
                "INSUFFICIENT_QUESTIONS"
            );
        }

        const calculatedDuration = durationMinutes || Math.round(count * 1.97);

        return {
            name: name.trim(),
            sections,
            topicIds: targetTopicIds,
            questionCount: count,
            difficulty,
            durationMinutes: calculatedDuration,
            availableQuestions: availableCount
        };
    }

    /**
     * Start a GAMSAT Test Session
     */
    async startTest(studentIdentifier, {
        testType = "CUSTOM_TEST",
        testId = null,
        name = null,
        sections = [],
        topicIds = [],
        questionCount = null,
        difficulty = "MIXED",
        durationMinutes = null
    }) {
        const studentIdStr = String(studentIdentifier);

        let finalTestId = testId ? String(testId).trim() : null;
        let finalTopicIds = topicIds ? topicIds.map(Number) : [];
        let finalSections = sections || [];
        let finalQuestionCount = questionCount ? Number(questionCount) : (testType === "FULL_TEST" ? 137 : 25);
        let finalDurationMinutes = durationMinutes ? Number(durationMinutes) : (finalQuestionCount === 137 ? 270 : Math.round(finalQuestionCount * 1.97));
        let finalTestName = name || (testType === "FULL_TEST" ? "GAMSAT Full Length Mock Exam" : "GAMSAT Practice Test");

        // 1. Check if built-in platform test was requested
        const allBuiltIns = await this.getBuiltInTests();
        const matchedBuiltIn = allBuiltIns.find(b => {
            if (!testId && !name) return false;
            const targetId = String(testId || "").toLowerCase();
            const targetName = String(name || "").toLowerCase();
            const bId = String(b.id || "").toLowerCase();
            const bCode = String(b.code || "").toLowerCase();
            const bName = String(b.name || "").toLowerCase();
            const bTitle = String(b.title || "").toLowerCase();
            const aliases = (b.aliases || []).map(a => String(a).toLowerCase());

            return (
                targetId === bId ||
                targetId === bCode ||
                aliases.includes(targetId) ||
                (targetName && (targetName === bName || targetName === bTitle))
            );
        });

        if (matchedBuiltIn) {
            testType = "BUILT-IN";
            finalTestId = matchedBuiltIn.code || matchedBuiltIn.id;
            finalTestName = matchedBuiltIn.title || matchedBuiltIn.name || name;
            finalQuestionCount = questionCount ? Number(questionCount) : (matchedBuiltIn.total_questions || 137);
            finalDurationMinutes = durationMinutes ? Number(durationMinutes) : (matchedBuiltIn.duration_minutes || 270);
            if (matchedBuiltIn.sections && matchedBuiltIn.sections.length > 0 && (!sections || sections.length === 0)) {
                finalSections = matchedBuiltIn.sections;
            }
            if (matchedBuiltIn.topic_ids && matchedBuiltIn.topic_ids.length > 0 && (!topicIds || topicIds.length === 0)) {
                finalTopicIds = matchedBuiltIn.topic_ids;
            }
        } else if (testType === "PREVIOUS_YEAR" || (testId && (String(testId).toUpperCase().includes("PYQ") || /\b(20\d{2})\b/.test(String(testId))))) {
            // 2. Previous year paper requested
            const gamsatPreviousYearRepository = require("../../repositories/gamsat-repositories/gamsatPreviousYear.repository");
            const pyqPaper = await gamsatPreviousYearRepository.findPaperById(testId || name);
            if (pyqPaper) {
                const gamsatPreviousYearService = require("./gamsatPreviousYear.service");
                return await gamsatPreviousYearService.startPaperTest(pyqPaper, studentIdentifier);
            }
        }

        // Validate topic IDs if specified
        if (finalTopicIds.length > 0) {
            const validTopics = await gamsatTopicRepository.findTopicsByIds(finalTopicIds);
            if (validTopics.length !== finalTopicIds.length) {
                throw this._createError("Invalid or non-GAMSAT topic IDs supplied.", 400, "INVALID_TOPICS");
            }
        }

        // Fetch sample questions from gamsat-questions
        let sampled = await gamsatQuestionRepository.sampleQuestionsForTest({
            topicIds: finalTopicIds.length > 0 ? finalTopicIds : null,
            section: finalSections.length === 1 ? finalSections[0] : null,
            difficulty: difficulty !== "ALL" && difficulty !== "MIXED" ? difficulty : null,
            count: finalQuestionCount
        });

        if (!sampled || sampled.length < finalQuestionCount) {
            if (sampled.length < finalQuestionCount) {
                sampled = await gamsatQuestionRepository.sampleQuestionsForTest({
                    topicIds: finalTopicIds.length > 0 ? finalTopicIds : null,
                    count: finalQuestionCount
                });
            }
            if (sampled.length < finalQuestionCount) {
                throw this._createError(
                    `Insufficient questions available in database (found ${sampled.length}, required ${finalQuestionCount}).`,
                    422,
                    "INSUFFICIENT_QUESTIONS"
                );
            }
        }

        // Resolve topic details for session metadata
        const allTopics = await gamsatTopicRepository.findAllTopics();
        const topicMap = new Map(allTopics.map(t => [t.id, t]));

        const sessionQuestions = sampled.map(q => {
            const topic = topicMap.get(q.topic_id);
            const secInfo = this._resolveSection(topic, q.question_type);
            return {
                id: q.id,
                question_id: q.id,
                question: q.question,
                stimulus: q.stimulus,
                option_a: q.option_a,
                option_b: q.option_b,
                option_c: q.option_c,
                option_d: q.option_d,
                correct_answer: q.correct_answer,
                explanation: q.explanation || "",
                difficulty: q.difficulty || "Medium",
                question_type: q.question_type || "",
                topic_id: q.topic_id,
                topic_name: topic ? topic.name : q.question_type,
                section: secInfo.sectionName
            };
        });

        const sessionId = `GAMSAT-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
        const startedAt = new Date();
        const expiresAt = new Date(startedAt.getTime() + finalDurationMinutes * 60 * 1000);

        const upperType = String(testType || "").trim().toUpperCase();
        const resolvedTestType = matchedBuiltIn
            ? "BUILT-IN"
            : (upperType === "CUSTOM" || upperType === "CUSTOM_TEST" ? "CUSTOM_TEST" : (upperType === "BUILTIN" || upperType === "BUILT_IN" ? "BUILT-IN" : testType));

        const sessionDoc = await gamsatTestSessionRepository.createSession({
            sessionId,
            student_id: studentIdStr,
            userId: studentIdentifier,
            test_type: resolvedTestType,
            test_id: (matchedBuiltIn ? (matchedBuiltIn.code || matchedBuiltIn.id) : testId) || null,
            test_name: finalTestName,
            name: finalTestName,
            sections: finalSections.length > 0 ? finalSections : ["Written Communication", "Humanities & Social Sciences", "Biological & Physical Sciences"],
            topic_ids: finalTopicIds,
            difficulty,
            total_questions: sessionQuestions.length,
            duration_minutes: finalDurationMinutes,
            duration: finalDurationMinutes,
            started_at: startedAt,
            expires_at: expiresAt,
            status: "IN_PROGRESS",
            questions: sessionQuestions,
            answers: []
        });

        // Return student-facing session (correct answers masked)
        const maskedQuestions = sessionQuestions.map((q, idx) => ({
            index: idx,
            questionId: q.id,
            id: q.id,
            question: q.question,
            stimulus: q.stimulus,
            options: {
                A: q.option_a,
                B: q.option_b,
                C: q.option_c,
                D: q.option_d
            },
            option_a: q.option_a,
            option_b: q.option_b,
            option_c: q.option_c,
            option_d: q.option_d,
            difficulty: q.difficulty,
            question_type: q.question_type,
            topic_id: q.topic_id,
            topic_name: q.topic_name,
            section: q.section
        }));

        return {
            sessionId: sessionDoc.sessionId,
            testName: sessionDoc.test_name,
            testType: sessionDoc.test_type,
            totalQuestions: sessionDoc.total_questions,
            durationMinutes: sessionDoc.duration_minutes,
            startedAt: sessionDoc.started_at,
            expiresAt: sessionDoc.expires_at,
            remainingTimeSeconds: Math.floor((expiresAt - Date.now()) / 1000),
            status: "IN_PROGRESS",
            questions: maskedQuestions
        };
    }

    /**
     * Get active session information and masked questions
     */
    async getActiveSession(sessionId, studentIdentifier) {
        const session = await gamsatTestSessionRepository.findSessionByIdAndStudent(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or access denied.", 404, "SESSION_NOT_FOUND");
        }

        const now = new Date();
        const expiresAt = session.expires_at ? new Date(session.expires_at) : null;
        const isExpired = expiresAt && expiresAt < now;
        const remainingTimeSeconds = expiresAt ? Math.max(0, Math.floor((expiresAt - now) / 1000)) : 0;

        const isCompleted = session.status === "COMPLETED" || session.status === "Completed";

        const answerMap = new Map((session.answers || []).map(a => [Number(a.questionId || a.question_id), a]));

        const questions = (session.questions || []).map((q, idx) => {
            const studentAns = answerMap.get(Number(q.id || q.question_id));
            const base = {
                index: idx,
                questionId: q.id,
                id: q.id,
                question: q.question,
                stimulus: q.stimulus,
                options: {
                    A: q.option_a,
                    B: q.option_b,
                    C: q.option_c,
                    D: q.option_d
                },
                option_a: q.option_a,
                option_b: q.option_b,
                option_c: q.option_c,
                option_d: q.option_d,
                difficulty: q.difficulty,
                question_type: q.question_type,
                topic_id: q.topic_id,
                topic_name: q.topic_name,
                section: q.section,
                savedAnswer: studentAns ? studentAns.selected_option || studentAns.answer : null,
                isFlagged: studentAns ? Boolean(studentAns.is_flagged || studentAns.isFlagged) : false,
                timeSpent: studentAns ? studentAns.time_spent || studentAns.timeSpent || 0 : 0
            };

            if (isCompleted) {
                base.correctAnswer = q.correct_answer;
                base.explanation = q.explanation;
                base.isCorrect = studentAns ? Boolean(studentAns.is_correct || studentAns.isCorrect) : false;
            }

            return base;
        });

        let enrichedActiveResult = null;
        if (isCompleted && session.result) {
            const raw = session.result;
            const totalQ = raw.totalQuestions || raw.total_questions || session.total_questions || 137;
            const correctVal = raw.correct !== undefined ? raw.correct : (raw.score !== undefined ? raw.score : (raw.rawScore || 0));
            const wrongVal = raw.wrong !== undefined ? raw.wrong : (raw.incorrect || 0);
            const skippedVal = raw.skipped !== undefined ? raw.skipped : (raw.unanswered !== undefined ? raw.unanswered : Math.max(0, totalQ - (correctVal + wrongVal)));

            enrichedActiveResult = {
                ...raw,
                totalQuestions: totalQ,
                total_questions: totalQ,
                correct: correctVal,
                incorrect: wrongVal,
                wrong: wrongVal,
                unanswered: skippedVal,
                skipped: skippedVal,
                unattempted: skippedVal,
                score: correctVal,
                rawScore: correctVal,
                maximumRawScore: totalQ
            };
        }

        return {
            sessionId: session.sessionId,
            testName: session.test_name,
            testType: session.test_type,
            totalQuestions: session.total_questions,
            durationMinutes: session.duration_minutes,
            currentQuestionIndex: session.current_question_index || 0,
            status: isCompleted ? "COMPLETED" : (isExpired ? "EXPIRED" : "IN_PROGRESS"),
            startedAt: session.started_at,
            expiresAt: session.expires_at,
            submittedAt: session.submitted_at,
            remainingTimeSeconds,
            questions,
            answersCount: (session.answers || []).filter(a => a.selected_option || a.answer).length,
            result: enrichedActiveResult
        };
    }

    /**
     * Autosave question answer in active session
     */
    async autosave(sessionId, studentIdentifier, { questionId, answer, timeSpent = 0, isFlagged = false, currentQuestionIndex = null }) {
        if (!questionId) {
            throw this._createError("questionId is required for autosave.", 400, "MISSING_QUESTION_ID");
        }

        const session = await gamsatTestSessionRepository.findSessionByIdAndStudent(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or access denied.", 404, "SESSION_NOT_FOUND");
        }

        if (session.status === "COMPLETED" || session.status === "Completed") {
            throw this._createError("Cannot modify answers for an already completed test.", 409, "TEST_ALREADY_COMPLETED");
        }

        const qExists = session.questions.some(q => Number(q.id || q.question_id) === Number(questionId));
        if (!qExists) {
            throw this._createError("The specified question does not belong to this test session.", 400, "QUESTION_NOT_IN_SESSION");
        }

        await gamsatTestSessionRepository.updateAutosaveAnswer(sessionId, studentIdentifier, {
            questionId: Number(questionId),
            answer,
            timeSpent: Number(timeSpent) || 0,
            isFlagged: Boolean(isFlagged),
            currentQuestionIndex
        });

        return {
            success: true,
            sessionId,
            questionId: Number(questionId),
            savedAnswer: answer ? String(answer).toUpperCase() : null,
            isFlagged: Boolean(isFlagged),
            timeSpent: Number(timeSpent) || 0,
            savedAt: new Date()
        };
    }

    /**
     * Submit and Grade Test Session
     */
    async submitTest(sessionId, studentIdentifier, { answers = [] } = {}) {
        const session = await gamsatTestSessionRepository.findSessionByIdAndStudent(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or access denied.", 404, "SESSION_NOT_FOUND");
        }

        if (session.status === "COMPLETED" || session.status === "Completed") {
            throw this._createError("This test session has already been submitted and completed.", 409, "DUPLICATE_SUBMISSION");
        }

        // Merge submitted answers with existing autosaved answers
        const answerMap = new Map();
        (session.answers || []).forEach(a => {
            const qId = Number(a.questionId || a.question_id);
            answerMap.set(qId, {
                questionId: qId,
                question_id: qId,
                selected_option: a.selected_option || a.answer,
                answer: a.selected_option || a.answer,
                timeSpent: a.time_spent || a.timeSpent || 0,
                isFlagged: a.is_flagged || a.isFlagged || false
            });
        });

        if (answers && Array.isArray(answers)) {
            answers.forEach(a => {
                const qId = Number(a.questionId || a.question_id);
                const prev = answerMap.get(qId) || {};
                answerMap.set(qId, {
                    questionId: qId,
                    question_id: qId,
                    selected_option: a.selected_option || a.answer || prev.selected_option || prev.answer || null,
                    answer: a.selected_option || a.answer || prev.selected_option || prev.answer || null,
                    timeSpent: a.timeSpent || a.time_spent || prev.timeSpent || 0,
                    isFlagged: a.isFlagged !== undefined ? a.isFlagged : (prev.isFlagged || false)
                });
            });
        }

        // -------------------------------------------------------------
        // SCORING ENGINE: GAMSAT RAW MARKS
        // Correct = +1, Incorrect = 0, Unanswered = 0
        // Raw Score = Total Correct Answers
        // -------------------------------------------------------------
        let totalQuestions = session.questions.length;
        let attempted = 0;
        let correctCount = 0;
        let incorrectCount = 0;
        let unansweredCount = 0;
        let totalTimeSpent = 0;

        // Section Performance Trackers for the 3 GAMSAT Sections
        const s1Tracker = { sectionName: "Written Communication", questionCount: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0, accuracy: 0 };
        const s2Tracker = { sectionName: "Humanities & Social Sciences", questionCount: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0, accuracy: 0 };
        const s3Tracker = { sectionName: "Biological & Physical Sciences", questionCount: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0, accuracy: 0 };

        const topicMap = new Map();

        const gradedAnswers = session.questions.map(q => {
            const qId = Number(q.id || q.question_id);
            const userAnsObj = answerMap.get(qId);
            const selected = userAnsObj ? (userAnsObj.selected_option || userAnsObj.answer) : null;
            const timeSpent = userAnsObj ? (userAnsObj.timeSpent || 0) : 0;
            const isFlagged = userAnsObj ? Boolean(userAnsObj.isFlagged) : false;

            totalTimeSpent += timeSpent;

            const isAnswered = selected !== null && selected !== undefined && String(selected).trim() !== "";
            const isCorrect = isAnswered && String(selected).toUpperCase() === String(q.correct_answer).toUpperCase();

            // Track sections
            const secInfo = this._resolveSection(null, q.section || q.question_type);
            let secTracker = s3Tracker;
            if (secInfo.sectionKey === "SECTION_1") secTracker = s1Tracker;
            else if (secInfo.sectionKey === "SECTION_2") secTracker = s2Tracker;

            secTracker.questionCount += 1;

            // Track topics
            const topId = q.topic_id || 0;
            if (!topicMap.has(topId)) {
                topicMap.set(topId, {
                    topic_id: topId,
                    topic: q.topic_name || q.question_type || `Topic ${topId}`,
                    topic_name: q.topic_name || q.question_type || `Topic ${topId}`,
                    section: secInfo.sectionName,
                    questionCount: 0,
                    attempted: 0,
                    correct: 0,
                    incorrect: 0,
                    unanswered: 0,
                    rawScore: 0,
                    accuracy: 0
                });
            }
            const topTracker = topicMap.get(topId);
            topTracker.questionCount += 1;

            if (isAnswered) {
                attempted += 1;
                secTracker.attempted += 1;
                topTracker.attempted += 1;

                if (isCorrect) {
                    correctCount += 1;
                    secTracker.correct += 1;
                    secTracker.rawScore += 1;
                    topTracker.correct += 1;
                    topTracker.rawScore += 1;
                } else {
                    incorrectCount += 1;
                    secTracker.incorrect += 1;
                    topTracker.incorrect += 1;
                }
            } else {
                unansweredCount += 1;
                secTracker.unanswered += 1;
                topTracker.unanswered += 1;
            }

            return {
                questionId: qId,
                question_id: qId,
                selected_option: selected ? String(selected).toUpperCase() : null,
                answer: selected ? String(selected).toUpperCase() : null,
                is_correct: isCorrect,
                isCorrect: isCorrect,
                is_flagged: isFlagged,
                isFlagged: isFlagged,
                time_spent: timeSpent,
                timeSpent: timeSpent
            };
        });

        // Compute accuracies
        const overallAccuracy = attempted > 0 ? Math.round((correctCount / attempted) * 1000) / 10 : 0;

        [s1Tracker, s2Tracker, s3Tracker].forEach(sec => {
            sec.accuracy = sec.attempted > 0 ? Math.round((sec.correct / sec.attempted) * 1000) / 10 : 0;
        });

        const topicPerformance = Array.from(topicMap.values()).map(t => {
            t.accuracy = t.attempted > 0 ? Math.round((t.correct / t.attempted) * 1000) / 10 : 0;
            return t;
        });

        const avgTimePerQuestion = totalQuestions > 0 ? Math.round(totalTimeSpent / totalQuestions) : 0;

        const resultData = {
            totalQuestions,
            total_questions: totalQuestions,
            attempted,
            correct: correctCount,
            incorrect: incorrectCount,
            wrong: incorrectCount,
            unanswered: unansweredCount,
            skipped: unansweredCount,
            unattempted: unansweredCount,
            score: correctCount,
            rawScore: correctCount,
            maximumRawScore: totalQuestions,
            accuracy: overallAccuracy,
            timeSpent: totalTimeSpent,
            averageTimePerQuestion: avgTimePerQuestion,
            status: "COMPLETED",
            section1_performance: s1Tracker,
            section2_performance: s2Tracker,
            section3_performance: s3Tracker,
            section_breakdown: [
                { section: "SECTION_1", ...s1Tracker },
                { section: "SECTION_2", ...s2Tracker },
                { section: "SECTION_3", ...s3Tracker }
            ],
            topic_performance: topicPerformance
        };

        const submittedAt = new Date();
        await gamsatTestSessionRepository.completeSession(sessionId, studentIdentifier, {
            result: resultData,
            answers: gradedAnswers,
            submittedAt
        });

        // Record streak
        const streakRecord = await gamsatStreakRepository.recordActivity(studentIdentifier, {
            activityType: session.test_type === "PREVIOUS_YEAR" ? "PREVIOUS_YEAR_TEST" : "PRACTICE_TEST",
            questionsAttempted: attempted,
            durationMinutes: Math.ceil(totalTimeSpent / 60)
        });

        return {
            sessionId,
            testName: session.test_name,
            testType: session.test_type,
            status: "COMPLETED",
            submittedAt,
            result: resultData,
            streak: {
                currentStreak: streakRecord.currentStreak,
                longestStreak: streakRecord.longestStreak
            }
        };
    }

    /**
     * Get detailed result of completed test session
     */
    async getTestResult(sessionId, studentIdentifier) {
        const session = await gamsatTestSessionRepository.findSessionByIdAndStudent(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or access denied.", 404, "SESSION_NOT_FOUND");
        }

        if (session.status !== "COMPLETED" && session.status !== "Completed") {
            throw this._createError("Test result is not yet available because the test is still in progress.", 400, "TEST_NOT_COMPLETED");
        }

        const answerMap = new Map((session.answers || []).map(a => [Number(a.questionId || a.question_id), a]));

        const questionsReview = (session.questions || []).map((q, idx) => {
            const studentAns = answerMap.get(Number(q.id || q.question_id));
            const selected = studentAns ? (studentAns.selected_option || studentAns.answer || null) : null;
            const isAnswered = selected !== null && selected !== undefined && String(selected).trim() !== "";
            const isCorrect = isAnswered && String(selected).toUpperCase() === String(q.correct_answer).toUpperCase();
            const timeSpent = studentAns ? (studentAns.time_spent || studentAns.timeSpent || 0) : 0;
            const isFlagged = studentAns ? Boolean(studentAns.is_flagged || studentAns.isFlagged) : false;

            return {
                index: idx,
                questionId: q.id,
                id: q.id,
                question: q.question,
                stimulus: q.stimulus,
                options: {
                    A: q.option_a,
                    B: q.option_b,
                    C: q.option_c,
                    D: q.option_d
                },
                option_a: q.option_a,
                option_b: q.option_b,
                option_c: q.option_c,
                option_d: q.option_d,
                selectedAnswer: selected,
                selected_answer: selected,
                selectedOption: selected,
                selected_option: selected,
                userAnswer: selected,
                user_answer: selected,
                userSelectedAnswer: selected,
                user_selected_answer: selected,
                answer: selected,
                correctAnswer: q.correct_answer,
                correct_answer: q.correct_answer,
                isCorrect,
                is_correct: isCorrect,
                isAttempted: isAnswered,
                is_attempted: isAnswered,
                isSkipped: !isAnswered,
                is_skipped: !isAnswered,
                isUnanswered: !isAnswered,
                is_unanswered: !isAnswered,
                status: !isAnswered ? "SKIPPED" : (isCorrect ? "CORRECT" : "WRONG"),
                questionStatus: !isAnswered ? "SKIPPED" : (isCorrect ? "CORRECT" : "WRONG"),
                isFlagged,
                is_flagged: isFlagged,
                timeSpent,
                time_spent: timeSpent,
                explanation: q.explanation || "",
                difficulty: q.difficulty,
                question_type: q.question_type,
                topic_id: q.topic_id,
                topic_name: q.topic_name,
                section: q.section
            };
        });

        const rawResult = session.result || {};
        const totalQ = rawResult.totalQuestions || rawResult.total_questions || (session.questions ? session.questions.length : 137);
        const correctVal = rawResult.correct !== undefined ? rawResult.correct : (rawResult.score !== undefined ? rawResult.score : (rawResult.rawScore || 0));
        const wrongVal = rawResult.wrong !== undefined ? rawResult.wrong : (rawResult.incorrect !== undefined ? rawResult.incorrect : 0);
        const skippedVal = rawResult.skipped !== undefined ? rawResult.skipped : (rawResult.unanswered !== undefined ? rawResult.unanswered : Math.max(0, totalQ - (correctVal + wrongVal)));
        const attemptedVal = rawResult.attempted !== undefined ? rawResult.attempted : (correctVal + wrongVal);

        const enrichedResult = {
            ...rawResult,
            totalQuestions: totalQ,
            total_questions: totalQ,
            attempted: attemptedVal,
            attemptedCount: attemptedVal,
            attempted_count: attemptedVal,
            correct: correctVal,
            correctCount: correctVal,
            correct_count: correctVal,
            incorrect: wrongVal,
            incorrectCount: wrongVal,
            incorrect_count: wrongVal,
            wrong: wrongVal,
            wrongCount: wrongVal,
            wrong_count: wrongVal,
            unanswered: skippedVal,
            unansweredCount: skippedVal,
            unanswered_count: skippedVal,
            skipped: skippedVal,
            skippedCount: skippedVal,
            skipped_count: skippedVal,
            unattempted: skippedVal,
            unattemptedCount: skippedVal,
            unattempted_count: skippedVal,
            score: correctVal,
            rawScore: correctVal,
            maximumRawScore: totalQ
        };

        return {
            sessionId: session.sessionId,
            testName: session.test_name,
            testType: session.test_type,
            startedAt: session.started_at,
            submittedAt: session.submitted_at,
            result: enrichedResult,
            questions: questionsReview
        };
    }

    /**
     * Get student test history
     */
    async getTestHistory(studentIdentifier, { status = null, testType = null, page = 1, limit = 100, startDate = null, endDate = null } = {}) {
        return await gamsatTestSessionRepository.findStudentHistory(studentIdentifier, {
            status,
            testType,
            page: Math.max(1, parseInt(page, 10) || 1),
            limit: Math.min(200, Math.max(1, parseInt(limit, 10) || 100)),
            startDate,
            endDate
        });
    }

    /**
     * Get platform built-in tests with optional student attempt data
     */
    async getBuiltInTests(studentIdentifier = null) {
        const [tests, studentSessions] = await Promise.all([
            gamsatPlatformTestRepository.findAllPlatformTests(),
            studentIdentifier ? gamsatTestSessionRepository.findAllStudentSessions(studentIdentifier) : Promise.resolve([])
        ]);



        const canonicalBuiltIns = [
            {
                id: "gamsat-mock-1",
                code: "GM-GAMSAT_MOCK_1",
                aliases: ["gamsat-mock-1", "GM-GAMSAT_MOCK_1", "GAMSAT_MOCK_1", "gamsat_mock_1", "gamsat-full-mock"],
                title: "GAMSAT Full Mock Exam (Comprehensive)",
                name: "GAMSAT Full Mock Exam (Comprehensive)",
                description: "Full-length 137-question timed test covering Section I (Written Communication), Section II (Humanities & Social Sciences), and Section III (Biological & Physical Sciences).",
                test_type: "FULL_TEST",
                type: "BUILT-IN",
                sections: ["Written Communication", "Humanities & Social Sciences", "Biological & Physical Sciences"],
                total_questions: 137,
                duration_minutes: 270,
                difficulty: "MIXED",
                level: "MIXED"
            },
            {
                id: "gamsat-section1-mock",
                code: "GM-GAMSAT_SECTION1_MOCK",
                aliases: ["gamsat-section1-mock", "GM-GAMSAT_SECTION1_MOCK", "GAMSAT_SECTION1_MOCK", "section1-mock"],
                title: "Section I Practice Test: Written Communication",
                name: "Section I Practice Test: Written Communication",
                description: "50-question focused practice test on essay idea generation, argument synthesis, and task interpretation.",
                test_type: "SECTIONAL_TEST",
                type: "BUILT-IN",
                sections: ["Written Communication"],
                total_questions: 50,
                duration_minutes: 100,
                difficulty: "Medium",
                level: "Medium"
            },
            {
                id: "gamsat-section2-mock",
                code: "GM-GAMSAT_SECTION2_MOCK",
                aliases: ["gamsat-section2-mock", "GM-GAMSAT_SECTION2_MOCK", "GAMSAT_SECTION2_MOCK", "section2-mock"],
                title: "Section II Practice Test: Humanities & Social Sciences",
                name: "Section II Practice Test: Humanities & Social Sciences",
                description: "50-question test evaluating socio-cultural perspectives, philosophical reasoning, and ethical argumentation.",
                test_type: "SECTIONAL_TEST",
                type: "BUILT-IN",
                sections: ["Humanities & Social Sciences"],
                total_questions: 50,
                duration_minutes: 100,
                difficulty: "Medium",
                level: "Medium"
            },
            {
                id: "gamsat-section3-mock",
                code: "GM-GAMSAT_SECTION3_MOCK",
                aliases: ["gamsat-section3-mock", "GM-GAMSAT_SECTION3_MOCK", "GAMSAT_SECTION3_MOCK", "section3-mock"],
                title: "Section III Practice Test: Biological & Physical Sciences",
                name: "Section III Practice Test: Biological & Physical Sciences",
                description: "75-question intensive science problem solving covering Biology, Chemistry, Physics, and Quantitative reasoning.",
                test_type: "SECTIONAL_TEST",
                type: "BUILT-IN",
                sections: ["Biological & Physical Sciences"],
                total_questions: 75,
                duration_minutes: 150,
                difficulty: "Hard",
                level: "Hard"
            }
        ];

        const baseTests = (tests && tests.length > 0) ? tests : canonicalBuiltIns;

        return baseTests.map(t => {
            const testAliases = (t.aliases || []).map(a => a.toLowerCase());
            if (t.id) testAliases.push(String(t.id).toLowerCase());
            if (t.code) testAliases.push(String(t.code).toLowerCase());
            if (t._id) testAliases.push(String(t._id).toLowerCase());
            const tTitle = String(t.title || "").toLowerCase();
            const tName = String(t.name || "").toLowerCase();

            const matchingSessions = studentSessions.filter(s => {
                const sId = String(s.test_id || "").toLowerCase();
                const sName = String(s.test_name || s.name || "").toLowerCase();
                const sType = String(s.test_type || "").toLowerCase();

                // Match by canonical built-in test IDs stored on the session
                const builtinIdMatch = sId && testAliases.includes(sId);

                // Match by test name (exact or partial)
                const nameMatch =
                    (tTitle && (sName === tTitle || sName.includes(tTitle) || tTitle.includes(sName))) ||
                    (tName  && (sName === tName  || sName.includes(tName)  || tName.includes(sName)));

                // Match by code embedded in session ID or name
                const codeMatch =
                    (t.id   && sName.includes(String(t.id).toLowerCase())) ||
                    (t.code && sName.includes(String(t.code).toLowerCase()));

                // Match by section-specific keywords (catches sessions named "GAMSAT Practice Test"
                // that were launched from a built-in section test)
                const sectionKeywordMatch =
                    (t.id === "gamsat-mock-1"      && (sName.includes("full mock") || sName.includes("mock exam"))) ||
                    (t.id === "gamsat-section1-mock" && (sName.includes("section i") || sName.includes("section 1") || sName.includes("written communication"))) ||
                    (t.id === "gamsat-section2-mock" && (sName.includes("section ii") || sName.includes("section 2") || sName.includes("humanities"))) ||
                    (t.id === "gamsat-section3-mock" && (sName.includes("section iii") || sName.includes("section 3") || sName.includes("biological")));

                // NEW: Match by test_id against canonical built-in IDs (catches sessions where
                // test_id was set to the built-in ID even if the session name is generic)
                const testIdMatch = sId && (
                    (t.id === "gamsat-mock-1"       && (sId.includes("gamsat_mock_1") || sId.includes("gamsat-mock-1") || sId.includes("gamsatmock1"))) ||
                    (t.id === "gamsat-section1-mock" && (sId.includes("section1_mock") || sId.includes("section1-mock") || sId.includes("gamsat_section1"))) ||
                    (t.id === "gamsat-section2-mock" && (sId.includes("section2_mock") || sId.includes("section2-mock") || sId.includes("gamsat_section2"))) ||
                    (t.id === "gamsat-section3-mock" && (sId.includes("section3_mock") || sId.includes("section3-mock") || sId.includes("gamsat_section3")))
                );

                return builtinIdMatch || nameMatch || codeMatch || sectionKeywordMatch || testIdMatch;
            });

            const completedSession = matchingSessions.find(s => s.status === "COMPLETED" || s.status === "Completed") || null;
            const inProgressSession = matchingSessions.find(s => s.status === "IN_PROGRESS" || s.status === "In Progress") || null;

            const isCompleted = Boolean(completedSession);
            const isInProgress = Boolean(inProgressSession && !completedSession);
            const activeSession = inProgressSession || completedSession || matchingSessions[0] || null;

            const maxQ = t.total_questions || 137;
            const rawScore = isCompleted && completedSession?.result ? completedSession.result.rawScore : null;
            const scoreDisplay = isCompleted ? `${rawScore !== null ? rawScore : 0} / ${maxQ}` : "--";
            const accuracyDisplay = isCompleted && completedSession?.result ? `${completedSession.result.accuracy}%` : "--";
            const timeSpentSec = completedSession?.result ? completedSession.result.timeSpent : (inProgressSession?.result?.timeSpent || 0);

            let action = "START";
            let actionLabel = "Start Test";
            if (isInProgress) {
                action = "CONTINUE";
                actionLabel = "Continue";
            } else if (isCompleted) {
                action = "RETEST";
                actionLabel = "Retest";
            }

            return {
                ...t,
                code: t.code || `GM-${String(t.id || "TEST").toUpperCase().replace(/-/g, "_")}`,
                status: isCompleted ? "COMPLETED" : (isInProgress ? "IN_PROGRESS" : "NOT_STARTED"),
                statusLabel: isCompleted ? "Completed" : (isInProgress ? "In Progress" : "Not Started"),
                isCompleted,
                progress: isCompleted ? 100 : (isInProgress ? 50 : 0),
                score: scoreDisplay,
                rawScore,
                accuracy: accuracyDisplay,
                timeSpent: timeSpentSec,
                timeSpentFormatted: `${Math.floor(timeSpentSec / 60)}m ${timeSpentSec % 60}s`,
                action,
                actionLabel,
                canReview: isCompleted,
                canRetest: true,
                latestSessionId: (completedSession || inProgressSession || activeSession)?.sessionId || null,
                attemptsCount: matchingSessions.length,
                dateModified: (completedSession || inProgressSession || activeSession)?.submitted_at || (completedSession || inProgressSession || activeSession)?.started_at || null
            };
        });
    }
}

module.exports = new GamsatTestService();
