"use strict";

const { GoogleGenAI } = require("@google/genai");

let cachedKey = null;
let cachedClient = null;

/**
 * Lazily returns a GoogleGenAI client bound to the configured KnowledgeBase / Gemini API key.
 */
function getKnowledgeAi() {
    const apiKey = (
        process.env.KNOWLEDGEBASE_API_KEY ||
        process.env.GEMINI_API_KEY ||
        process.env.GEMINI_API_KEY_2 ||
        process.env.GEMINI_API_KEY_3 ||
        ""
    ).trim();

    if (!apiKey) {
        console.warn("Warning: Neither KNOWLEDGEBASE_API_KEY nor GEMINI_API_KEY is configured.");
    }

    const effectiveKey = apiKey || "dummy_key_for_fallback";
    if (!cachedClient || cachedKey !== effectiveKey) {
        cachedKey = effectiveKey;
        cachedClient = new GoogleGenAI({ apiKey: effectiveKey });
    }
    return cachedClient;
}

module.exports = { getKnowledgeAi };
