"use strict";

const gamsatPreviousYearRepository = require("../../repositories/gamsat-repositories/gamsatPreviousYear.repository");
const gamsatTestSessionRepository = require("../../repositories/gamsat-repositories/gamsatTestSession.repository");
const gamsatTopicRepository = require("../../repositories/gamsat-repositories/gamsatTopic.repository");
const gamsatQuestionRepository = require("../../repositories/gamsat-repositories/gamsatQuestion.repository");
const gamsatTestService = require("./gamsatTest.service");

class GamsatPreviousYearService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Get all available previous-year/practice papers with optional student attempt status
     */
    async getPapers(studentIdentifier = null) {
        const [papers, studentSessions] = await Promise.all([
            gamsatPreviousYearRepository.findAllPapers(),
            studentIdentifier ? gamsatTestSessionRepository.findAllStudentSessions(studentIdentifier) : Promise.resolve([])
        ]);

        return papers.map(p => {
            const yearMatch = (p.name || "").match(/(20\d{2})/);
            const year = p.year || (yearMatch ? Number(yearMatch[1]) : 2020);
            const qCount = (Array.isArray(p.questions) && p.questions.length > 0) ? p.questions.length : (p.question_count || 137);
            const code = `GM-PYQ-${year}`;

            // Find matching sessions for this paper
            const paperSessions = studentSessions.filter(s => {
                const sName = String(s.test_name || s.name || "").toLowerCase();
                const sId = String(s.test_id || "").toLowerCase();
                const pId = String(p._id || "").toLowerCase();
                const yearStr = String(year);
                return (
                    sId === pId ||
                    sId === code.toLowerCase() ||
                    sName.includes(yearStr) ||
                    (p.name && sName === p.name.toLowerCase()) ||
                    (p.title && sName === p.title.toLowerCase())
                );
            });

            // Find latest completed session and latest in-progress session
            const completedSession = paperSessions.find(s => s.status === "COMPLETED" || s.status === "Completed") || null;
            const inProgressSession = paperSessions.find(s => s.status === "IN_PROGRESS" || s.status === "In Progress") || null;

            // Prioritize: if student completed the test, it is considered COMPLETED (with Retest action)
            const isCompleted = Boolean(completedSession);
            const isInProgress = Boolean(inProgressSession && !completedSession);

            const activeSession = inProgressSession || completedSession || paperSessions[0] || null;

            const rawScore = isCompleted && completedSession?.result ? completedSession.result.rawScore : null;
            const scoreDisplay = isCompleted ? `${rawScore !== null ? rawScore : 0} / ${qCount}` : "--";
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
                _id: String(p._id),
                id: String(p._id),
                paperId: String(p._id),
                paper_id: String(p._id),
                numericId: p.id,
                code,
                year,
                yearString: String(year),
                slug: `gamsat-${year}`,
                name: p.name,
                title: p.title || (p.name ? p.name.replace(/_/g, " ") : `GAMSAT ${year} STYLE`),
                questionCount: qCount,
                question_count: qCount,
                durationMinutes: p.duration_minutes || 270,
                duration_minutes: p.duration_minutes || 270,
                examType: p.exam_type || "gamsat",
                exam_type: p.exam_type || "gamsat",
                isActive: p.is_active !== undefined ? p.is_active : true,
                is_active: p.is_active !== undefined ? p.is_active : true,
                uploadedAt: p.uploaded_at || p.createdAt,
                uploaded_at: p.uploaded_at || p.createdAt,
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
                attemptsCount: paperSessions.length,
                dateModified: (completedSession || inProgressSession || activeSession)?.submitted_at || (completedSession || inProgressSession || activeSession)?.started_at || p.uploaded_at || p.createdAt
            };
        });
    }

    /**
     * Get single paper details
     */
    async getPaperById(paperId) {
        const paper = await gamsatPreviousYearRepository.findPaperById(paperId);
        if (!paper) {
            throw this._createError("Previous year practice paper not found.", 404, "PAPER_NOT_FOUND");
        }

        const rawQuestions = Array.isArray(paper.questions) ? paper.questions : [];
        const questions = rawQuestions.map((q, idx) => ({
            index: idx,
            id: q.id || q.question_id || (idx + 1),
            questionId: q.id || q.question_id || (idx + 1),
            question: q.question,
            stimulus: q.stimulus || null,
            options: {
                A: q.option_a || (q.options ? q.options.A : "") || "",
                B: q.option_b || (q.options ? q.options.B : "") || "",
                C: q.option_c || (q.options ? q.options.C : "") || "",
                D: q.option_d || (q.options ? q.options.D : "") || ""
            },
            option_a: q.option_a || (q.options ? q.options.A : "") || "",
            option_b: q.option_b || (q.options ? q.options.B : "") || "",
            option_c: q.option_c || (q.options ? q.options.C : "") || "",
            option_d: q.option_d || (q.options ? q.options.D : "") || "",
            difficulty: q.difficulty || "Medium",
            question_type: q.question_type || "General",
            topic_id: q.topic_id,
            topic_name: q.topic_name || "General",
            section: q.section || "General"
        }));

        return {
            id: paper._id,
            paperId: paper._id,
            numericId: paper.id,
            name: paper.name,
            title: paper.name ? paper.name.replace(/_/g, " ") : "GAMSAT Practice Paper",
            questionCount: questions.length > 0 ? questions.length : (paper.question_count || 137),
            durationMinutes: paper.duration_minutes || 270,
            examType: paper.exam_type || "gamsat",
            isActive: paper.is_active !== undefined ? paper.is_active : true,
            uploadedAt: paper.uploaded_at || paper.createdAt,
            questions
        };
    }

    /**
     * Start a Previous-Year Practice Test Session
     */
    async startPaperTest(paperId, studentIdentifier) {
        let paper = null;
        if (paperId && typeof paperId === "object" && (paperId.name || paperId.questions)) {
            paper = paperId;
        } else {
            paper = await gamsatPreviousYearRepository.findPaperById(paperId);
        }

        if (!paper) {
            throw this._createError("Previous year practice paper not found.", 404, "PAPER_NOT_FOUND");
        }

        const studentIdStr = String(studentIdentifier);
        let questionsList = Array.isArray(paper.questions) ? paper.questions : [];

        // If paper questions are not embedded in the document, sample 137 questions from gamsat-questions
        if (questionsList.length === 0) {
            questionsList = await gamsatQuestionRepository.sampleQuestionsForTest({
                count: paper.question_count || 137
            });
        }

        if (questionsList.length === 0) {
            throw this._createError("No questions found in this practice paper.", 422, "EMPTY_PAPER");
        }

        const allTopics = await gamsatTopicRepository.findAllTopics();
        const topicMap = new Map(allTopics.map(t => [t.id, t]));

        const sessionQuestions = questionsList.map((q, idx) => {
            const topic = topicMap.get(q.topic_id);
            const chapter = topic ? topic.chapter : (q.question_type || q.section || "");
            const sectionName = gamsatTopicRepository.mapChapterToSection(chapter);

            const optA = q.option_a || (q.options ? q.options.A : "") || "";
            const optB = q.option_b || (q.options ? q.options.B : "") || "";
            const optC = q.option_c || (q.options ? q.options.C : "") || "";
            const optD = q.option_d || (q.options ? q.options.D : "") || "";
            const correctAns = q.correct_answer || q.correctAnswer || "A";

            return {
                id: q.id || q.question_id || (idx + 1),
                question_id: q.id || q.question_id || (idx + 1),
                question: q.question,
                stimulus: q.stimulus || null,
                option_a: optA,
                option_b: optB,
                option_c: optC,
                option_d: optD,
                correct_answer: correctAns,
                explanation: q.explanation || "",
                difficulty: q.difficulty || "Medium",
                question_type: q.question_type || sectionName,
                topic_id: q.topic_id || (topic ? topic.id : 3001),
                topic_name: topic ? topic.name : (q.topic_name || q.question_type || "General"),
                section: sectionName
            };
        });

        const sessionId = `GAMSAT-PYQ-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
        const durationMinutes = 270;
        const startedAt = new Date();
        const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

        const sessionDoc = await gamsatTestSessionRepository.createSession({
            sessionId,
            student_id: studentIdStr,
            userId: studentIdentifier,
            test_type: "PREVIOUS_YEAR",
            test_id: paper._id,
            test_name: paper.name,
            name: paper.name,
            sections: ["Written Communication", "Humanities & Social Sciences", "Biological & Physical Sciences"],
            total_questions: sessionQuestions.length,
            duration_minutes: durationMinutes,
            duration: durationMinutes,
            started_at: startedAt,
            expires_at: expiresAt,
            status: "IN_PROGRESS",
            questions: sessionQuestions,
            answers: []
        });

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
            paperId: paper._id,
            testName: sessionDoc.test_name,
            testType: "PREVIOUS_YEAR",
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
     * Submit Previous-Year Test Session
     */
    async submitPaperTest(sessionId, studentIdentifier, { answers = [] } = {}) {
        return await gamsatTestService.submitTest(sessionId, studentIdentifier, { answers });
    }
}

module.exports = new GamsatPreviousYearService();
