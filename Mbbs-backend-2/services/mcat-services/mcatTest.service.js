"use strict";

const mcatTopicRepository = require("../../repositories/mcat-repositories/mcatTopic.repository");
const mcatQuestionRepository = require("../../repositories/mcat-repositories/mcatQuestion.repository");
const mcatPlatformTestRepository = require("../../repositories/mcat-repositories/mcatPlatformTest.repository");
const mcatTestSessionRepository = require("../../repositories/mcat-repositories/mcatTestSession.repository");
const mcatStreakRepository = require("../../repositories/mcat-repositories/mcatStreak.repository");

class McatTestService {
    _createError(message, statusCode = 400, code = "BAD_REQUEST") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    _generateSessionId() {
        const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
        return `MCAT-${Date.now()}-${randomPart}`;
    }

    /**
     * Validate section and topic ID compatibility strictly
     */
    async _validateTopicAndSectionCompatibility(topicIds = [], sections = []) {
        if (Array.isArray(topicIds) && topicIds.length > 0) {
            const topics = await mcatTopicRepository.findTopicsByIds(topicIds);
            if (topics.length !== topicIds.length) {
                throw this._createError("One or more provided topic IDs are invalid for MCAT.", 400, "INVALID_TOPIC_IDS");
            }

            // Check if any topic ID is out of range 1-231
            for (const t of topics) {
                if (t.id < 1 || t.id > 231) {
                    throw this._createError(`Topic ID ${t.id} is outside the valid MCAT range (1–231).`, 400, "INVALID_TOPIC_RANGE");
                }
            }

            // If sections are also specified, ensure every topic belongs to one of the specified sections
            if (Array.isArray(sections) && sections.length > 0) {
                const allowedCanonicalKeys = sections
                    .map(s => mcatTopicRepository.normalizeSection(s))
                    .filter(Boolean)
                    .map(s => s.key);

                for (const t of topics) {
                    const sectionOfTopic = mcatTopicRepository.getSectionByTopicId(t.id);
                    if (!sectionOfTopic || !allowedCanonicalKeys.includes(sectionOfTopic.key)) {
                        throw this._createError(
                            `Topic '${t.name}' (ID: ${t.id}) does not belong to the selected section(s).`,
                            400,
                            "INCOMPATIBLE_TOPIC_SECTION"
                        );
                    }
                }
            }
        }
    }

    /**
     * Validate and save custom practice test configuration
     */
    async saveCustomTest(studentIdentifier, { name, sections = [], topicIds = [], questionCount = 50, difficulty = "MIXED", durationMinutes = null } = {}) {
        if (!name || typeof name !== "string" || name.trim() === "") {
            name = "Custom MCAT Practice Test";
        }

        const countNum = parseInt(questionCount, 10);
        if (isNaN(countNum) || countNum < 5 || countNum > 233) {
            throw this._createError("Question count must be between 5 and 233 for MCAT.", 400, "INVALID_QUESTION_COUNT");
        }

        await this._validateTopicAndSectionCompatibility(topicIds, sections);

        // Standard MCAT timing is approx 1.5 - 1.6 mins per question (e.g. 75 mins for 50 questions)
        const calculatedDuration = durationMinutes ? parseInt(durationMinutes, 10) : Math.max(10, Math.round(countNum * 1.5));

        const availableQuestions = await mcatQuestionRepository.countQuestions({
            topicIds,
            sections,
            difficulty
        });

        return {
            name: name.trim(),
            sections,
            topicIds,
            questionCount: countNum,
            difficulty,
            durationMinutes: calculatedDuration,
            availableQuestions
        };
    }

