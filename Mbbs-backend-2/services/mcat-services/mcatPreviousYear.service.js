"use strict";

const mcatPreviousYearRepository = require("../../repositories/mcat-repositories/mcatPreviousYear.repository");
const mcatQuestionRepository = require("../../repositories/mcat-repositories/mcatQuestion.repository");
const mcatTopicRepository = require("../../repositories/mcat-repositories/mcatTopic.repository");
const mcatTestSessionRepository = require("../../repositories/mcat-repositories/mcatTestSession.repository");
const mcatTestService = require("./mcatTest.service");

class McatPreviousYearService {
    _createError(message, statusCode = 400, code = "BAD_REQUEST") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    _generateSessionId() {
        const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
        return `MCAT-PYQ-${Date.now()}-${randomPart}`;
    }

    /**
     * Get all available previous-year style practice papers
     */
    async getPapers() {
        const papers = await mcatPreviousYearRepository.findAllPapers();
        return papers.map(p => {
            const yearMatch = (p.name || "").match(/(20\d{2})/);
            const year = yearMatch ? Number(yearMatch[1]) : 2020;

            return {
                _id: String(p._id),
                id: String(p._id),
                paperId: String(p._id),
                paper_id: String(p._id),
                numericId: p.id,
                year,
                yearString: String(year),
                slug: `mcat-${year}`,
                name: p.name,
                title: p.name.replace(/_/g, " "),
                questionCount: p.question_count || 233,
                question_count: p.question_count || 233,
                durationMinutes: 375,
                duration_minutes: 375,
                examType: p.exam_type || "mcat",
                exam_type: p.exam_type || "mcat",
                isActive: p.is_active,
                is_active: p.is_active,
                uploadedAt: p.uploaded_at,
                uploaded_at: p.uploaded_at,
                sourceFilename: p.source_filename,
                source_kind: p.source_kind || "generated_practice",
                is_previous_year: p.is_previous_year !== undefined ? p.is_previous_year : false
            };
        });
    }

    /**
     * Get single paper details by ID or Name
     */
    async getPaperById(paperId) {
        const paper = await mcatPreviousYearRepository.findPaperById(paperId);
        if (!paper) {
            throw this._createError("MCAT practice paper not found.", 404, "PAPER_NOT_FOUND");
        }

        return {
            id: paper._id,
            paperId: paper._id,
            numericId: paper.id,
            name: paper.name,
            title: paper.name.replace(/_/g, " "),
            questionCount: paper.question_count || 233,
            durationMinutes: 375,
            examType: paper.exam_type || "mcat",
            isActive: paper.is_active,
            uploadedAt: paper.uploaded_at,
            sourceFilename: paper.source_filename,
            source_kind: paper.source_kind || "generated_practice",
            is_previous_year: paper.is_previous_year !== undefined ? paper.is_previous_year : false
        };
    }

    /**
     * Start a full 233-question timed practice paper session
     */
    async startPaperTest(paperId, studentIdentifier) {
        const paper = await mcatPreviousYearRepository.findPaperById(paperId);
        if (!paper) {
            throw this._createError("MCAT practice paper not found.", 404, "PAPER_NOT_FOUND");
        }

        let paperQuestions = [];

        if (Array.isArray(paper.questions) && paper.questions.length > 0) {
            paperQuestions = paper.questions.map(q => {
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
                    difficulty: q.difficulty || "Medium",
                    question_type: q.question_type || "Reasoning",
                    topic_id: q.topic_id,
                    topic_name: q.topic_name || (section ? section.name : "MCAT Topic"),
                    section: section ? section.name : (q.section || "General")
                };
            });
        } else {
            // Sample standard 233 questions for practice paper simulation
            const sampled = await mcatQuestionRepository.sampleMcatPracticePaperQuestions({
                difficulty: "MIXED"
            });

            paperQuestions = sampled.map(q => {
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
                    difficulty: q.difficulty || "Medium",
                    question_type: q.question_type || "Reasoning",
                    topic_id: q.topic_id,
                    topic_name: q.topic_name || (section ? section.name : "MCAT Topic"),
                    section: section ? section.name : (q.section || "General")
                };
            });
        }

        const durationMinutes = 375; // Official MCAT test length (approx 6.25 hrs excluding breaks)
        const now = new Date();
        const expiresAt = new Date(now.getTime() + durationMinutes * 60 * 1000);
        const sessionId = this._generateSessionId();

        const session = await mcatTestSessionRepository.createSession({
            sessionId,
            student_id: String(studentIdentifier),
            userId: studentIdentifier,
            test_name: paper.name,
            test_type: "PREVIOUS_YEAR",
            total_questions: paperQuestions.length,
            duration_minutes: durationMinutes,
            difficulty: "MIXED",
            sections: [
                "Chemical and Physical Foundations of Biological Systems",
                "Critical Analysis and Reasoning Skills",
                "Biological and Biochemical Foundations of Living Systems",
                "Psychological, Social, and Biological Foundations of Behavior"
            ],
            status: "IN_PROGRESS",
            started_at: now,
            expires_at: expiresAt,
            questions: paperQuestions,
            answers: []
        });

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
            section: q.section
        }));

        return {
            sessionId: session.sessionId,
            paperId: paper._id,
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
     * Submit previous year paper test session
     */
    async submitPaperTest(sessionId, studentIdentifier, { answers = [] } = {}) {
        return await mcatTestService.submitTest(sessionId, studentIdentifier, { answers });
    }
}

module.exports = new McatPreviousYearService();
