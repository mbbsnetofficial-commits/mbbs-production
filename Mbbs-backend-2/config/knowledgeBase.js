"use strict";

const dotenv = require("dotenv");
const path = require("path");

if (!process.env.KNOWLEDGEBASE_API_KEY && !process.env.GEMINI_API_KEY) {
    dotenv.config({ path: path.join(__dirname, "config.env") });
    dotenv.config();
}

const { GoogleGenAI } = require("@google/genai");

const apiKey = process.env.KNOWLEDGEBASE_API_KEY || process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.warn("⚠️ Warning: Neither KNOWLEDGEBASE_API_KEY nor GEMINI_API_KEY is configured.");
}

const knowledgeAi = new GoogleGenAI({
    apiKey: apiKey || "dummy_key_for_fallback",
});

module.exports = knowledgeAi;
