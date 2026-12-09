"use strict";

const crypto = require("crypto");
const ExcelJS = require("exceljs");
const mongoose = require("mongoose");
const { getKnowledgeAi } = require("../../config/knowledgeBase");
const baseSystemPrompt = require("../../prompts/knowledgeBase-prompts/knowledgeBasePrompt");
const { cseConnection, connectDatabases } = require("../../config/database");

const DESTINATION_ALIASES = [
    { match: ["australia", "australian"], name: "Australian_Medical_Universities" },
    { match: ["georgia"], name: "Georgia_Medical_Universities" },
    { match: ["russia"], name: "Russian_Medical_Universities" },
    { match: ["uzbekistan"], name: "Uzbekistan_Medical_Universities" },
    { match: ["kazakhstan"], name: "Kazakhstan_Medical_Universities" },
    { match: ["philippines"], name: "Philippines_Medical_Universities" },
    { match: ["uk", "britain"], name: "UK_Medical_Universities" },
    { match: ["usa", "america"], name: "USA_Medical_Universities" }
];

class KnowledgeBaseService {
    constructor() {
        this._fileStore = new Map();
        this._cache = {
            countries: [],
            universities: [],
            courses: [],
            courseRequirements: [],
            countryQuestions: [],
            sources: [],
            countryMap: new Map(),
            universityMap: new Map(),
            unisByCountryMap: new Map(),
            coursesByUniMap: new Map(),
            requirementsByCourseMap: new Map(),
            sourcesByUniMap: new Map(),
            questionsByCountryMap: new Map(),
            summaryText: "",
            lastLoadedAt: null
        };
        this.CACHE_TTL_MS = 10 * 60 * 1000;
    }

    createDownloadSession(xlsxBuffer, csvString, fileName) {
        const fileId = crypto.randomBytes(8).toString("hex");
        this._fileStore.set(fileId, {
            xlsxBuffer,
            csvString,
            fileName,
            createdAt: Date.now()
        });

        const TWO_HOURS = 2 * 60 * 60 * 1000;
        const now = Date.now();
        for (const [id, item] of this._fileStore.entries()) {
            if (now - item.createdAt > TWO_HOURS) {
                this._fileStore.delete(id);
            }
        }
        return fileId;
    }

    getDownloadFile(fileId) {
        return this._fileStore.get(fileId) || null;
    }

