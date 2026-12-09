"use strict";

const isatQuestionRepository = require("../../repositories/isat-repositories/isatQuestion.repository");
const isatTopicRepository = require("../../repositories/isat-repositories/isatTopic.repository");
const isatTestSessionRepository = require("../../repositories/isat-repositories/isatTestSession.repository");
const isatPlatformTestRepository = require("../../repositories/isat-repositories/isatPlatformTest.repository");
const isatStreakRepository = require("../../repositories/isat-repositories/isatStreak.repository");

class IsatTestService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Validate and Save / Create Custom Test Configuration
     */
    async saveCustomTest(studentIdentifier, {
        name = "ISAT Custom Practice Test",
        sections = [],
        topicIds = [],
        questionCount = 20,
        difficulty = "MIXED",
        durationMinutes = null
    }) {
        const count = Number(questionCount) || 20;
        if (count < 1 || count > 100) {
            throw this._createError("Question count must be between 1 and 100.", 400, "INVALID_QUESTION_COUNT");
        }

        // 1. Validate topic IDs against isat-topics
        let targetTopicIds = [];
        if (topicIds && topicIds.length > 0) {
            const validTopics = await isatTopicRepository.findTopicsByIds(topicIds);
            if (validTopics.length !== topicIds.length) {
                const foundIds = new Set(validTopics.map(t => t.id));
                const invalidIds = topicIds.filter(id => !foundIds.has(Number(id)));
                throw this._createError(
                    `The following topic IDs are invalid or do not belong to ISAT: ${invalidIds.join(", ")}`,
                    400,
                    "INVALID_TOPIC_IDS"
                );
            }
            targetTopicIds = topicIds.map(Number);
        } else if (sections && sections.length > 0) {
            const topics = await Promise.all(sections.map(s => isatTopicRepository.findTopicsBySection(s)));
            targetTopicIds = topics.flat().map(t => t.id);
        } else {
            const allTopics = await isatTopicRepository.findAllTopics();
            targetTopicIds = allTopics.map(t => t.id);
        }

        // 2. Validate that sufficient questions exist for the criteria
        const availableCount = await isatQuestionRepository.countQuestionsByFilter({
            topicIds: targetTopicIds,
            difficulty: difficulty !== "ALL" && difficulty !== "MIXED" ? difficulty : null
        });

        if (availableCount < count) {
            throw this._createError(
                `Requested ${count} questions, but only ${availableCount} matching questions are available in the question bank for the selected criteria.`,
                422,
                "INSUFFICIENT_QUESTIONS"
            );
        }

        const calculatedDuration = durationMinutes || Math.round(count * 1.8); // standard ~1.8 min per question (100 Qs = 180 min)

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
     * Start an ISAT Test Session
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

        let finalTopicIds = topicIds ? topicIds.map(Number) : [];
        let finalSections = sections || [];
        let finalQuestionCount = questionCount ? Number(questionCount) : (testType === "FULL_TEST" ? 100 : 20);
        let finalDurationMinutes = durationMinutes ? Number(durationMinutes) : (finalQuestionCount === 100 ? 180 : Math.round(finalQuestionCount * 1.8));
        let finalTestName = name || (testType === "FULL_TEST" ? "ISAT Full Length Practice Test" : "ISAT Practice Test");

        // If previous year paper requested
        if (testType === "PREVIOUS_YEAR" || testId) {
            const isatPreviousYearRepository = require("../../repositories/isat-repositories/isatPreviousYear.repository");
            const pyqPaper = await isatPreviousYearRepository.findPaperById(testId || name);
            if (pyqPaper) {
                const isatPreviousYearService = require("./isatPreviousYear.service");
                return await isatPreviousYearService.startPaperTest(pyqPaper, studentIdentifier);
            }
        }

        // If built-in platform test was requested
        if (testId) {
            const allBuiltIns = await this.getBuiltInTests();
            const builtIn = allBuiltIns.find(t => String(t.id) === String(testId) || String(t._id) === String(testId));
            if (builtIn) {
                finalTestName = name || builtIn.title || builtIn.name || finalTestName;
                finalQuestionCount = questionCount ? Number(questionCount) : (builtIn.total_questions || finalQuestionCount);
                finalDurationMinutes = durationMinutes ? Number(durationMinutes) : (builtIn.duration_minutes || finalDurationMinutes);
                if (builtIn.topic_ids && builtIn.topic_ids.length > 0 && (!topicIds || topicIds.length === 0)) {
                    finalTopicIds = builtIn.topic_ids;
                }
                if (builtIn.sections && builtIn.sections.length > 0 && (!sections || sections.length === 0)) {
                    finalSections = builtIn.sections;
                }
                if (!testType || testType === "CUSTOM_TEST") {
                    testType = builtIn.test_type;
                }
            }
        }

        // Validate topic IDs if specified
        if (finalTopicIds.length > 0) {
            const validTopics = await isatTopicRepository.findTopicsByIds(finalTopicIds);
            if (validTopics.length !== finalTopicIds.length) {
                throw this._createError("Invalid or non-ISAT topic IDs supplied.", 400, "INVALID_TOPICS");
            }
        }

        // Fetch sample questions from isat-questions
        let sampled = await isatQuestionRepository.sampleQuestionsForTest({
            topicIds: finalTopicIds.length > 0 ? finalTopicIds : null,
            section: finalSections.length === 1 ? finalSections[0] : null,
            difficulty: difficulty !== "ALL" && difficulty !== "MIXED" ? difficulty : null,
            count: finalQuestionCount
        });

        if (!sampled || sampled.length < finalQuestionCount) {
            // Fallback: relax difficulty if not enough in specific difficulty
            if (sampled.length < finalQuestionCount) {
                sampled = await isatQuestionRepository.sampleQuestionsForTest({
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

        // Fetch all topic metadata for embedding
        const allTopics = await isatTopicRepository.findAllTopics();
        const topicMap = new Map(allTopics.map(t => [t.id, t]));

        // Snapshot question set with fixed ordering
        const sessionQuestions = sampled.slice(0, finalQuestionCount).map(q => {
            const topic = topicMap.get(q.topic_id);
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
                section: topic ? topic.chapter : (q.topic_id <= 2012 ? "Critical Reasoning" : "Quantitative Reasoning")
            };
        });

        const sessionId = `ISAT-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
        const startedAt = new Date();
        const expiresAt = new Date(startedAt.getTime() + finalDurationMinutes * 60 * 1000);

        const sessionDoc = await isatTestSessionRepository.createSession({
            sessionId,
            student_id: studentIdStr,
            userId: studentIdentifier,
            test_type: testType,
            test_id: testId,
            test_name: finalTestName,
            name: finalTestName,
            sections: finalSections,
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
        const session = await isatTestSessionRepository.findSessionByIdAndStudent(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or access denied.", 404, "SESSION_NOT_FOUND");
        }

        const now = new Date();
        const expiresAt = session.expires_at ? new Date(session.expires_at) : null;
        const isExpired = expiresAt && expiresAt < now;
        const remainingTimeSeconds = expiresAt ? Math.max(0, Math.floor((expiresAt - now) / 1000)) : 0;

        const isCompleted = session.status === "COMPLETED" || session.status === "Completed";

        // Map answers for quick lookup
        const answerMap = new Map((session.answers || []).map(a => [Number(a.questionId || a.question_id), a]));

        // Mask or expose correct answers based on completion status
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
            result: isCompleted ? session.result : null
        };
    }

    /**
     * Autosave question answer in active session
     */
    async autosave(sessionId, studentIdentifier, { questionId, answer, timeSpent = 0, isFlagged = false, currentQuestionIndex = null }) {
        if (!questionId) {
            throw this._createError("questionId is required for autosave.", 400, "MISSING_QUESTION_ID");
        }

        const session = await isatTestSessionRepository.findSessionByIdAndStudent(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or access denied.", 404, "SESSION_NOT_FOUND");
        }

        if (session.status === "COMPLETED" || session.status === "Completed") {
            throw this._createError("Cannot modify answers for an already completed test.", 409, "TEST_ALREADY_COMPLETED");
        }

        // Verify question exists in this session
        const qExists = session.questions.some(q => Number(q.id || q.question_id) === Number(questionId));
        if (!qExists) {
            throw this._createError("The specified question does not belong to this test session.", 400, "QUESTION_NOT_IN_SESSION");
        }

        const updated = await isatTestSessionRepository.updateAutosaveAnswer(sessionId, studentIdentifier, {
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
        const session = await isatTestSessionRepository.findSessionByIdAndStudent(sessionId, studentIdentifier);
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
        // SCORING ENGINE: ISAT RAW MARKS (No Negative Marking)
        // Correct = +1, Incorrect = 0, Unanswered = 0
        // Raw Score = Total Correct Answers
        // -------------------------------------------------------------
        let totalQuestions = session.questions.length;
        let attempted = 0;
        let correctCount = 0;
        let incorrectCount = 0;
        let unansweredCount = 0;
        let totalTimeSpent = 0;

        // Section Breakdown trackers
        const crTracker = { questionCount: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0, accuracy: 0 };
        const qrTracker = { questionCount: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0, accuracy: 0 };
        
        // Topic Breakdown tracker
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

            const sectionName = q.section || (q.topic_id <= 2012 ? "Critical Reasoning" : "Quantitative Reasoning");
            const isCR = sectionName.toLowerCase().includes("critical");

            // Update Section Tracker
            const secTracker = isCR ? crTracker : qrTracker;
            secTracker.questionCount += 1;

            // Update Topic Tracker
            const topId = q.topic_id || 0;
            if (!topicMap.has(topId)) {
                topicMap.set(topId, {
                    topic_id: topId,
                    topic: q.topic_name || q.question_type || `Topic ${topId}`,
                    topic_name: q.topic_name || q.question_type || `Topic ${topId}`,
                    section: sectionName,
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

        // Compute Accuracies
        const overallAccuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;
        crTracker.accuracy = crTracker.questionCount > 0 ? Math.round((crTracker.correct / crTracker.questionCount) * 1000) / 10 : 0;
        qrTracker.accuracy = qrTracker.questionCount > 0 ? Math.round((qrTracker.correct / qrTracker.questionCount) * 1000) / 10 : 0;

        const topicPerformance = Array.from(topicMap.values()).map(t => ({
            ...t,
            accuracy: t.questionCount > 0 ? Math.round((t.correct / t.questionCount) * 1000) / 10 : 0
        }));

        const submittedAt = new Date();
        const avgTime = totalQuestions > 0 ? Math.round(totalTimeSpent / totalQuestions) : 0;

        const resultObj = {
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
            averageTimePerQuestion: avgTime,
            status: "COMPLETED",
            cr_performance: crTracker,
            qr_performance: qrTracker,
            topic_performance: topicPerformance
        };

        const updatedSession = await isatTestSessionRepository.submitSession(sessionId, studentIdentifier, {
            answers: gradedAnswers,
            result: resultObj,
            submittedAt
        });

        // Automatically record streak activity
        await isatStreakRepository.recordActivity(studentIdentifier, {
            activityType: "PRACTICE_TEST"
        });

        return {
            sessionId,
            status: "COMPLETED",
            submittedAt,
            result: resultObj
        };
    }

    /**
     * Get detailed result and question review for completed session
     */
    async getTestResult(sessionId, studentIdentifier) {
        const session = await isatTestSessionRepository.findSessionByIdAndStudent(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or access denied.", 404, "SESSION_NOT_FOUND");
        }

        if (session.status !== "COMPLETED" && session.status !== "Completed") {
            throw this._createError("Test result is available only after completion.", 400, "TEST_NOT_COMPLETED");
        }

        const answerMap = new Map((session.answers || []).map(a => [Number(a.questionId || a.question_id), a]));

        const questionReview = (session.questions || []).map((q, idx) => {
            const ans = answerMap.get(Number(q.id || q.question_id));
            const selected = ans ? (ans.selected_option || ans.answer || null) : null;
            const isAnswered = selected !== null && selected !== undefined && String(selected).trim() !== "";
            const isCorrect = isAnswered && String(selected).toUpperCase() === String(q.correct_answer).toUpperCase();
            const timeSpent = ans ? (ans.time_spent || ans.timeSpent || 0) : 0;
            const isFlagged = ans ? Boolean(ans.is_flagged || ans.isFlagged) : false;

            return {
                index: idx,
                questionId: q.id,
                id: q.id,
                stimulus: q.stimulus,
                question: q.question,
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
                studentAnswer: selected,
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
                explanation: q.explanation,
                section: q.section,
                topic: q.topic_name,
                topic_id: q.topic_id,
                topic_name: q.topic_name,
                difficulty: q.difficulty,
                timeSpent,
                time_spent: timeSpent
            };
        });

        const rawResult = session.result || {};
        const totalQ = rawResult.totalQuestions || rawResult.total_questions || (session.questions ? session.questions.length : 100);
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
            status: session.status,
            startedAt: session.started_at,
            submittedAt: session.submitted_at,
            result: enrichedResult,
            overall: enrichedResult,
            cr: enrichedResult.cr_performance,
            qr: enrichedResult.qr_performance,
            topicPerformance: enrichedResult.topic_performance,
            questions: questionReview
        };
    }

    /**
     * Get test attempt history
     */
    async getTestHistory(studentIdentifier, filters = {}) {
        return await isatTestSessionRepository.findStudentHistory(studentIdentifier, filters);
    }

    /**
     * Get built-in tests list (Full Mocks, Sectional, 24 Topic-Wise Tests & Sprints)
     */
    async getBuiltInTests() {
        const customBuiltIns = await isatPlatformTestRepository.findAllBuiltInTests();
        if (customBuiltIns && customBuiltIns.length > 0) {
            return customBuiltIns;
        }

        const allTopics = await isatTopicRepository.findAllTopics();

        const tests = [
            // 1. Full Length Mock Tests (3 tests)
            {
                id: 1,
                title: "ISAT Full Length Mock Test 1",
                name: "ISAT Full Length Mock Test 1",
                test_type: "FULL_TEST",
                category: "FULL_MOCK",
                description: "Official 100-question timed mock test simulating the real ISAT test across Critical & Quantitative Reasoning.",
                sections: ["Critical Reasoning", "Quantitative Reasoning"],
                total_questions: 100,
                duration_minutes: 180,
                difficulty: "MIXED",
                is_active: true
            },
            {
                id: 2,
                title: "ISAT Full Length Mock Test 2",
                name: "ISAT Full Length Mock Test 2",
                test_type: "FULL_TEST",
                category: "FULL_MOCK",
                description: "Comprehensive 100-question mock test with advanced balanced reasoning questions.",
                sections: ["Critical Reasoning", "Quantitative Reasoning"],
                total_questions: 100,
                duration_minutes: 180,
                difficulty: "MIXED",
                is_active: true
            },
            {
                id: 3,
                title: "ISAT Full Length Mock Test 3",
                name: "ISAT Full Length Mock Test 3",
                test_type: "FULL_TEST",
                category: "FULL_MOCK",
                description: "High-yield 100-question mock test for final pre-exam readiness and timing practice.",
                sections: ["Critical Reasoning", "Quantitative Reasoning"],
                total_questions: 100,
                duration_minutes: 180,
                difficulty: "MIXED",
                is_active: true
            },

            // 2. Sectional Mastery Tests (2 tests)
            {
                id: 11,
                title: "Critical Reasoning Intensive Test",
                name: "Critical Reasoning Intensive Test",
                test_type: "SECTIONAL_TEST",
                category: "SECTIONAL",
                description: "50 questions dedicated to argument analysis, unstated assumptions, logical deductions, and evaluating evidence.",
                sections: ["Critical Reasoning"],
                total_questions: 50,
                duration_minutes: 90,
                difficulty: "MIXED",
                is_active: true
            },
            {
                id: 12,
                title: "Quantitative Reasoning Intensive Test",
                name: "Quantitative Reasoning Intensive Test",
                test_type: "SECTIONAL_TEST",
                category: "SECTIONAL",
                description: "50 questions dedicated to mathematical reasoning, data interpretation, probability, statistics, and graphs.",
                sections: ["Quantitative Reasoning"],
                total_questions: 50,
                duration_minutes: 90,
                difficulty: "MIXED",
                is_active: true
            },

            // 3. Quick Sprints (2 tests)
            {
                id: 21,
                title: "ISAT Quick 20 Mixed Practice",
                name: "ISAT Quick 20 Mixed Practice",
                test_type: "PRACTICE_TEST",
                category: "SPRINT",
                description: "Fast 20-question mixed test for daily speed and reasoning practice.",
                sections: ["Critical Reasoning", "Quantitative Reasoning"],
                total_questions: 20,
                duration_minutes: 36,
                difficulty: "MIXED",
                is_active: true
            },
            {
                id: 22,
                title: "ISAT 10-Minute Diagnostic Sprint",
                name: "ISAT 10-Minute Diagnostic Sprint",
                test_type: "PRACTICE_TEST",
                category: "SPRINT",
                description: "Quick 10-question sprint drill for rapid reasoning warm-up.",
                sections: ["Critical Reasoning", "Quantitative Reasoning"],
                total_questions: 10,
                duration_minutes: 18,
                difficulty: "MIXED",
                is_active: true
            }
        ];

        // 4. Dedicated Topic Focus Tests (24 Tests - 1 for each topic in database)
        allTopics.forEach(topic => {
            tests.push({
                id: 1000 + Number(topic.id),
                title: `${topic.name} Focus Practice Test`,
                name: `${topic.name} Focus Practice Test`,
                test_type: "TOPIC_TEST",
                category: "TOPIC_FOCUS",
                description: `Dedicated 20-question practice test targeting ${topic.name} in ${topic.chapter}.`,
                sections: [topic.chapter],
                topic_ids: [topic.id],
                topicId: topic.id,
                topicName: topic.name,
                icon: topic.icon || "📖",
                total_questions: 20,
                duration_minutes: 36,
                difficulty: "MIXED",
                is_active: true
            });
        });

        return tests;
    }
}

module.exports = new IsatTestService();
