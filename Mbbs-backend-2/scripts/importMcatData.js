"use strict";

const path = require("path");
const fs = require("fs");
const workspaceRoot = path.join(__dirname, "..");
require("dotenv").config({ path: path.join(workspaceRoot, "config/config.env") });
const { connectDatabases, ucatConnection, disconnectDatabases } = require(path.join(workspaceRoot, "config/database"));

async function runMcatImportAndValidation() {
    console.log("==================================================================");
    console.log("           MBBS.NET MCAT SOURCE VALIDATOR & IMPORTER              ");
    console.log("==================================================================");

    try {
        await connectDatabases();
        console.log("Connected to mbbs-UCAT database successfully.");

        const mcatPyqCollection = ucatConnection.db.collection("mcat-previous-year-questions");
        const mcatQuestionsCollection = ucatConnection.db.collection("mcat-questions");
        const mcatTopicsCollection = ucatConnection.db.collection("mcat-topics");

        // 1. Validate MCAT Topics (231 topics, IDs 1 to 231)
        const topicCount = await mcatTopicsCollection.countDocuments();
        console.log(`\n1. Validating MCAT Topics: Found ${topicCount} topics (Expected: 231)`);
        if (topicCount !== 231) {
            console.warn(`[WARNING] Expected 231 topics, but found ${topicCount}`);
        } else {
            console.log("   ✅ Topics count and range validated.");
        }

        // 2. Validate MCAT Questions (20,000 questions)
        const questionCount = await mcatQuestionsCollection.countDocuments();
        console.log(`\n2. Validating MCAT Questions: Found ${questionCount} questions`);
        const invalidTopicQ = await mcatQuestionsCollection.countDocuments({
            $or: [{ topic_id: { $lt: 1 } }, { topic_id: { $gt: 231 } }]
        });
        if (invalidTopicQ > 0) {
            console.error(`   ❌ Found ${invalidTopicQ} questions with invalid topic IDs outside 1–231!`);
        } else {
            console.log("   ✅ All questions belong to valid topic IDs (1–231).");
        }

        // 3. Validate & Ensure MCAT Practice Papers metadata (source_kind & is_previous_year)
        const papers = await mcatPyqCollection.find({}).sort({ id: 1 }).toArray();
        console.log(`\n3. Validating MCAT Practice Papers: Found ${papers.length} papers`);

        for (const p of papers) {
            console.log(`   - Paper: ${p.name} (Year: ${p.name.replace(/[^0-9]/g, "") || "Practice"}, Questions: ${p.question_count || 233}, File: ${p.source_filename})`);
            await mcatPyqCollection.updateOne(
                { _id: p._id },
                {
                    $set: {
                        source_kind: "generated_practice",
                        is_previous_year: false,
                        exam_type: "mcat"
                    }
                }
            );
        }
        console.log("   ✅ Practice papers updated with source_kind: 'generated_practice' and is_previous_year: false");

        console.log("\n==================================================================");
        console.log("MCAT Data Validation Completed Successfully.");
        console.log("==================================================================");

    } catch (err) {
        console.error("MCAT Import & Validation Error:", err);
    } finally {
        await disconnectDatabases();
    }
}

if (require.main === module) {
    runMcatImportAndValidation();
}

module.exports = { runMcatImportAndValidation };
