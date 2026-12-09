"use strict";

/**
 * Parses raw CSV text string into an array of JavaScript objects.
 * Handles headers, typed values (numbers, booleans), and comma-separated array strings.
 *
 * @param {string} csvText - Raw CSV content
 * @returns {Array<Object>} Parsed JSON objects
 */
const parseCsvToObjects = (csvText) => {
    if (!csvText || typeof csvText !== "string") return [];

    const lines = csvText.split(/\r?\n/).filter(line => line.trim() !== "");
    if (lines.length === 0) return [];

    // Simple CSV splitter that respects quoted strings with commas
    const parseLine = (line) => {
        const result = [];
        let current = "";
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = "";
            } else {
                current += char;
            }
        }
        result.push(current.trim());
        return result;
    };

    const headers = parseLine(lines[0]).map(h => h.replace(/^"|"$/g, "").trim());
    const resultObjects = [];

    for (let i = 1; i < lines.length; i++) {
        const values = parseLine(lines[i]).map(v => v.replace(/^"|"$/g, "").trim());
        if (values.length === 0 || (values.length === 1 && values[0] === "")) continue;

        const obj = {};
        headers.forEach((header, index) => {
            let val = values[index] !== undefined ? values[index] : "";

            // Convert booleans
            if (val.toLowerCase() === "true") val = true;
            else if (val.toLowerCase() === "false") val = false;
            // Convert numbers
            else if (val !== "" && !isNaN(val) && !val.includes(",")) val = Number(val);
            // Convert comma-separated or pipe-separated lists to arrays for array fields
            else if (typeof val === "string" && (val.includes("|") || val.includes(";"))) {
                val = val.split(/[|;]/).map(item => item.trim()).filter(Boolean);
            }

            obj[header] = val;
        });
        resultObjects.push(obj);
    }

    return resultObjects;
};

module.exports = {
    parseCsvToObjects
};