    async loadKnowledge(force = false) {
        const now = Date.now();
        if (!force && this._cache.lastLoadedAt && (now - this._cache.lastLoadedAt < this.CACHE_TTL_MS)) {
            return this._cache;
        }

        try {
            let db = cseConnection && cseConnection.db ? cseConnection.db : null;
            if (!db && mongoose.connection && mongoose.connection.readyState === 1) {
                db = mongoose.connection.useDb("CSE");
            }
            if (!db && process.env.CONNECTION_STRING) {
                try {
                    await connectDatabases();
                    db = (cseConnection && cseConnection.db) ||
                        (mongoose.connection && mongoose.connection.readyState === 1 ? mongoose.connection.useDb("CSE") : null);
                } catch {
                    // Handled below when db remains unavailable
                }
            }

            if (!db) {
                return this._cache;
            }

            const [countries, universities, courses, courseRequirements, countryQuestions, sources] = await Promise.all([
                db.collection("countries").find({ status: { $ne: "INACTIVE" } }).toArray(),
                db.collection("universities").find({ status: { $ne: "INACTIVE" } }).toArray(),
                db.collection("courses").find({ status: { $ne: "INACTIVE" } }).toArray(),
                db.collection("course-requirement").find({ status: { $ne: "INACTIVE" } }).toArray(),
                db.collection("country-questions").find({ status: { $ne: "INACTIVE" } }).toArray(),
                db.collection("sources").find({ status: { $ne: "INACTIVE" } }).toArray()
            ]);

            const countryMap = new Map();
            const universityMap = new Map();
            const unisByCountryMap = new Map();
            const coursesByUniMap = new Map();
            const requirementsByCourseMap = new Map();
            const sourcesByUniMap = new Map();
            const questionsByCountryMap = new Map();

            countries.forEach((c) => {
                const idStr = String(c._id);
                countryMap.set(idStr, c);
                if (c.name) countryMap.set(c.name.toLowerCase(), c);
                if (c.country_code) countryMap.set(c.country_code.toLowerCase(), c);
                unisByCountryMap.set(idStr, []);
                questionsByCountryMap.set(idStr, []);
            });

            countryQuestions.forEach((q) => {
                if (q.country_id) {
                    const cId = String(q.country_id);
                    if (!questionsByCountryMap.has(cId)) questionsByCountryMap.set(cId, []);
                    questionsByCountryMap.get(cId).push(q);
                }
            });

            courseRequirements.forEach((req) => {
                if (req.course_id) {
                    requirementsByCourseMap.set(String(req.course_id), req);
                }
            });

            sources.forEach((src) => {
                if (src.university_id) {
                    const uId = String(src.university_id);
                    if (!sourcesByUniMap.has(uId)) sourcesByUniMap.set(uId, []);
                    sourcesByUniMap.get(uId).push(src);
                }
            });

            courses.forEach((crs) => {
                if (crs.university_id) {
                    const uId = String(crs.university_id);
                    if (!coursesByUniMap.has(uId)) coursesByUniMap.set(uId, []);
                    coursesByUniMap.get(uId).push(crs);
                }
            });

            universities.forEach((u) => {
                const uId = String(u._id);
                universityMap.set(uId, u);
                if (u.name) universityMap.set(u.name.toLowerCase(), u);
                if (u.short_name) universityMap.set(u.short_name.toLowerCase(), u);

                if (u.country_id) {
                    const cId = String(u.country_id);
                    if (!unisByCountryMap.has(cId)) unisByCountryMap.set(cId, []);
                    unisByCountryMap.get(cId).push(u);
                }
            });

            let summary = "### CSE MEDICAL DATABASE KNOWLEDGE BASE OVERVIEW\n\n";
            summary += `• Indexed Countries: ${countries.length}\n`;
            summary += `• Medical Universities: ${universities.length}\n`;
            summary += `• Degree Programs: ${courses.length}\n`;
            summary += `• Course Admission Requirements: ${courseRequirements.length}\n`;
            summary += `• Country Admission Questions & Assessments: ${countryQuestions.length}\n`;
            summary += `• Verified University Sources & Links: ${sources.length}\n\n`;
            summary += "#### KEY DESTINATIONS DIRECTORY:\n";

            countries.forEach((c) => {
                const cUnis = unisByCountryMap.get(String(c._id)) || [];
                if (cUnis.length > 0) {
                    summary += `• **${c.name}** (${c.currency || "USD"}): ${cUnis.length} universities. ${c.avg_cost_range ? `Avg Cost: ${c.avg_cost_range}. ` : ""}\n`;
                }
            });

            this._cache = {
                countries,
                universities,
                courses,
                courseRequirements,
                countryQuestions,
                sources,
                countryMap,
                universityMap,
                unisByCountryMap,
                coursesByUniMap,
                requirementsByCourseMap,
                sourcesByUniMap,
                questionsByCountryMap,
                summaryText: summary,
                lastLoadedAt: now
            };

            return this._cache;
        } catch (error) {
            console.error("Failed to load Knowledge Base from CSE database:", error.message);
            return this._cache;
        }
    }

