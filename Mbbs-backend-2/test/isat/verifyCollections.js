"use strict";

require("dotenv").config({ path: "./config/config.env" });
const { connectDatabases, ucatConnection } = require("../../config/database");

async function verifyCollections() {
    console.log("==================================================");
    console.log("AUDITING ISAT MONGODB COLLECTIONS & DATA STORAGE");
    console.log("==================================================\n");

    await connectDatabases();
    const db = ucatConnection.db;

    const collections = [
        "isat-topics",
        "isat-questions",
        "isat-test-sessions",
        "isat-previous-year-questions",
        "isat-streaks",
        "isat-platform-tests"
    ];

    const dbCollections = await db.listCollections().toArray();
    const dbCollNames = new Set(dbCollections.map(c => c.name));

    const results = {};

    for (const col of collections) {
        const exists = dbCollNames.has(col);
        if (!exists) {
            results[col] = { exists: false, count: 0, sample: null };
            continue;
        }

        const count = await db.collection(col).countDocuments();
        const sample = await db.collection(col).findOne({});
        const recentSample = await db.collection(col).find({}).sort({ _id: -1 }).limit(1).toArray();

        results[col] = {
            exists: true,
            count,
            sample: sample ? Object.keys(sample) : [],
            recentSample: recentSample.length > 0 ? recentSample[0] : null
        };
    }

    // Also check session storage and retrieval
    const completedSessionsCount = await db.collection("isat-test-sessions").countDocuments({
        status: { $in: ["COMPLETED", "Completed"] }
    });
    const inProgressSessionsCount = await db.collection("isat-test-sessions").countDocuments({
        status: { $in: ["IN_PROGRESS", "In Progress"] }
    });
    const sampleCompleted = await db.collection("isat-test-sessions").findOne({
        status: { $in: ["COMPLETED", "Completed"] }
    });

    console.log("COLLECTION AUDIT RESULTS:");
    for (const [col, info] of Object.entries(results)) {
        console.log(`\n📁 Collection: "${col}"`);
        console.log(`   - Exists: ${info.exists ? "YES ✅" : "NO ❌"}`);
        console.log(`   - Total Document Count: ${info.count}`);
        if (info.sample) {
            console.log(`   - Document Fields: [${info.sample.join(", ")}]`);
        }
    }

    console.log("\n==================================================");
    console.log("SUBMISSION & SESSION DATA FLOW VERIFICATION:");
    console.log("==================================================");
    console.log(`- Total ISAT Test Sessions in 'isat-test-sessions': ${results["isat-test-sessions"].count}`);
    console.log(`- In-Progress Sessions: ${inProgressSessionsCount}`);
    console.log(`- Completed/Submitted Sessions: ${completedSessionsCount}`);

    if (sampleCompleted) {
        console.log("\nSample Submitted Session Verification:");
        console.log(`- SessionId: ${sampleCompleted.sessionId}`);
        console.log(`- Student ID: ${sampleCompleted.student_id}`);
        console.log(`- Status: ${sampleCompleted.status}`);
        console.log(`- Total Questions Stored: ${sampleCompleted.questions ? sampleCompleted.questions.length : 0}`);
        console.log(`- User Answers Stored: ${sampleCompleted.answers ? sampleCompleted.answers.length : 0}`);
        console.log(`- Graded Result Object:`, JSON.stringify(sampleCompleted.result, null, 2));
    }

    const sampleStreak = await db.collection("isat-streaks").findOne({});
    if (sampleStreak) {
        console.log("\nSample Streak Data Verification:");
        console.log(`- Student ID: ${sampleStreak.student_id}`);
        console.log(`- Current Streak: ${sampleStreak.currentStreak}`);
        console.log(`- Longest Streak: ${sampleStreak.longestStreak}`);
        console.log(`- Last Activity Date: ${sampleStreak.lastActivityDate}`);
        console.log(`- Streak History Entries: ${sampleStreak.history ? sampleStreak.history.length : 0}`);
    }

    process.exit(0);
}

verifyCollections().catch(err => {
    console.error("Verification failed:", err);
    process.exit(1);
});
