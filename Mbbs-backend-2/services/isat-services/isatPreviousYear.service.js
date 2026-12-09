"use strict";

const isatPreviousYearRepository = require("../../repositories/isat-repositories/isatPreviousYear.repository");
const isatTestSessionRepository = require("../../repositories/isat-repositories/isatTestSession.repository");
const isatTopicRepository = require("../../repositories/isat-repositories/isatTopic.repository");
const isatTestService = require("./isatTest.service");

class IsatPreviousYearService {
    _createError(message, statusCode = 400, code = "VALIDATION_ERROR") {
        const error = new Error(message);
        error.statusCode = statusCode;
        error.code = code;
        return error;
    }

    /**
     * Get all available previous-year/practice papers
     */
    async getPapers() {
        const papers = await isatPreviousYearRepository.findAllPapers();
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
                slug: `isat-${year}`,
                name: p.name,
                title: p.title || p.name.replace(/_/g, " "),
                questionCount: p.question_count || 100,
                question_count: p.question_count || 100,
                durationMinutes: 180,
                duration_minutes: 180,
                examType: p.exam_type || "isat",
                exam_type: p.exam_type || "isat",
                isActive: p.is_active,
                is_active: p.is_active,
                uploadedAt: p.uploaded_at,
                uploaded_at: p.uploaded_at
            };
        });
    }

    /**
     * Get single paper details
     */
    async getPaperById(paperId) {
        const paper = await isatPreviousYearRepository.findPaperById(paperId);
        if (!paper) {
            throw this._createError("Previous year practice paper not found.", 404, "PAPER_NOT_FOUND");
        }

        return {
            id: paper._id,
            paperId: paper._id,
            name: paper.name,
            title: paper.name,
            questionCount: paper.question_count || paper.questions?.length || 100,
            durationMinutes: 180,
            examType: paper.exam_type || "isat",
            isActive: paper.is_active,
            uploadedAt: paper.uploaded_at
        };
    }

    /**
     * Start a Previous-Year Practice Test Session
     */
    async startPaperTest(paperId, studentIdentifier) {
        const paper = await isatPreviousYearRepository.findPaperById(paperId);
        if (!paper) {
            throw this._createError("Previous year practice paper not found.", 404, "PAPER_NOT_FOUND");
        }

        const studentIdStr = String(studentIdentifier);
        const questionsList = paper.questions || [];

        if (questionsList.length === 0) {
            throw this._createError("No questions found in this practice paper.", 422, "EMPTY_PAPER");
        }

        // Fetch topics for mapping
        const allTopics = await isatTopicRepository.findAllTopics();
        const topicMap = new Map(allTopics.map(t => [t.id, t]));

        const sessionQuestions = questionsList.map(q => {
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

        const sessionId = `ISAT-PYQ-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
        const durationMinutes = 180;
        const startedAt = new Date();
        const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

        const sessionDoc = await isatTestSessionRepository.createSession({
            sessionId,
            student_id: studentIdStr,
            userId: studentIdentifier,
            test_type: "PREVIOUS_YEAR",
            test_id: paper._id,
            test_name: paper.name,
            name: paper.name,
            sections: ["Critical Reasoning", "Quantitative Reasoning"],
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
        return await isatTestService.submitTest(sessionId, studentIdentifier, { answers });
    }
}

module.exports = new IsatPreviousYearService();