    async searchRelevantContext(query) {
        await this.loadKnowledge();
        if (!query) return "";

        const q = String(query).toLowerCase();
        const matchedCountries = this._cache.countries.filter((c) =>
            (c.name && q.includes(c.name.toLowerCase())) ||
            (c.country_code && q.includes(c.country_code.toLowerCase()))
        );

        const matchedCountryIds = new Set(matchedCountries.map((c) => String(c._id)));
        const matchedUnisMap = new Map();

        for (const cId of matchedCountryIds) {
            const countryUnis = this._cache.unisByCountryMap.get(cId) || [];
            countryUnis.forEach((u) => matchedUnisMap.set(String(u._id), u));
        }

        this._cache.universities.forEach((u) => {
            const name = (u.name || "").toLowerCase();
            const shortName = (u.short_name || "").toLowerCase();
            const city = (u.city || "").toLowerCase();
            if ((name && q.includes(name)) || (shortName && q.includes(shortName)) || (city && q.includes(city))) {
                matchedUnisMap.set(String(u._id), u);
            }
        });

        if (matchedUnisMap.size === 0 && /\b(university|college|details|one|recommend|excel|xlsx|csv|export|table)\b/i.test(q)) {
            const topUnis = this._cache.universities
                .filter((u) => u.official_website || (this._cache.sourcesByUniMap.get(String(u._id)) || []).length > 0)
                .slice(0, 12);
            topUnis.forEach((u) => matchedUnisMap.set(String(u._id), u));
            if (matchedUnisMap.size === 0) {
                this._cache.universities.slice(0, 10).forEach((u) => matchedUnisMap.set(String(u._id), u));
            }
        }

        const matchedUnis = Array.from(matchedUnisMap.values()).slice(0, 15);
        let context = "";

        if (matchedCountries.length > 0) {
            context += "\n### MATCHED DESTINATION COUNTRIES & ADMISSION PATHWAYS:\n";
            matchedCountries.forEach((c) => {
                const totalUnis = (this._cache.unisByCountryMap.get(String(c._id)) || []).length;
                const cQuestions = (this._cache.questionsByCountryMap.get(String(c._id)) || []).slice(0, 4);
                const qList = cQuestions.map((qk) => qk.question).filter(Boolean).join("; ");

                context += `• **${c.name}** [Currency: ${c.currency || "USD"}, ${totalUnis} Universities Indexed]\n  Cost Range: ${c.avg_cost_range || "Standard International Fee"}.\n  ${qList ? `Admission Criteria Topics: ${qList}\n` : ""}\n`;
            });
        }

        if (matchedUnis.length > 0) {
            context += "\n### MATCHED UNIVERSITIES, OFFICIAL WEBSITES, PROGRAMS & REQUIREMENTS:\n";
            matchedUnis.forEach((u) => {
                const countryName = (u.country_id && this._cache.countryMap.has(String(u.country_id)))
                    ? this._cache.countryMap.get(String(u.country_id)).name
                    : "International";
                const rankStr = u.world_rank && u.world_rank < 9999
                    ? `World Rank: ${u.world_rank}`
                    : (u.ranking?.rank ? `QS Rank: ${u.ranking.rank}` : "");
                const typeStr = u.type ? `Type: ${u.type}` : "";
                const websiteStr = u.official_website ? `[Official Website: ${u.official_website}]` : "";
                const feeStr = u.annual_tuition_fee_usd
                    ? `Annual Tuition: $${u.annual_tuition_fee_usd} USD`
                    : (u.total_package_usd ? `Total Package: $${u.total_package_usd} USD` : "");

                const uSources = (this._cache.sourcesByUniMap.get(String(u._id)) || []).slice(0, 2);
                const sourceLinks = uSources.map((s) => (s.url ? `${s.title || "Course Portal"}: ${s.url}` : "")).filter(Boolean).join("; ");
                const sourceStr = sourceLinks ? `[Verified Sources: ${sourceLinks}]` : "";

                const uCourses = this._cache.coursesByUniMap.get(String(u._id)) || [];
                const programDetails = [];
                uCourses.slice(0, 3).forEach((crs) => {
                    const req = this._cache.requirementsByCourseMap.get(String(crs._id));
                    let reqStr = "";
                    if (req) {
                        const eng = req.english_requirements?.tests?.IELTS?.overall ? `IELTS: ${req.english_requirements.tests.IELTS.overall}` : "";
                        const subjects = (req.academic_requirements?.required_subjects || []).join(", ");
                        const entranceTests = [];
                        if (req.selection_requirements?.UCAT?.required) entranceTests.push("UCAT");
                        if (req.selection_requirements?.ISAT?.required) entranceTests.push("ISAT");
                        if (req.selection_requirements?.MCAT?.required) entranceTests.push("MCAT");
                        if (req.selection_requirements?.MMI?.required) entranceTests.push("MMI Interview");
                        reqStr = ` [${eng ? `${eng}, ` : ""}${subjects ? `Subjects: ${subjects}, ` : ""}${entranceTests.length ? `Exams: ${entranceTests.join("/")}` : ""}]`;
                    }
                    programDetails.push(`${crs.program_name} (${crs.degree || "MBBS"}, ${crs.duration?.value || 6} ${crs.duration?.unit || "Years"})${reqStr}`);
                });

                context += `• **${u.name}** (${countryName}${u.city ? `, ${u.city}` : ""})\n  ${rankStr ? `[${rankStr}] ` : ""}${typeStr ? `[${typeStr}] ` : ""}${feeStr ? `[${feeStr}] ` : ""}${websiteStr ? `${websiteStr} ` : ""}${sourceStr ? `${sourceStr} ` : ""}\n  ${programDetails.length ? `Programs: ${programDetails.join("; ")}\n` : ""}\n`;
            });
        }

        return context;
    }

