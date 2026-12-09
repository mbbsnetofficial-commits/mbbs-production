"use strict";

const path = require("path");
const workspaceRoot = "/Users/sajay/Documents/MBBS-backend-2";
require("dotenv").config({ path: path.join(workspaceRoot, "config/config.env") });
const { connectDatabases, ucatConnection, disconnectDatabases } = require(path.join(workspaceRoot, "config/database"));

async function seedGamsatPreviousYearQuestions() {
    try {
        await connectDatabases();
        console.log("Connected to database. Starting GAMSAT Previous Year unique question seeding...");

        const papers = await ucatConnection.db.collection("gamsat-previous-year-questions").find({}).sort({ id: 1 }).toArray();
        console.log(`Found ${papers.length} papers in gamsat-previous-year-questions.`);

        const topics = await ucatConnection.db.collection("gamsat-topics").find({}).toArray();
        const topicMap = new Map(topics.map(t => [t.id, t]));

        function mapChapterToSection(chapter) {
            if (!chapter) return "General";
            const lower = chapter.toLowerCase();
            if (lower === "written communication") return "Written Communication";
            if (
                lower.includes("reasoning and critical thinking") ||
                lower.includes("ethical") ||
                lower.includes("social") ||
                lower.includes("interpretation")
            ) {
                return "Humanities & Social Sciences";
            }
            if (
                lower.includes("biology") ||
                lower.includes("chemistry") ||
                lower.includes("physics") ||
                lower.includes("scientific") ||
                lower.includes("quantitative")
            ) {
                return "Biological & Physical Sciences";
            }
            return chapter;
        }

        // Section I Topic IDs: 3020 to 3061 (Humanities & Social Sciences)
        // Section III Topic IDs: 3062 to 3150 (Biological & Physical Sciences)
        const usedQuestionIds = new Set();

        for (let i = 0; i < papers.length; i++) {
            const paper = papers[i];
            console.log(`\nProcessing Paper [${i + 1}/${papers.length}]: ${paper.name} (_id: ${paper._id})`);

            // Fetch 62 unique questions for Section I (Humanities & Social Sciences)
            const sec1Questions = await ucatConnection.db.collection("gamsat-questions").aggregate([
                {
                    $match: {
                        topic_id: { $gte: 3020, $lte: 3061 },
                        id: { $nin: Array.from(usedQuestionIds) }
                    }
                },
                { $sample: { size: 62 } }
            ]).toArray();

            for (const q of sec1Questions) {
                usedQuestionIds.add(q.id);
            }

            // Fetch 75 unique questions for Section III (Biological & Physical Sciences)
            const sec3Questions = await ucatConnection.db.collection("gamsat-questions").aggregate([
                {
                    $match: {
                        topic_id: { $gte: 3062, $lte: 3150 },
                        id: { $nin: Array.from(usedQuestionIds) }
                    }
                },
                { $sample: { size: 75 } }
            ]).toArray();

            for (const q of sec3Questions) {
                usedQuestionIds.add(q.id);
            }

            const rawCombined = [...sec1Questions, ...sec3Questions];
            console.log(`- Sampled ${sec1Questions.length} Section I Qs + ${sec3Questions.length} Section III Qs = ${rawCombined.length} total Qs`);

            const formattedQuestions = rawCombined.map((q, idx) => {
                const topic = topicMap.get(q.topic_id);
                const chapter = topic ? topic.chapter : (q.question_type || "");
                const sectionName = mapChapterToSection(chapter);

                return {
                    id: q.id,
                    question_id: q.id,
                    questionNumber: idx + 1,
                    question: q.question,
                    stimulus: q.stimulus || null,
                    option_a: q.option_a,
                    option_b: q.option_b,
                    option_c: q.option_c,
                    option_d: q.option_d,
                    options: {
                        A: q.option_a,
                        B: q.option_b,
                        C: q.option_c,
                        D: q.option_d
                    },
                    correct_answer: q.correct_answer,
                    correctAnswer: q.correct_answer,
                    explanation: q.explanation || "",
                    difficulty: q.difficulty || "Medium",
                    question_type: q.question_type || sectionName,
                    topic_id: q.topic_id,
                    topic_name: topic ? topic.name : (q.topic_name || "General"),
                    section: sectionName
                };
            });

            // Update paper document in MongoDB
            await ucatConnection.db.collection("gamsat-previous-year-questions").updateOne(
                { _id: paper._id },
                {
                    $set: {
                        questions: formattedQuestions,
                        question_count: formattedQuestions.length,
                        duration_minutes: 270,
                        exam_type: "gamsat",
                        is_active: true,
                        source_kind: "generated_practice",
                        is_previous_year: false,
                        updatedAt: new Date()
                    }
                }
            );

            console.log(`✅ Saved ${formattedQuestions.length} unique questions to ${paper.name}`);
        }

        console.log(`\n========================================================`);
        console.log(`Seeding Completed! Total Unique Questions Assigned: ${usedQuestionIds.size}`);
        console.log(`========================================================`);

    } catch (err) {
        console.error("Seeding Error:", err);
    } finally {
        await disconnectDatabases();
    }
}

seedGamsatPreviousYearQuestions();
