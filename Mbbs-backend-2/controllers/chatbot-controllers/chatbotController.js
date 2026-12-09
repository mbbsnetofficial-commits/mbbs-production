"use strict";

const chatbotService = require("../../services/chatbot-services/chatbotService");

class ChatbotController {
    async chat(req, res, next) {
        try {
            const { prompt } = req.body;

            if (!prompt) {
                return res.status(400).json({
                    success: false,
                    message: "Prompt is required"
                });
            }

            const responseText = await chatbotService.generateChatResponse(prompt);

            return res.status(200).json({
                success: true,
                response: responseText
            });

        } catch (error) {
            console.error("Chatbot Controller Error:", error);
            if (next && typeof next === "function") {
                return next(error);
            }
            return res.status(500).json({
                success: false,
                message: error.message || "Internal Server Error"
            });
        }
    }
}

const controllerInstance = new ChatbotController();

// Export function as well as class instance for flexible router importing
const chatHandler = (req, res, next) => controllerInstance.chat(req, res, next);
chatHandler.chat = (req, res, next) => controllerInstance.chat(req, res, next);

module.exports = chatHandler;