    async chat(prompt, options = {}) {
        if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
            const error = new Error("Prompt is required and must be a non-empty string.");
            error.statusCode = 400;
            throw error;
        }

        const trimmedPrompt = prompt.trim();

        const isGreetingQuery = (text) => {
            const clean = text.toLowerCase().replace(/[^a-z\s]/g, "").trim();
            if (!clean || clean.length > 35) return false;
            const greetingStarts = /^(hi|hello|hey|greetings|howdy|sup|good\s+(?:morning|afternoon|evening))\b/;
            const queryKeywords = /\b(what|why|where|when|which|how\s+much|how\s+many|fee|fees|cost|eligibility|university|universities|college|colleges|cutoff|exam|neet|ucat|isat|mcat|gamsat|download|export|xlsx|csv|admission|study\s+plan)\b/;
            return greetingStarts.test(clean) && !queryKeywords.test(clean);
        };

        if (isGreetingQuery(trimmedPrompt)) {
            const studentName = options.userContext?.name ? ` ${options.userContext.name}` : "";
            return {
                prompt: trimmedPrompt,
                response: `Hello${studentName}! 👋 How can I help you with your medical studies, exams, or university admissions today?`,
                exportableTable: null,
                fileDownload: null,
                fileDownloads: null,
                groundedSourcesCount: {
                    countries: this._cache.countries.length,
                    universities: this._cache.universities.length,
                    courses: this._cache.courses.length,
                    courseRequirements: this._cache.courseRequirements.length,
                    countryQuestions: this._cache.countryQuestions.length,
                    sources: this._cache.sources.length
                }
            };
        }

        await this.loadKnowledge();
        const specificContext = await this.searchRelevantContext(trimmedPrompt);

        let userContextSection = "";
        if (options.userContext && (options.userContext.name || options.userContext.fullName)) {
            userContextSection = `\n# AUTHENTICATED STUDENT CONTEXT\nStudent Name: ${options.userContext.name || options.userContext.fullName}\nFull Name: ${options.userContext.fullName || options.userContext.name}\nStudent ID: ${options.userContext.studentId || ""}\n`;
        }

        const dynamicSystemInstruction = `
${baseSystemPrompt}

${userContextSection}
${specificContext || this._cache.summaryText}

# INSTRUCTIONS FOR THIS QUERY:
1. NEVER use the word "database" anywhere in your response.
2. STRICT MEDICAL DOMAIN SCOPE: You are EXCLUSIVELY a medical education (MBBS, BDS), medical entrance examinations (NEET, UCAT, GAMSAT, MCAT, IMAT, USMLE, PLAB), and medical study abroad assistant.
   - If the user asks about Python, programming, coding, software engineering, cryptocurrency, gaming, or any non-medical topic: POLITELY REFUSE and state that you are specialized exclusively in MBBS, BDS, medical admissions, exams, and study abroad. NEVER write code for Python or general programming.
3. MANDATORY LINK RULE: EVERY SINGLE university mentioned in your response (in tables, lists, or cards) MUST have its exact official website link directly attached (e.g. [University Name](https://...) or 🌐 **Official Website:** [University Portal](https://...)). Never omit links or group them into a partial footnote.
4. If the student asks about universities, MBBS abroad, eligibility, tuition, or exams, give a well-structured, comprehensive answer with clear headings, bullet points, and transparent advice styled like Claude, Gemini, and ChatGPT.
5. If a specific detail is not in the localized list above, use your deep medical and admissions knowledge to provide an accurate, helpful answer.
`;

        const candidateModels = [
            options.model,
            "gemini-3.1-flash-lite",
            process.env.GEMINI_MODEL || "gemini-3.6-flash",
            process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash"
        ].filter(Boolean);

