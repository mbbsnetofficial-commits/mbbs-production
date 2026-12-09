"use strict";

const ai = require("../../config/gemini");
const systemPrompt = require("../../prompts/chatbot-prompts/systemPrompt");

class ChatbotService {
    async generateChatResponse(prompt) {
        if (!prompt) {
            const error = new Error("Prompt is required");
            error.statusCode = 400;
            throw error;
        }

        const response = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            config: {
                systemInstruction: systemPrompt
            },
            contents: prompt
        });

        return response.text;
    }
}

module.exports = new ChatbotService();