    /**
     * Start a new test session (Custom or Builtin)
     */
    async startTest(studentIdentifier, {
        testType = "CUSTOM_TEST",
        testId = null,
        name = "MCAT Practice Session",
        sections = [],
        topicIds = [],
        questionCount = 50,
        difficulty = "MIXED",
        durationMinutes = null
    } = {}) {
        let finalName = name;
        let finalSections = sections;
        let finalTopicIds = topicIds;
        let finalCount = questionCount;
        let finalDifficulty = difficulty;
        let finalDuration = durationMinutes;

        // If previous year / practice paper requested
        if (testType === "PREVIOUS_YEAR" || (testId && !["mcat-mock-1", "mcat-chem-phys-diag", "mcat-cars-diag", "mcat-bio-biochem-diag", "mcat-psych-soc-diag"].includes(testId))) {
            const mcatPreviousYearRepository = require("../../repositories/mcat-repositories/mcatPreviousYear.repository");
            const pyqPaper = await mcatPreviousYearRepository.findPaperById(testId || name);
            if (pyqPaper) {
                const mcatPreviousYearService = require("./mcatPreviousYear.service");
                return await mcatPreviousYearService.startPaperTest(pyqPaper, studentIdentifier);
            }
        }

        // If built-in test requested
        if (testType === "FULL_TEST" || testType === "SECTIONAL_TEST" || testId) {
            const builtIn = await mcatPlatformTestRepository.findBuiltInTestById(testId || "mcat-mock-1");
            if (builtIn) {
                finalName = builtIn.title || builtIn.name;
                finalSections = builtIn.sections || [];
                finalCount = builtIn.total_questions || 230;
                finalDifficulty = builtIn.difficulty || "MIXED";
                finalDuration = builtIn.duration_minutes || 375;
            }
        }

        const countNum = parseInt(finalCount, 10) || 50;
        if (countNum < 1 || countNum > 233) {
            throw this._createError("Question count must be between 1 and 233.", 400, "INVALID_QUESTION_COUNT");
        }

        await this._validateTopicAndSectionCompatibility(finalTopicIds, finalSections);

        const duration = finalDuration ? parseInt(finalDuration, 10) : Math.max(10, Math.round(countNum * 1.5));

        // Sample random balanced questions from MongoDB
        const sampledQuestions = await mcatQuestionRepository.sampleTestQuestions({
            topicIds: finalTopicIds,
            sections: finalSections,
            difficulty: finalDifficulty,
            count: countNum
        });

        if (!sampledQuestions || sampledQuestions.length === 0) {
            throw this._createError("No MCAT questions available matching the requested criteria.", 404, "NO_QUESTIONS_FOUND");
        }

        // Augment questions with section & topic names
        const augmentedQuestions = sampledQuestions.map(q => {
            const section = mcatTopicRepository.getSectionByTopicId(q.topic_id);
            return {
                id: q.id,
                question: q.question,
                stimulus: q.stimulus,
                option_a: q.option_a,
                option_b: q.option_b,
                option_c: q.option_c,
                option_d: q.option_d,
                correct_answer: q.correct_answer,
                explanation: q.explanation,
                difficulty: q.difficulty,
                question_type: q.question_type,
                topic_id: q.topic_id,
                topic_name: q.topic_name || (section ? section.name : "MCAT Topic"),
                section: section ? section.name : (q.section || "General")
            };
        });

        const now = new Date();
        const expiresAt = new Date(now.getTime() + duration * 60 * 1000);
        const sessionId = this._generateSessionId();

        const session = await mcatTestSessionRepository.createSession({
            sessionId,
            student_id: String(studentIdentifier),
            userId: studentIdentifier,
            test_name: finalName,
            test_type: testType,
            total_questions: augmentedQuestions.length,
            duration_minutes: duration,
            difficulty: finalDifficulty,
            sections: finalSections,
            topic_ids: finalTopicIds,
            status: "IN_PROGRESS",
            started_at: now,
            expires_at: expiresAt,
            questions: augmentedQuestions,
            answers: []
        });

        // Mask answers for active student session
        const clientQuestions = session.questions.map((q, idx) => ({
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
            difficulty: q.difficulty,
            question_type: q.question_type,
            topic_id: q.topic_id,
            topic_name: q.topic_name,
            section: q.section
        }));

        return {
            sessionId: session.sessionId,
            testName: session.test_name,
            testType: session.test_type,
            totalQuestions: session.total_questions,
            durationMinutes: session.duration_minutes,
            startedAt: session.started_at,
            expiresAt: session.expires_at,
            remainingTimeSeconds: Math.max(0, Math.floor((session.expires_at.getTime() - Date.now()) / 1000)),
            status: session.status,
            questions: clientQuestions
        };
    }