        const uniqueModels = Array.from(new Set(candidateModels));
        const knowledgeAi = getKnowledgeAi();
        let response = null;
        let lastError = null;

        for (const modelName of uniqueModels) {
            try {
                response = await knowledgeAi.models.generateContent({
                    model: modelName,
                    config: {
                        systemInstruction: dynamicSystemInstruction,
                        temperature: options.temperature !== undefined ? options.temperature : 0.3,
                        maxOutputTokens: options.maxOutputTokens || 1000
                    },
                    contents: trimmedPrompt
                });
                if (response && response.text) {
                    break;
                }
            } catch (err) {
                lastError = err;
                console.warn(`KnowledgeBase model ${modelName} encountered error (${err.message}). Trying fallback model...`);
            }
        }

        if (!response || !response.text) {
            if (lastError) throw lastError;
            const error = new Error("Failed to generate knowledge base response.");
            error.statusCode = 500;
            throw error;
        }

        const { formattedText, exportableTable, fileDownload, fileDownloads } =
            await this._processMarkdownAndExports(response.text || "", prompt, options.baseUrl);

        return {
            prompt: trimmedPrompt,
            response: formattedText,
            exportableTable: exportableTable || null,
            fileDownload: fileDownload || null,
            fileDownloads: fileDownloads || null,
            groundedSourcesCount: {
                countries: this._cache.countries.length,
                universities: this._cache.universities.length,
                courses: this._cache.courses.length,
                courseRequirements: this._cache.courseRequirements.length,
                countryQuestions: this._cache.countryQuestions.length,
                sources: this._cache.sources.length
            }
        };
    }

    async _buildXlsxBuffer(headers, rows) {
        try {
            const workbook = new ExcelJS.Workbook();
            const sheet = workbook.addWorksheet("Medical_Universities");
            sheet.columns = headers.map((header) => ({
                header,
                key: header,
                width: Math.max(header.length, ...rows.map((r) => String(r[header] || "").length), 10) + 2
            }));
            rows.forEach((row) => sheet.addRow(row));
            const buffer = await workbook.xlsx.writeBuffer();
            return Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
        } catch {
            return null;
        }
    }

    async _processMarkdownAndExports(text, query = "", baseUrl = "") {
        if (!text) return { formattedText: "", exportableTable: null, fileDownload: null, fileDownloads: null };
        let formatted = text.replace(/\\`\\`\\`/g, "```");

        formatted = formatted.replace(/(?:💡\s*)?(?:How to use this(?:\s+data)?|Steps to use|How to open|How to save):?[\r\n]+(?:[ \t]*(?:(?:\d+\.|\*|-|•)\s*)?(?:Copy the text|Open Notepad|Open TextEdit|Paste the (?:content|text)|Save (?:the file|as)|Double-click|Open the file)[^\r\n]*[\r\n]*)+/gi, "\n\n");

        const csvMatch = formatted.match(/```(?:csv|text)?\s*\n([\s\S]*?)\n```/i);
        let fileDownload = null;
        let fileDownloads = null;
        let exportableTable = null;

        if (csvMatch && csvMatch[1] && csvMatch[1].includes(",")) {
            const csvContent = csvMatch[1].trim();
            const lines = csvContent.split("\n").filter((l) => l.trim().length > 0);

            if (lines.length >= 2) {
                const headers = lines[0].split(",").map((h) => h.trim().replace(/^["']|["']$/g, ""));
                const rows = lines.slice(1).map((line) => {
                    const cols = line.split(",").map((c) => c.trim().replace(/^["']|["']$/g, ""));
                    const rowObj = {};
                    headers.forEach((h, i) => {
                        rowObj[h] = cols[i] || "";
                    });
                    return rowObj;
                });

                const qLower = String(query).toLowerCase();
                const matchedDest = DESTINATION_ALIASES.find((d) => d.match.some((kw) => qLower.includes(kw)));
                const baseName = matchedDest ? matchedDest.name : "Medical_Universities_Comparison";

                const xlsxFileName = `${baseName}.xlsx`;
                const csvFileName = `${baseName}.csv`;

                const xlsxBuffer = await this._buildXlsxBuffer(headers, rows);
                const xlsxDataUrl = xlsxBuffer
                    ? `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${xlsxBuffer.toString("base64")}`
                    : "";

                const fileId = this.createDownloadSession(xlsxBuffer, csvContent, xlsxFileName);
                const base = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
                const endpointXlsxUrl = `${base}/api/v1/knowledge-base/download/${fileId}?format=xlsx`;
                const endpointCsvUrl = `${base}/api/v1/knowledge-base/download/${fileId}?format=csv`;
                const csvDataUrl = `data:text/csv;charset=utf-8,${encodeURIComponent(csvContent)}`;

                const xlsxDownload = {
                    fileName: xlsxFileName,
                    format: "xlsx",
                    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    downloadUrl: endpointXlsxUrl,
                    dataUrl: xlsxDataUrl
                };

                const csvDownload = {
                    fileName: csvFileName,
                    format: "csv",
                    mimeType: "text/csv",
                    downloadUrl: endpointCsvUrl,
                    dataUrl: csvDataUrl,
                    content: csvContent
                };

                fileDownloads = { xlsx: xlsxDownload, csv: csvDownload };
                const prefersXlsx = /\b(xlsx|excel|xls|sheet)\b/i.test(qLower);
                fileDownload = prefersXlsx && xlsxBuffer ? xlsxDownload : csvDownload;
                exportableTable = { headers, rows, csv: csvContent, rowCount: rows.length };

                const displayHeaders = headers.map((h) => h.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim());
                const tableHeader = `| ${displayHeaders.join(" | ")} |`;
                const tableSeparator = `|${displayHeaders.map(() => " :--- ").join("|")}|`;
                const tableRows = rows.slice(0, 15).map((r) => `| ${headers.map((h) => String(r[h] || "-").replace(/\|/g, "/").trim()).join(" | ")} |`).join("\n");
                const previewTable = `${tableHeader}\n${tableSeparator}\n${tableRows}\n\n`;

                let downloadHeader = "📥 **Download Spreadsheet**\n";
                if (xlsxBuffer) {
                    downloadHeader += `- 📊 **[Download Excel (.xlsx)](${endpointXlsxUrl})**\n`;
                }
                downloadHeader += `- 📄 **[Download CSV (.csv)](${endpointCsvUrl})**\n\n`;

                formatted = formatted.replace(csvMatch[0], `\n\n${downloadHeader}${previewTable}`);
            }
        }

        formatted = this._formatMarkdownTables(formatted);
        formatted = formatted.replace(/^#{1,6}\s*(.+)$/gm, (_match, p1) => {
            const cleanTitle = p1.trim();
            return (cleanTitle.startsWith("**") && cleanTitle.endsWith("**")) ? cleanTitle : `**${cleanTitle}**`;
        });
        formatted = formatted.replace(/\bRank\s*#(\d+)\b/gi, "Rank $1");
        formatted = formatted.replace(/#(\d+)\b/g, "No. $1");
        formatted = formatted.replace(/(?:^|\n)(?:📊\s*)?Summary Table\s*\n/gi, "\n");
        formatted = formatted.replace(/\n{3,}/g, "\n\n").trim();

        return { formattedText: formatted, exportableTable, fileDownload, fileDownloads };
    }

    _formatMarkdownTables(text) {
        if (!text) return "";
        const tableRegex = /(?:^|\n)(\|[^\n]+\|\n\|[\s:-|-]+\|\n(?:\|[^\n]+\|\n?)+)/g;
        return text.replace(tableRegex, (_match, tableBlock) => {
            try {
                const lines = tableBlock.trim().split("\n");
                if (lines.length < 3) return tableBlock;

                const headers = lines[0].split("|").map((h) => h.trim()).filter(Boolean);
                const separatorLine = `|${headers.map(() => " :--- ").join("|")}|`;
                const headerLine = `| ${headers.join(" | ")} |`;

                const rowLines = lines.slice(2).map((line) => {
                    const cols = line.split("|").map((c) => c.trim()).slice(1, -1);
                    if (cols.length === 0) return "";
                    return `| ${headers.map((_, i) => (cols[i] !== undefined ? cols[i] : "-")).join(" | ")} |`;
                }).filter(Boolean);

                return `\n\n${headerLine}\n${separatorLine}\n${rowLines.join("\n")}\n\n`;
            } catch {
                return tableBlock;
            }
        });
    }

    async getStats() {
        const data = await this.loadKnowledge();
        return {
            status: "HEALTHY",
            database: "CSE",
            lastLoadedAt: data.lastLoadedAt ? new Date(data.lastLoadedAt).toISOString() : null,
            totalCountries: data.countries.length,
            totalUniversities: data.universities.length,
            totalCourses: data.courses.length,
            totalCourseRequirements: data.courseRequirements.length,
            totalCountryQuestions: data.countryQuestions.length,
            totalVerifiedSources: data.sources.length,
            countries: data.countries.map((c) => ({
                id: c._id,
                name: c.name,
                country_code: c.country_code,
                currency: c.currency,
                avg_cost_range: c.avg_cost_range,
                universityCount: (data.unisByCountryMap.get(String(c._id)) || []).length,
                questionCount: (data.questionsByCountryMap.get(String(c._id)) || []).length
            }))
        };
    }

    async search(query, limit = 10) {
        if (!query || typeof query !== "string") {
            return { query: "", results: [] };
        }

        await this.loadKnowledge();
        const q = query.toLowerCase().trim();
        const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);

        const matchedUnis = this._cache.universities.filter((u) => {
            const name = (u.name || "").toLowerCase();
            const shortName = (u.short_name || "").toLowerCase();
            const city = (u.city || "").toLowerCase();
            const countryName = (u.country_id && this._cache.countryMap.has(String(u.country_id)))
                ? this._cache.countryMap.get(String(u.country_id)).name.toLowerCase()
                : "";
            return name.includes(q) || shortName.includes(q) || city.includes(q) || countryName.includes(q);
        }).slice(0, safeLimit).map((u) => {
            const country = (u.country_id && this._cache.countryMap.has(String(u.country_id)))
                ? this._cache.countryMap.get(String(u.country_id)).name
                : null;
            const courses = (this._cache.coursesByUniMap.get(String(u._id)) || []).map((crs) => {
                const req = this._cache.requirementsByCourseMap.get(String(crs._id));
                return {
                    program_name: crs.program_name,
                    degree: crs.degree,
                    duration: crs.duration,
                    language: crs.language,
                    requirements: req ? {
                        ielts: req.english_requirements?.tests?.IELTS,
                        required_subjects: req.academic_requirements?.required_subjects,
                        selection: req.selection_requirements
                    } : null
                };
            });
            const sources = (this._cache.sourcesByUniMap.get(String(u._id)) || []).map((s) => ({
                title: s.title,
                url: s.url,
                type: s.source_type
            }));

            return {
                id: u._id,
                name: u.name,
                short_name: u.short_name,
                city: u.city,
                country,
                type: u.type,
                official_website: u.official_website,
                world_rank: u.world_rank,
                annual_tuition_fee_usd: u.annual_tuition_fee_usd,
                total_package_usd: u.total_package_usd,
                programs: courses,
                sources,
                description: u.description
            };
        });

        const matchedCountries = this._cache.countries.filter((c) =>
            (c.name && c.name.toLowerCase().includes(q)) ||
            (c.country_code && c.country_code.toLowerCase().includes(q))
        ).map((c) => ({
            id: c._id,
            name: c.name,
            country_code: c.country_code,
            currency: c.currency,
            avg_cost_range: c.avg_cost_range,
            totalUniversities: (this._cache.unisByCountryMap.get(String(c._id)) || []).length,
            totalQuestions: (this._cache.questionsByCountryMap.get(String(c._id)) || []).length,
            description: c.description
        }));

        return {
            query,
            totalMatchedUniversities: matchedUnis.length,
            totalMatchedCountries: matchedCountries.length,
            universities: matchedUnis,
            countries: matchedCountries
        };
    }

    async sync() {
        const data = await this.loadKnowledge(true);
        return {
            success: true,
            message: "Knowledge base synchronized successfully with all CSE database collections.",
            syncedAt: new Date().toISOString(),
            stats: {
                countries: data.countries.length,
                universities: data.universities.length,
                courses: data.courses.length,
                courseRequirements: data.courseRequirements.length,
                countryQuestions: data.countryQuestions.length,
                sources: data.sources.length
            }
        };
    }
}

module.exports = new KnowledgeBaseService();
