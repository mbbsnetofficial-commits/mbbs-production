"use strict";

const dotenv = require("dotenv");
const path = require("path");

if (!process.env.GEMINI_API_KEY) {
    dotenv.config({ path: path.join(__dirname, "config.env") });
    dotenv.config();
}

const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

module.exports = ai;