    /**
     * Get active test session with student isolation
     */
    async getActiveSession(sessionId, studentIdentifier) {
        const session = await mcatTestSessionRepository.findSessionById(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or unauthorized.", 404, "SESSION_NOT_FOUND");
        }

        const now = new Date();
        const isExpired = session.status === "IN_PROGRESS" && now > new Date(session.expires_at);

        if (isExpired) {
            session.status = "EXPIRED";
            await session.save();
        }

        const remainingSeconds = Math.max(0, Math.floor((new Date(session.expires_at).getTime() - now.getTime()) / 1000));

        const clientQuestions = session.questions.map((q, idx) => {
            const savedAns = session.answers.find(a => a.questionId === q.id);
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
                savedAnswer: savedAns ? savedAns.selected_option : null,
                isFlagged: savedAns ? Boolean(savedAns.is_flagged) : false,
                timeSpent: savedAns ? savedAns.time_spent_seconds : 0,
                difficulty: q.difficulty,
                question_type: q.question_type,
                topic_id: q.topic_id,
                topic_name: q.topic_name,
                section: q.section,
                ...(session.status === "COMPLETED" ? {
                    correctAnswer: q.correct_answer,
                    explanation: q.explanation,
                    isCorrect: savedAns ? savedAns.is_correct : false
                } : {})
            };
        });

