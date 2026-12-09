"use strict";

const knowledgeBaseService = require("../../services/knowledgeBase-services/knowledgeBaseService");

class KnowledgeBaseController {
    /**
     * Extract authenticated student name context from token
     */
    async _extractUserContext(req) {
        try {
            if (req.user) {
                const name = req.user.firstName || req.user.fullName || "";
                return {
                    name: name ? name.trim().split(" ")[0] : "",
                    fullName: req.user.fullName || "",
                    studentId: req.user.student_id || req.user.id
                };
            }

            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith("Bearer ")) {
                const token = authHeader.split(" ")[1];
                if (token) {
                    const jwt = require("jsonwebtoken");
                    const decoded = jwt.decode(token);
                    if (decoded) {
                        const Auth = require("../../models/Auth");
                        const StudentProfile = require("../../models/invite-models/StudentProfile");
                        const studentId = decoded.student_id || decoded.id;

                        let name = decoded.name || decoded.fullName || decoded.firstName || "";
                        if (!name && studentId) {
                            const [profileDoc, authDoc] = await Promise.all([
                                StudentProfile.findOne({
                                    $or: [
                                        { studentId: String(studentId) },
                                        { student_id: String(studentId) }
                                    ]
                                }).select("personal.firstName personal.fullName").lean().catch(() => null),
                                Auth.findOne({
                                    $or: [
                                        { student_id: String(studentId) },
                                        { _id: String(studentId).match(/^[0-9a-fA-F]{24}$/) ? studentId : null }
                                    ]
                                }).select("firstName fullName").lean().catch(() => null)
                            ]);

                            name = profileDoc?.personal?.firstName || profileDoc?.personal?.fullName || authDoc?.firstName || authDoc?.fullName || "";
                        }

                        if (name) {
                            const firstName = name.trim().split(" ")[0];
                            return {
                                name: firstName,
                                fullName: name.trim(),
                                studentId
                            };
                        }
                    }
                }
            }
        } catch (e) {
            // Non-blocking fallback
        }
        return null;
    }

    /**
     * Ask grounded KnowledgeBase AI using KNOWLEDGEBASE_API_KEY
     * POST /api/v1/knowledge-base/chat
     */
    async chat(req, res, next) {
        try {
            const { prompt, model, temperature } = req.body || {};

            if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Prompt is required and must be a non-empty string.",
                    code: "MISSING_PROMPT"
                });
            }

            const protocol = req.headers["x-forwarded-proto"] || req.protocol || "http";
            const host = req.headers["x-forwarded-host"] || req.get("host") || "localhost:5000";
            const baseUrl = `${protocol}://${host}`;

            const userContext = await this._extractUserContext(req);
            const result = await knowledgeBaseService.chat(prompt, { model, temperature, userContext, baseUrl });

            return res.status(200).json({
                success: true,
                data: result
            });
        } catch (error) {
            console.error("KnowledgeBase Controller Chat Error:", error);
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    success: false,
                    message: error.message,
                    code: error.code || "KNOWLEDGE_BASE_ERROR"
                });
            }
            if (next && typeof next === "function") {
                return next(error);
            }
            return res.status(500).json({
                success: false,
                message: error.message || "Internal Knowledge Base Error",
                code: "INTERNAL_ERROR"
            });
        }
    }

    /**
     * Search directly in CSE database knowledge
     * GET /api/v1/knowledge-base/search?q=...
     */
    async search(req, res, next) {
        try {
            const query = req.query.q || req.query.query || "";
            const limit = req.query.limit || 10;

            if (!query || typeof query !== "string" || !query.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Query parameter 'q' is required.",
                    code: "MISSING_QUERY"
                });
            }

            const results = await knowledgeBaseService.search(query.trim(), limit);

            return res.status(200).json({
                success: true,
                data: results
            });
        } catch (error) {
            console.error("KnowledgeBase Controller Search Error:", error);
            if (next && typeof next === "function") {
                return next(error);
            }
            return res.status(500).json({
                success: false,
                message: error.message || "Internal Search Error"
            });
        }
    }

    /**
     * Get knowledge base statistics and counts
     * GET /api/v1/knowledge-base/stats
     */
    async getStats(req, res, next) {
        try {
            const stats = await knowledgeBaseService.getStats();

            return res.status(200).json({
                success: true,
                data: stats
            });
        } catch (error) {
            console.error("KnowledgeBase Controller Stats Error:", error);
            if (next && typeof next === "function") {
                return next(error);
            }
            return res.status(500).json({
                success: false,
                message: error.message || "Internal Stats Error"
            });
        }
    }

    /**
     * Sync and refresh knowledge base from MongoDB CSE database
     * POST /api/v1/knowledge-base/sync
     */
    async sync(req, res, next) {
        try {
            const result = await knowledgeBaseService.sync();

            return res.status(200).json({
                success: true,
                message: result.message,
                data: result
            });
        } catch (error) {
            console.error("KnowledgeBase Controller Sync Error:", error);
            if (next && typeof next === "function") {
                return next(error);
            }
            return res.status(500).json({
                success: false,
                message: error.message || "Internal Sync Error"
            });
        }
    }

    /**
     * Download generated Excel or CSV file
     * GET /api/v1/knowledge-base/download/:fileId?format=xlsx|csv
     */
    async downloadFile(req, res, next) {
        try {
            const { fileId } = req.params;
            const format = (req.query.format || "xlsx").toLowerCase();

            const fileData = knowledgeBaseService.getDownloadFile(fileId);
            if (!fileData) {
                return res.status(404).json({
                    success: false,
                    message: "Download session expired or file not found. Please ask the AI to regenerate your file.",
                    code: "FILE_NOT_FOUND"
                });
            }

            if (format === "csv") {
                const csvName = fileData.fileName.replace(/\.xlsx$/i, ".csv");
                res.setHeader("Content-Type", "text/csv; charset=utf-8");
                res.setHeader("Content-Disposition", `attachment; filename="${csvName}"`);
                return res.send(fileData.csvString);
            } else {
                const xlsxName = fileData.fileName.endsWith(".xlsx") ? fileData.fileName : `${fileData.fileName}.xlsx`;
                res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
                res.setHeader("Content-Disposition", `attachment; filename="${xlsxName}"`);
                return res.send(fileData.xlsxBuffer);
            }
        } catch (error) {
            console.error("KnowledgeBase Controller Download Error:", error);
            if (next && typeof next === "function") {
                return next(error);
            }
            return res.status(500).json({
                success: false,
                message: error.message || "Internal Download Error"
            });
        }
    }
}

const controllerInstance = new KnowledgeBaseController();

module.exports = controllerInstance;
