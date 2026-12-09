"use strict";

const jwt = require("jsonwebtoken");
const Auth = require("../../model/neet-models/auth");
const StudentProfile = require("../../model/neet-models/studentProfile");
const knowledgeBaseService = require("../../services/knowledgeBase-services/knowledgeBase.service");

async function extractUserContext(req) {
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
            const decoded = token ? jwt.decode(token) : null;
            if (decoded) {
                const studentId = decoded.student_id || decoded.id;
                let name = decoded.name || decoded.fullName || decoded.firstName || "";

                if (!name && studentId) {
                    const [profileDoc, authDoc] = await Promise.all([
                        StudentProfile.findOne({ student_id: String(studentId) })
                            .select("full_name")
                            .lean()
                            .catch(() => null),
                        Auth.findOne({
                            $or: [
                                { student_id: String(studentId) },
                                { _id: /^[0-9a-fA-F]{24}$/.test(String(studentId)) ? studentId : null }
                            ]
                        })
                            .select("firstName fullName")
                            .lean()
                            .catch(() => null)
                    ]);

                    name = profileDoc?.full_name || authDoc?.firstName || authDoc?.fullName || "";
                }

                if (name) {
                    return {
                        name: name.trim().split(" ")[0],
                        fullName: name.trim(),
                        studentId
                    };
                }
            }
        }
    } catch {
        // Non-blocking student greeting context lookup
    }
    return null;
}

exports.chat = async (req, res, next) => {
    try {
        const { prompt, model, temperature } = req.body || {};
        if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Prompt is required and must be a non-empty string.",
                code: "MISSING_PROMPT"
            });
        }

        const protocol = req.headers["x-forwarded-proto"] || req.protocol || "https";
        const host = req.headers["x-forwarded-host"] || req.get("host") || "api.mbbs.net";
        const baseUrl = `${protocol}://${host}`;

        const userContext = await extractUserContext(req);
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
        return next(error);
    }
};

exports.search = async (req, res, next) => {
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
        return res.status(200).json({ success: true, data: results });
    } catch (error) {
        return next(error);
    }
};

exports.getStats = async (req, res, next) => {
    try {
        const stats = await knowledgeBaseService.getStats();
        return res.status(200).json({ success: true, data: stats });
    } catch (error) {
        return next(error);
    }
};

exports.sync = async (req, res, next) => {
    try {
        const result = await knowledgeBaseService.sync();
        return res.status(200).json({
            success: true,
            message: result.message,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

exports.downloadFile = async (req, res, next) => {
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
        }

        const xlsxName = fileData.fileName.endsWith(".xlsx") ? fileData.fileName : `${fileData.fileName}.xlsx`;
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", `attachment; filename="${xlsxName}"`);
        return res.send(fileData.xlsxBuffer || Buffer.from(fileData.csvString, "utf-8"));
    } catch (error) {
        return next(error);
    }
};
