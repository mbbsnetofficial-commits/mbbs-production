"use strict";

const Joi = require("joi");

const submitAnswersSchema = Joi.object({
    country_id: Joi.string().hex().length(24).required().messages({
        "string.length": "country_id must be a valid 24-character MongoDB ObjectId",
        "any.required": "country_id is required"
    }),
    answers: Joi.object({
        pcb_percentage: Joi.number().min(0).max(100).required().messages({
            "number.min": "pcb_percentage cannot be less than 0",
            "number.max": "pcb_percentage cannot exceed 100",
            "any.required": "pcb_percentage is required"
        }),
        neet_score: Joi.number().min(0).max(720).required().messages({
            "number.min": "neet_score cannot be negative",
            "number.max": "neet_score cannot exceed 720",
            "any.required": "neet_score is required"
        }),
        budget_usd: Joi.number().min(0).required().messages({
            "number.min": "budget_usd cannot be negative",
            "any.required": "budget_usd is required"
        }),
        preferred_language: Joi.string().default("English"),
        preferred_intake: Joi.string().default("September")
    }).required(),
    student_info: Joi.object({
        name: Joi.string().allow("").default(""),
        email: Joi.string().email().allow("").default(""),
        phone: Joi.string().allow("").default("")
    }).default({})
});

module.exports = {
    submitAnswersSchema
};
