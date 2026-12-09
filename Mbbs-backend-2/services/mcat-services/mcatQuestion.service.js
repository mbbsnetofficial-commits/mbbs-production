"use strict";

const mcatQuestionRepository = require("../../repositories/mcat-repositories/mcatQuestion.repository");

class McatQuestionService {
    /**
     * Public question discovery with masked correct answers
     */
    async discoverQuestions(filters = {}, pagination = {}) {
        return await mcatQuestionRepository.findQuestions(filters, {
            ...pagination,
            maskAnswers: true
        });
    }
}

module.exports = new McatQuestionService();
