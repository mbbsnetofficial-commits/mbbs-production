"use strict";

const XLSX = require("xlsx");
const mongoose = require("mongoose");
const knowledgeAi = require("../../config/knowledgeBase");
const baseSystemPrompt = require("../../prompts/knowledgeBase-prompts/knowledgeBasePrompt");
const { cseConnection } = require("../../config/database");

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
        this.CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes cache TTL
    }

    /**
     * Store generated export files in memory for clean HTTP endpoint downloads
     */
    createDownloadSession(xlsxBuffer, csvString, fileName) {
        const crypto = require("crypto");
        const fileId = crypto.randomBytes(8).toString("hex");
        this._fileStore.set(fileId, {
            xlsxBuffer,
            csvString,
            fileName,
            createdAt: Date.now()
        });

        // Purge sessions older than 2 hours
        const TWO_HOURS = 2 * 60 * 60 * 1000;
        const now = Date.now();
        for (const [id, item] of this._fileStore.entries()) {
            if (now - item.createdAt > TWO_HOURS) {
                this._fileStore.delete(id);
            }
        }
        return fileId;
    }

    /**
     * Retrieve cached download file
     */
    getDownloadFile(fileId) {
        return this._fileStore.get(fileId) || null;
    }

    /**
     * Load or refresh all collections from the CSE MongoDB database
     */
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
                    const { connectDatabases } = require("../../config/database");
                    await connectDatabases();
                    db = (cseConnection && cseConnection.db) || (mongoose.connection && mongoose.connection.readyState === 1 ? mongoose.connection.useDb("CSE") : null);
                } catch (connErr) {
                    // Handled gracefully below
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

            countries.forEach(c => {
                const idStr = String(c._id);
                countryMap.set(idStr, c);
                countryMap.set(c.name.toLowerCase(), c);
                if (c.country_code) countryMap.set(c.country_code.toLowerCase(), c);
                unisByCountryMap.set(idStr, []);
                questionsByCountryMap.set(idStr, []);
            });

            countryQuestions.forEach(q => {
                if (q.country_id) {
                    const cId = String(q.country_id);
                    if (!questionsByCountryMap.has(cId)) {
                        questionsByCountryMap.set(cId, []);
                    }
                    questionsByCountryMap.get(cId).push(q);
                }
            });

            courseRequirements.forEach(req => {
                if (req.course_id) {
                    requirementsByCourseMap.set(String(req.course_id), req);
                }
            });

            sources.forEach(src => {
                if (src.university_id) {
                    const uId = String(src.university_id);
                    if (!sourcesByUniMap.has(uId)) {
                        sourcesByUniMap.set(uId, []);
                    }
                    sourcesByUniMap.get(uId).push(src);
                }
            });

            courses.forEach(crs => {
                if (crs.university_id) {
                    const uId = String(crs.university_id);
                    if (!coursesByUniMap.has(uId)) {
                        coursesByUniMap.set(uId, []);
                    }
                    coursesByUniMap.get(uId).push(crs);
                }
            });

            universities.forEach(u => {
                const uId = String(u._id);
                universityMap.set(uId, u);
                universityMap.set(u.name.toLowerCase(), u);
                if (u.short_name) universityMap.set(u.short_name.toLowerCase(), u);

                if (u.country_id) {
                    const cId = String(u.country_id);
                    if (!unisByCountryMap.has(cId)) {
                        unisByCountryMap.set(cId, []);
                    }
                    unisByCountryMap.get(cId).push(u);
                }
            });

            // Build master overview summary
            let summary = "### CSE MEDICAL DATABASE KNOWLEDGE BASE OVERVIEW\n\n";
            summary += `• Indexed Countries: ${countries.length}\n`;
            summary += `• Medical Universities: ${universities.length}\n`;
            summary += `• Degree Programs: ${courses.length}\n`;
            summary += `• Course Admission Requirements: ${courseRequirements.length}\n`;
            summary += `• Country Admission Questions & Assessments: ${countryQuestions.length}\n`;
            summary += `• Verified University Sources & Links: ${sources.length}\n\n`;

            summary += "#### KEY DESTINATIONS DIRECTORY:\n";
            countries.forEach(c => {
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

    /**
     * Search and compile relevant multi-collection knowledge context based on user query
     */
    async searchRelevantContext(query) {
        await this.loadKnowledge();
        if (!query) return "";

        const q = String(query).toLowerCase();
        
        // 1. Identify matched countries
        const matchedCountries = this._cache.countries.filter(c => 
            q.includes(c.name.toLowerCase()) || (c.country_code && q.includes(c.country_code.toLowerCase()))
        );

        const matchedCountryIds = new Set(matchedCountries.map(c => String(c._id)));

        // 2. Identify matched universities (by country membership OR name/city/keywords)
        const matchedUnisMap = new Map();

        // Add all universities belonging to matched countries
        for (const cId of matchedCountryIds) {
            const countryUnis = this._cache.unisByCountryMap.get(cId) || [];
            countryUnis.forEach(u => matchedUnisMap.set(String(u._id), u));
        }

        // Add direct keyword matches
        this._cache.universities.forEach(u => {
            const name = (u.name || "").toLowerCase();
            const shortName = (u.short_name || "").toLowerCase();
            const city = (u.city || "").toLowerCase();
            if (q.includes(name) || (shortName && q.includes(shortName)) || (city && q.includes(city))) {
                matchedUnisMap.set(String(u._id), u);
            }
        });

        // If no specific university matched but query asks about universities/colleges/exports, pick representative universities across destinations
        if (matchedUnisMap.size === 0 && (q.includes("university") || q.includes("college") || q.includes("details") || q.includes("one") || q.includes("recommend") || q.includes("excel") || q.includes("xlsx") || q.includes("csv") || q.includes("export") || q.includes("table"))) {
            // Pick universities with verified official website and courses
            const topUnis = this._cache.universities
                .filter(u => u.official_website || (this._cache.sourcesByUniMap.get(String(u._id)) || []).length > 0)
                .slice(0, 12);
            topUnis.forEach(u => matchedUnisMap.set(String(u._id), u));
            if (matchedUnisMap.size === 0) {
                this._cache.universities.slice(0, 10).forEach(u => matchedUnisMap.set(String(u._id), u));
            }
        }

        const matchedUnis = Array.from(matchedUnisMap.values()).slice(0, 15);

        let context = "";

        // Country context with admission questions
        if (matchedCountries.length > 0) {
            context += "\n### MATCHED DESTINATION COUNTRIES & ADMISSION PATHWAYS:\n";
            matchedCountries.forEach(c => {
                const totalUnis = (this._cache.unisByCountryMap.get(String(c._id)) || []).length;
                const cQuestions = (this._cache.questionsByCountryMap.get(String(c._id)) || []).slice(0, 4);
                const qList = cQuestions.map(qk => qk.question).filter(Boolean).join("; ");

                context += `• **${c.name}** [Currency: ${c.currency || "USD"}, ${totalUnis} Universities Indexed]\n  Cost Range: ${c.avg_cost_range || "Standard International Fee"}.\n  ${qList ? `Admission Criteria Topics: ${qList}\n` : ""}\n`;
            });
        }

        // University & Course Requirement context
        if (matchedUnis.length > 0) {
            context += "\n### MATCHED UNIVERSITIES, OFFICIAL WEBSITES, PROGRAMS & REQUIREMENTS:\n";
            matchedUnis.forEach(u => {
                let countryName = "International";
                if (u.country_id && this._cache.countryMap.has(String(u.country_id))) {
                    countryName = this._cache.countryMap.get(String(u.country_id)).name;
                }
                const rankStr = u.world_rank && u.world_rank < 9999 ? `World Rank: ${u.world_rank}` : (u.ranking?.rank ? `QS Rank: ${u.ranking.rank}` : "");
                const typeStr = u.type ? `Type: ${u.type}` : "";
                const websiteStr = u.official_website ? `[Official Website: ${u.official_website}]` : "";
                const feeStr = u.annual_tuition_fee_usd ? `Annual Tuition: $${u.annual_tuition_fee_usd} USD` : (u.total_package_usd ? `Total Package: $${u.total_package_usd} USD` : "");
                
                // Get verified sources
                const uSources = (this._cache.sourcesByUniMap.get(String(u._id)) || []).slice(0, 2);
                const sourceLinks = uSources.map(s => s.url ? `${s.title || "Course Portal"}: ${s.url}` : "").filter(Boolean).join("; ");
                const sourceStr = sourceLinks ? `[Verified Sources: ${sourceLinks}]` : "";

                // Get course offerings & admission requirements
                const uCourses = this._cache.coursesByUniMap.get(String(u._id)) || [];
                let programDetails = [];
                uCourses.slice(0, 3).forEach(crs => {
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
                        
                        reqStr = ` [${eng ? eng + ", " : ""}${subjects ? "Subjects: " + subjects + ", " : ""}${entranceTests.length ? "Exams: " + entranceTests.join("/") : ""}]`;
                    }
                    programDetails.push(`${crs.program_name} (${crs.degree || "MBBS"}, ${crs.duration?.value || 6} ${crs.duration?.unit || "Years"})${reqStr}`);
                });

                context += `• **${u.name}** (${countryName}${u.city ? `, ${u.city}` : ""})\n  ${rankStr ? `[${rankStr}] ` : ""}${typeStr ? `[${typeStr}] ` : ""}${feeStr ? `[${feeStr}] ` : ""}${websiteStr ? `${websiteStr} ` : ""}${sourceStr ? `${sourceStr} ` : ""}\n  ${programDetails.length ? `Programs: ${programDetails.join("; ")}\n` : ""}\n`;
            });
        }

        return context;
    }

    /**
     * Generate grounded AI response using the KnowledgeBase API Key & complete CSE database
     */
    async chat(prompt, options = {}) {
        if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
            const error = new Error("Prompt is required and must be a non-empty string.");
            error.statusCode = 400;
            throw error;
        }

        const trimmedPrompt = prompt.trim();

        // 1. Ultra-fast sub-1ms path for greetings (e.g. "hi", "hi dude", "hey bro", "hello", "good morning")
        const isGreetingQuery = (text) => {
            const clean = text.toLowerCase().replace(/[^a-z\s]/g, "").trim();
            if (!clean || clean.length > 35) return false;
            const greetingStarts = /^(hi|hello|hey|greetings|howdy|sup|good\s+(?:morning|afternoon|evening))\b/;
            const queryKeywords = /\b(what|why|where|when|which|how\s+much|how\s+many|fee|fees|cost|eligibility|university|universities|college|colleges|cutoff|exam|neet|ucat|isat|mcat|gamsat|download|export|xlsx|csv|admission|study\s+plan)\b/;
            return greetingStarts.test(clean) && !queryKeywords.test(clean);
        };

        if (isGreetingQuery(trimmedPrompt)) {
            const studentName = options.userContext?.name ? ` ${options.userContext.name}` : "";
            const greetingText = `Hello${studentName}! 👋 How can I help you with your medical studies, exams, or university admissions today?`;
            return {
                prompt: trimmedPrompt,
                response: greetingText,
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
${specificContext ? specificContext : this._cache.summaryText}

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
            "gemini-3.6-flash"
        ].filter(Boolean);

        // Remove duplicates while preserving order
        const uniqueModels = Array.from(new Set(candidateModels));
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

        const rawText = response.text || "";
        const { formattedText, exportableTable, fileDownload, fileDownloads } = this._processMarkdownAndExports(rawText, prompt, options.baseUrl);

        return {
            prompt: prompt.trim(),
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

    /**
     * Post-processes markdown for pristine ChatGPT/Claude quality:
     * - Fixes escaped backticks or code blocks (```csv)
     * - Strips tedious manual step-by-step Notepad/TextEdit copy-paste tutorials
     * - Generates genuine Excel workbook (.xlsx) via SheetJS and CSV data
     * - Embeds instant 1-click Download links for both Excel (.xlsx) and CSV (.csv)
     * - Generates structured fileDownload and exportableTable objects
     */
    _processMarkdownAndExports(text, query = "", baseUrl = "") {
        if (!text) return { formattedText: "", exportableTable: null, fileDownload: null, fileDownloads: null };
        let formatted = text;

        // 1. Fix any escaped code fences (\``` -> ```)
        formatted = formatted.replace(/\\`\\`\\`/g, "```");

        // 2. Remove patronizing step-by-step Notepad/TextEdit copy-paste tutorials (numbered, bulleted, or plain lines)
        formatted = formatted.replace(/(?:💡\s*)?(?:How to use this(?:\s+data)?|Steps to use|How to open|How to save):?[\r\n]+(?:[ \t]*(?:(?:\d+\.|\*|-|•)\s*)?(?:Copy the text|Open Notepad|Open TextEdit|Paste the (?:content|text)|Save (?:the file|as)|Double-click|Open the file)[^\r\n]*[\r\n]*)+/gi, "\n\n");

        // 3. Detect CSV code block
        const csvRegex = /```(?:csv|text)?\s*\n([\s\S]*?)\n```/i;
        const csvMatch = formatted.match(csvRegex);

        let fileDownload = null;
        let fileDownloads = null;
        let exportableTable = null;

        if (csvMatch && csvMatch[1] && csvMatch[1].includes(",")) {
            const csvContent = csvMatch[1].trim();
            const lines = csvContent.split("\n").filter(l => l.trim().length > 0);
            
            if (lines.length >= 2) {
                const headers = lines[0].split(",").map(h => h.trim().replace(/^["']|["']$/g, ""));
                const rows = lines.slice(1).map(line => {
                    const cols = line.split(",").map(c => c.trim().replace(/^["']|["']$/g, ""));
                    const rowObj = {};
                    headers.forEach((h, i) => {
                        rowObj[h] = cols[i] || "";
                    });
                    return rowObj;
                });

                // Derive smart base filename from user query or content
                const qLower = String(query).toLowerCase();
                let baseName = "Medical_Universities_Comparison";
                if (qLower.includes("australia") || qLower.includes("australian")) baseName = "Australian_Medical_Universities";
                else if (qLower.includes("georgia")) baseName = "Georgia_Medical_Universities";
                else if (qLower.includes("russia")) baseName = "Russian_Medical_Universities";
                else if (qLower.includes("uzbekistan")) baseName = "Uzbekistan_Medical_Universities";
                else if (qLower.includes("kazakhstan")) baseName = "Kazakhstan_Medical_Universities";
                else if (qLower.includes("philippines")) baseName = "Philippines_Medical_Universities";
                else if (qLower.includes("uk") || qLower.includes("britain")) baseName = "UK_Medical_Universities";
                else if (qLower.includes("usa") || qLower.includes("america")) baseName = "USA_Medical_Universities";

                const xlsxFileName = `${baseName}.xlsx`;
                const csvFileName = `${baseName}.csv`;

                let xlsxBuffer = null;
                let xlsxDataUrl = "";
                try {
                    const wb = XLSX.utils.book_new();
                    const ws = XLSX.utils.json_to_sheet(rows, { header: headers });
                    ws["!cols"] = headers.map(h => ({
                        wch: Math.max(h.length, ...rows.map(r => String(r[h] || "").length), 10) + 2
                    }));
                    XLSX.utils.book_append_sheet(wb, ws, "Medical_Universities");
                    xlsxBuffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
                    const xlsxBase64 = xlsxBuffer.toString("base64");
                    xlsxDataUrl = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${xlsxBase64}`;
                } catch (e) {
                    // Fallback to CSV if workbook generation fails
                }

                // Create download session with absolute endpoint URLs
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

                fileDownloads = {
                    xlsx: xlsxDownload,
                    csv: csvDownload
                };

                // Primary fileDownload matches what student specifically requested
                const prefersXlsx = qLower.includes("xlsx") || qLower.includes("excel") || qLower.includes("xls") || qLower.includes("sheet");
                fileDownload = prefersXlsx && xlsxBuffer ? xlsxDownload : csvDownload;

                exportableTable = {
                    headers,
                    rows,
                    csv: csvContent,
                    rowCount: rows.length
                };

                // Convert tabular rows into a clean, well-aligned Markdown Table for the chat UI
                const displayHeaders = headers.map(h => h.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim());
                const tableHeader = "| " + displayHeaders.join(" | ") + " |";
                const tableSeparator = "|" + displayHeaders.map(() => " :--- ").join("|") + "|";
                const tableRows = rows.slice(0, 15).map(r => {
                    return "| " + headers.map(h => String(r[h] || "-").replace(/\|/g, "/").trim()).join(" | ") + " |";
                }).join("\n");

                const previewTable = `${tableHeader}\n${tableSeparator}\n${tableRows}\n\n`;

                // Clean, short download links header
                let downloadHeader = "📥 **Download Spreadsheet**\n";
                if (xlsxBuffer) {
                    downloadHeader += `- 📊 **[Download Excel (.xlsx)](${endpointXlsxUrl})**\n`;
                }
                downloadHeader += `- 📄 **[Download CSV (.csv)](${endpointCsvUrl})**\n\n`;

                const cleanBlock = `\n\n${downloadHeader}${previewTable}`;
                formatted = formatted.replace(csvMatch[0], cleanBlock);
            }
        }

        // 4. Clean and normalize any markdown pipe tables
        formatted = this._formatMarkdownTables(formatted);

        // 5. Clean up any raw markdown '#' or '###' heading hashes to clean bold headers for pleasing chat UI
        formatted = formatted.replace(/^#{1,6}\s*(.+)$/gm, (match, p1) => {
            const cleanTitle = p1.trim();
            if (cleanTitle.startsWith("**") && cleanTitle.endsWith("**")) {
                return cleanTitle;
            }
            return `**${cleanTitle}**`;
        });

        // 6. Clean up uneasy '#' in rankings or references (e.g. "Rank #1" -> "Rank 1", "#1" -> "No. 1")
        formatted = formatted.replace(/\bRank\s*#(\d+)\b/gi, "Rank $1");
        formatted = formatted.replace(/#(\d+)\b/g, "No. $1");

        // 7. Clean up redundant "Summary Table" headings or triple newlines
        formatted = formatted.replace(/(?:^|\n)(?:📊\s*)?Summary Table\s*\n/gi, "\n");
        formatted = formatted.replace(/\n{3,}/g, "\n\n").trim();

        return {
            formattedText: formatted,
            exportableTable,
            fileDownload,
            fileDownloads
        };
    }

    /**
     * Cleans and normalizes markdown pipe tables so they render cleanly in all markdown frontends
     */
    _formatMarkdownTables(text) {
        if (!text) return "";
        let formatted = text;

        // Pattern matching any markdown pipe table block
        const tableRegex = /(?:^|\n)(\|[^\n]+\|\n\|[\s:-|-]+\|\n(?:\|[^\n]+\|\n?)+)/g;

        formatted = formatted.replace(tableRegex, (match, tableBlock) => {
            try {
                const lines = tableBlock.trim().split("\n");
                if (lines.length < 3) return tableBlock;

                const headers = lines[0].split("|").map(h => h.trim()).filter(Boolean);
                const separatorLine = "|" + headers.map(() => " :--- ").join("|") + "|";
                const headerLine = "| " + headers.join(" | ") + " |";

                const rowLines = lines.slice(2).map(line => {
                    const cols = line.split("|").map(c => c.trim()).slice(1, -1);
                    if (cols.length === 0) return "";
                    const matchedCols = headers.map((_, i) => cols[i] !== undefined ? cols[i] : "-");
                    return "| " + matchedCols.join(" | ") + " |";
                }).filter(Boolean);

                return `\n\n${headerLine}\n${separatorLine}\n${rowLines.join("\n")}\n\n`;
            } catch (e) {
                return tableBlock;
            }
        });

        return formatted;
    }

    /**
     * Extract structured table data & CSV representation for frontend export/download buttons
     */
    _extractTableData(text) {
        if (!text) return null;
        try {
            const lines = text.split("\n");
            let tableLines = [];
            let inTable = false;

            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
                    inTable = true;
                    tableLines.push(trimmed);
                } else if (inTable) {
                    if (tableLines.length >= 3) break;
                    tableLines = [];
                    inTable = false;
                }
            }

            if (tableLines.length < 3) return null;

            const headerLine = tableLines[0];
            const headers = headerLine.split("|").map(h => h.trim()).filter(Boolean);
            const dataLines = tableLines.slice(2);

            const rows = dataLines.map(rowLine => {
                const cols = rowLine.split("|").map(c => c.trim()).slice(1, -1);
                const rowObj = {};
                headers.forEach((h, i) => {
                    rowObj[h] = cols[i] || "";
                });
                return rowObj;
            });

            const csvRows = [
                headers.map(h => `"${h.replace(/"/g, '""')}"`).join(","),
                ...rows.map(r => headers.map(h => `"${(r[h] || "").replace(/"/g, '""')}"`).join(","))
            ];

            return {
                headers,
                rows,
                csv: csvRows.join("\n"),
                rowCount: rows.length
            };
        } catch (e) {
            return null;
        }
    }

    /**
     * Get comprehensive knowledge base statistics across all CSE collections
     */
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
            countries: data.countries.map(c => ({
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

    /**
     * Search directly across all CSE database collections
     */
    async search(query, limit = 10) {
        if (!query || typeof query !== "string") {
            return { query: "", results: [] };
        }

        await this.loadKnowledge();
        const q = query.toLowerCase().trim();
        const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);

        const matchedUnis = this._cache.universities.filter(u => {
            const name = (u.name || "").toLowerCase();
            const shortName = (u.short_name || "").toLowerCase();
            const city = (u.city || "").toLowerCase();
            let countryName = "";
            if (u.country_id && this._cache.countryMap.has(String(u.country_id))) {
                countryName = this._cache.countryMap.get(String(u.country_id)).name.toLowerCase();
            }
            return name.includes(q) || shortName.includes(q) || city.includes(q) || countryName.includes(q);
        }).slice(0, safeLimit).map(u => {
            let country = null;
            if (u.country_id && this._cache.countryMap.has(String(u.country_id))) {
                country = this._cache.countryMap.get(String(u.country_id)).name;
            }
            const courses = (this._cache.coursesByUniMap.get(String(u._id)) || []).map(crs => {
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
            const sources = (this._cache.sourcesByUniMap.get(String(u._id)) || []).map(s => ({
                title: s.title,
                url: s.url,
                type: s.source_type
            }));

            return {
                id: u._id,
                name: u.name,
                short_name: u.short_name,
                city: u.city,
                country: country,
                type: u.type,
                official_website: u.official_website,
                world_rank: u.world_rank,
                annual_tuition_fee_usd: u.annual_tuition_fee_usd,
                total_package_usd: u.total_package_usd,
                programs: courses,
                sources: sources,
                description: u.description
            };
        });

        const matchedCountries = this._cache.countries.filter(c => 
            c.name.toLowerCase().includes(q) || (c.country_code && c.country_code.toLowerCase().includes(q))
        ).map(c => ({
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

    /**
     * Force synchronization with MongoDB CSE database
     */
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