        return {
            sessionId: session.sessionId,
            testName: session.test_name,
            testType: session.test_type,
            totalQuestions: session.total_questions,
            durationMinutes: session.duration_minutes,
            currentQuestionIndex: session.current_question_index || 0,
            status: session.status,
            startedAt: session.started_at,
            expiresAt: session.expires_at,
            submittedAt: session.submitted_at,
            remainingTimeSeconds: remainingSeconds,
            answersCount: session.answers.length,
            questions: clientQuestions,
            result: session.status === "COMPLETED" ? session.result : null
        };
    }

    /**
     * Autosave a question response
     */
    async autosave(sessionId, studentIdentifier, { questionId, answer, timeSpent = 0, isFlagged = false, currentQuestionIndex = 0 }) {
        const session = await mcatTestSessionRepository.findSessionById(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or unauthorized.", 404, "SESSION_NOT_FOUND");
        }

        const now = new Date();
        if (session.status === "IN_PROGRESS" && now > new Date(session.expires_at)) {
            session.status = "EXPIRED";
            await session.save();
            throw this._createError("Cannot autosave: Test session has expired.", 409, "SESSION_EXPIRED");
        }

        if (session.status !== "IN_PROGRESS") {
            throw this._createError(`Cannot autosave answers in a ${session.status} session.`, 409, "INVALID_SESSION_STATE");
        }

        const qIdNum = Number(questionId);
        if (isNaN(qIdNum)) {
            throw this._createError("Invalid question ID.", 400, "INVALID_QUESTION_ID");
        }

        // Validate question belongs to this test session
        const questionExistsInSession = session.questions.some(q => q.id === qIdNum);
        if (!questionExistsInSession) {
            throw this._createError(`Question ID ${qIdNum} does not belong to this test session.`, 400, "INVALID_QUESTION_ID");
        }

        // Validate answer option
        let normalizedAnswer = answer;
        if (answer !== undefined && answer !== null && answer !== "") {
            normalizedAnswer = String(answer).trim().toUpperCase();
            if (!["A", "B", "C", "D"].includes(normalizedAnswer)) {
                throw this._createError("Answer must be one of: A, B, C, D.", 400, "INVALID_ANSWER_OPTION");
            }
        }

        const validTimeSpent = Math.max(0, parseInt(timeSpent, 10) || 0);

        await mcatTestSessionRepository.updateAutosaveAnswer(sessionId, studentIdentifier, {
            questionId: qIdNum,
            answer: normalizedAnswer,
            timeSpent: validTimeSpent,
            isFlagged,
            currentQuestionIndex
        });

        return {
            success: true,
            sessionId,
            questionId: qIdNum,
            savedAnswer: normalizedAnswer,
            isFlagged: Boolean(isFlagged),
            timeSpent: validTimeSpent,
            savedAt: new Date()
        };
    }

    /**
     * Submit and grade MCAT test session across all 4 sections
     */
    async submitTest(sessionId, studentIdentifier, { answers = [] } = {}) {
        const session = await mcatTestSessionRepository.findSessionById(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or unauthorized.", 404, "SESSION_NOT_FOUND");
        }

        if (session.status === "COMPLETED") {
            throw this._createError("This test session has already been submitted.", 409, "DUPLICATE_SUBMISSION");
        }

        // Merge any autosaved answers with incoming answers
        const answerMap = new Map();
        for (const a of session.answers || []) {
            if (a.questionId) {
                answerMap.set(a.questionId, {
                    selected_option: a.selected_option,
                    is_flagged: a.is_flagged,
                    time_spent_seconds: a.time_spent_seconds || 0
                });
            }
        }
        for (const a of answers || []) {
            if (a.questionId) {
                const existing = answerMap.get(a.questionId) || {};
                answerMap.set(a.questionId, {
                    selected_option: a.answer !== undefined ? a.answer : (a.selected_option || existing.selected_option),
                    is_flagged: a.isFlagged !== undefined ? a.isFlagged : (a.is_flagged || existing.is_flagged || false),
                    time_spent_seconds: a.timeSpent !== undefined ? a.timeSpent : (a.time_spent_seconds || existing.time_spent_seconds || 0)
                });
            }
        }

        let attempted = 0;
        let correct = 0;
        let incorrect = 0;
        let unanswered = 0;
        let totalTimeSpent = 0;

        // Section Trackers
        const section1 = { key: "chem_phys", name: "Chemical and Physical Foundations of Biological Systems", count: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0 };
        const section2 = { key: "cars", name: "Critical Analysis and Reasoning Skills", count: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0 };
        const section3 = { key: "bio_biochem", name: "Biological and Biochemical Foundations of Living Systems", count: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0 };
        const section4 = { key: "psych_soc", name: "Psychological, Social, and Biological Foundations of Behavior", count: 0, attempted: 0, correct: 0, incorrect: 0, unanswered: 0, rawScore: 0 };

        const topicPerformanceMap = new Map();
        const difficultyMap = {
            easy: { attempted: 0, correct: 0 },
            medium: { attempted: 0, correct: 0 },
            hard: { attempted: 0, correct: 0 }
        };

        const finalSessionAnswers = [];

        for (const q of session.questions) {
            const userAns = answerMap.get(q.id);
            const selectedOpt = userAns && userAns.selected_option ? String(userAns.selected_option).trim().toUpperCase() : null;
            const correctOpt = String(q.correct_answer).trim().toUpperCase();
            const timeSpent = userAns ? userAns.time_spent_seconds || 0 : 0;
            totalTimeSpent += timeSpent;

            const isAnswered = selectedOpt !== null && selectedOpt !== "";
            const isCorrect = isAnswered && selectedOpt === correctOpt;

            if (isAnswered) {
                attempted++;
                if (isCorrect) {
                    correct++;
                } else {
                    incorrect++;
                }
            } else {
                unanswered++;
            }

            finalSessionAnswers.push({
                questionId: q.id,
                selected_option: selectedOpt,
                is_correct: isCorrect,
                is_flagged: userAns ? Boolean(userAns.is_flagged) : false,
                time_spent_seconds: timeSpent,
                answered_at: new Date()
            });

            // Determine Section
            const canonicalSection = mcatTopicRepository.getSectionByTopicId(q.topic_id);
            const sectionKey = canonicalSection ? canonicalSection.key : "chem_phys";

            let targetSection = section1;
            if (sectionKey === "cars") targetSection = section2;
            else if (sectionKey === "bio_biochem") targetSection = section3;
            else if (sectionKey === "psych_soc") targetSection = section4;

            targetSection.count++;
            if (isAnswered) {
                targetSection.attempted++;
                if (isCorrect) targetSection.correct++;
                else targetSection.incorrect++;
            } else {
                targetSection.unanswered++;
            }

            // Topic Performance
            const tid = q.topic_id;
            if (!topicPerformanceMap.has(tid)) {
                topicPerformanceMap.set(tid, {
                    topic_id: tid,
                    topic: q.topic_name || `Topic ${tid}`,
                    topic_name: q.topic_name || `Topic ${tid}`,
                    section: canonicalSection ? canonicalSection.name : "General",
                    questionCount: 0,
                    attempted: 0,
                    correct: 0,
                    incorrect: 0,
                    unanswered: 0
                });
            }
            const tMetric = topicPerformanceMap.get(tid);
            tMetric.questionCount++;
            if (isAnswered) {
                tMetric.attempted++;
                if (isCorrect) tMetric.correct++;
                else tMetric.incorrect++;
            } else {
                tMetric.unanswered++;
            }

            // Difficulty metric
            const diffKey = String(q.difficulty || "medium").toLowerCase();
            if (difficultyMap[diffKey]) {
                if (isAnswered) {
                    difficultyMap[diffKey].attempted++;
                    if (isCorrect) difficultyMap[diffKey].correct++;
                }
            }
        }

        const totalQuestions = session.questions.length;
        const accuracy = attempted > 0 ? parseFloat(((correct / attempted) * 100).toFixed(1)) : 0;
        const rawScore = correct; // MCAT raw score (1 point per correct answer)

        const calcSectionAcc = s => (s.attempted > 0 ? parseFloat(((s.correct / s.attempted) * 100).toFixed(1)) : 0);

        const topicPerformance = Array.from(topicPerformanceMap.values()).map(t => ({
            ...t,
            rawScore: t.correct,
            accuracy: t.attempted > 0 ? parseFloat(((t.correct / t.attempted) * 100).toFixed(1)) : 0
        }));

        const resultData = {
            totalQuestions,
            total_questions: totalQuestions,
            attempted,
            correct,
            incorrect,
            wrong: incorrect,
            unanswered,
            skipped: unanswered,
            unattempted: unanswered,
            score: rawScore,
            rawScore,
            maximumRawScore: totalQuestions,
            accuracy,
            timeSpent: totalTimeSpent,
            averageTimePerQuestion: attempted > 0 ? Math.round(totalTimeSpent / attempted) : 0,
            chem_phys_performance: {
                sectionKey: "chem_phys",
                sectionName: section1.name,
                questionCount: section1.count,
                attempted: section1.attempted,
                correct: section1.correct,
                incorrect: section1.incorrect,
                unanswered: section1.unanswered,
                rawScore: section1.correct,
                accuracy: calcSectionAcc(section1)
            },
            cars_performance: {
                sectionKey: "cars",
                sectionName: section2.name,
                questionCount: section2.count,
                attempted: section2.attempted,
                correct: section2.correct,
                incorrect: section2.incorrect,
                unanswered: section2.unanswered,
                rawScore: section2.correct,
                accuracy: calcSectionAcc(section2)
            },
            bio_biochem_performance: {
                sectionKey: "bio_biochem",
                sectionName: section3.name,
                questionCount: section3.count,
                attempted: section3.attempted,
                correct: section3.correct,
                incorrect: section3.incorrect,
                unanswered: section3.unanswered,
                rawScore: section3.correct,
                accuracy: calcSectionAcc(section3)
            },
            psych_soc_performance: {
                sectionKey: "psych_soc",
                sectionName: section4.name,
                questionCount: section4.count,
                attempted: section4.attempted,
                correct: section4.correct,
                incorrect: section4.incorrect,
                unanswered: section4.unanswered,
                rawScore: section4.correct,
                accuracy: calcSectionAcc(section4)
            },
            topic_performance: topicPerformance,
            difficulty_performance: {
                easy: {
                    attempted: difficultyMap.easy.attempted,
                    correct: difficultyMap.easy.correct,
                    accuracy: difficultyMap.easy.attempted > 0 ? parseFloat(((difficultyMap.easy.correct / difficultyMap.easy.attempted) * 100).toFixed(1)) : 0
                },
                medium: {
                    attempted: difficultyMap.medium.attempted,
                    correct: difficultyMap.medium.correct,
                    accuracy: difficultyMap.medium.attempted > 0 ? parseFloat(((difficultyMap.medium.correct / difficultyMap.medium.attempted) * 100).toFixed(1)) : 0
                },
                hard: {
                    attempted: difficultyMap.hard.attempted,
                    correct: difficultyMap.hard.correct,
                    accuracy: difficultyMap.hard.attempted > 0 ? parseFloat(((difficultyMap.hard.correct / difficultyMap.hard.attempted) * 100).toFixed(1)) : 0
                }
            }
        };

        const completedSession = await mcatTestSessionRepository.completeSession(sessionId, studentIdentifier, {
            submittedAt: new Date(),
            answers: finalSessionAnswers,
            result: resultData
        });

        // Record streak
        const streak = await mcatStreakRepository.recordActivity(studentIdentifier, {
            activityType: "PRACTICE_TEST",
            questionsAttempted: attempted,
            durationMinutes: Math.round(totalTimeSpent / 60)
        });

        return {
            sessionId: completedSession.sessionId,
            testName: completedSession.test_name,
            testType: completedSession.test_type,
            status: completedSession.status,
            submittedAt: completedSession.submitted_at,
            result: resultData,
            streak: {
                currentStreak: streak.currentStreak,
                longestStreak: streak.longestStreak
            }
        };
    }

    /**
     * Get test result and post-test review questions with explanations
     */
    async getTestResult(sessionId, studentIdentifier) {
        const session = await mcatTestSessionRepository.findSessionById(sessionId, studentIdentifier);
        if (!session) {
            throw this._createError("Test session not found or unauthorized.", 404, "SESSION_NOT_FOUND");
        }

        if (session.status !== "COMPLETED") {
            throw this._createError("Test session is not completed yet.", 400, "SESSION_NOT_COMPLETED");
        }

        const reviewQuestions = session.questions.map((q, idx) => {
            const savedAns = session.answers ? session.answers.find(a => Number(a.questionId || a.question_id) === Number(q.id)) : null;
            const selected = savedAns ? (savedAns.selected_option || savedAns.answer || null) : null;
            const isAnswered = selected !== null && selected !== undefined && String(selected).trim() !== "";
            const isCorrect = isAnswered && String(selected).toUpperCase() === String(q.correct_answer).toUpperCase();
            const timeSpent = savedAns ? (savedAns.time_spent_seconds || savedAns.time_spent || savedAns.timeSpent || 0) : 0;
            const isFlagged = savedAns ? Boolean(savedAns.is_flagged || savedAns.isFlagged) : false;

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
        const totalQ = rawResult.totalQuestions || rawResult.total_questions || (session.questions ? session.questions.length : 230);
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
            questions: reviewQuestions
        };
    }

    /**
     * Get student test history
     */
    async getTestHistory(studentIdentifier, filters = {}) {
        return await mcatTestSessionRepository.findStudentHistory(studentIdentifier, filters);
    }

    /**
     * Get built-in platform tests
     */
    async getBuiltInTests() {
        return await mcatPlatformTestRepository.findAllBuiltInTests();
    }
}

module.exports = new McatTestService();
