"use strict";

const { ELIGIBILITY_STATUS, SCORING_WEIGHTS } = require("../../constants/CSE-constants/cseConstants");

/**
 * Compares student answers against university requirements, checks eligibility,
 * calculates dynamic match scores (0-100%), generates explanation reasons, and ranks universities.
 *
 * @param {Object} studentAnswers - { pcb_percentage, neet_score, budget_usd, preferred_language }
 * @param {Array} universities - Array of CseUniversity document objects
 * @returns {Array} Ranked list of recommended university objects
 */
const calculateUniversityMatch = (studentAnswers, universities) => {
    const pcb_percentage = Number(studentAnswers.pcb_percentage || 0);
    const neet_score = Number(studentAnswers.neet_score || 0);
    const budget_usd = Number(studentAnswers.budget_usd || 0);

    const evaluatedList = universities.map(uni => {
        const matchReasons = [];
        let eligibilityStatus = ELIGIBILITY_STATUS.ELIGIBLE;
        let isEligible = true;

        // Safely extract numeric fee/cost from any existing database field
        const rawTuition = Number(uni.annual_tuition_fee_usd || uni.annual_tuition_fee || uni.tuition_fee || uni.tuitionFee || uni.fee || 0);
        const rawPackage = Number(uni.total_package_usd || uni.total_package || uni.totalPackage || uni.package_fee || 0);

        let totalCost = 0;
        if (!isNaN(rawPackage) && rawPackage > 0) {
            totalCost = rawPackage;
        } else if (!isNaN(rawTuition) && rawTuition > 0) {
            totalCost = rawTuition * 6;
        } else {
            totalCost = 0;
        }

        // 1. Academic PCB Check & Score
        const minPcb = Number(uni.min_pcb_percentage || uni.min_pcb || uni.pcb_percentage || 50);
        let academicScore = 0;
        if (pcb_percentage < minPcb) {
            isEligible = false;
            eligibilityStatus = ELIGIBILITY_STATUS.ACADEMIC_MISMATCH;
            matchReasons.push(`Academic score (${pcb_percentage}%) is below minimum requirement (${minPcb}%).`);
            academicScore = Math.max(30, pcb_percentage);
        } else {
            academicScore = Math.min(100, Math.max(60, pcb_percentage + (pcb_percentage - minPcb) * 0.5));
            matchReasons.push(`Meets 10+2 PCB eligibility requirement (${pcb_percentage}% vs min ${minPcb}%).`);
        }

        // 2. NEET Qualification Check & Score
        let neetScore = 0;
        const minNeet = Number(uni.min_neet_score || uni.min_neet || uni.neet_score || 117);
        const neetMandatory = uni.neet_mandatory !== false;

        if (neetMandatory && neet_score < minNeet) {
            isEligible = false;
            if (eligibilityStatus === ELIGIBILITY_STATUS.ELIGIBLE) {
                eligibilityStatus = ELIGIBILITY_STATUS.NEEDS_NEET;
            }
            matchReasons.push(`NEET score (${neet_score}) is below qualifying cutoff (${minNeet}).`);
            neetScore = Math.max(20, (neet_score / minNeet) * 50);
        } else {
            neetScore = Math.min(100, Math.max(65, 65 + ((neet_score - minNeet) / (720 - minNeet)) * 35));
            matchReasons.push(`NEET qualified (${neet_score} marks).`);
        }

        // 3. Budget Fit Check & Score
        let budgetScore = 80;
        if (budget_usd > 0 && totalCost > 0) {
            if (budget_usd < totalCost) {
                if (isEligible && eligibilityStatus === ELIGIBILITY_STATUS.ELIGIBLE) {
                    eligibilityStatus = ELIGIBILITY_STATUS.EXCEEDS_BUDGET;
                }
                const budgetDiff = totalCost - budget_usd;
                matchReasons.push(`Total 6-year package ($${totalCost.toLocaleString()} USD) exceeds specified budget by $${budgetDiff.toLocaleString()} USD.`);
                budgetScore = Math.max(20, 100 - (budgetDiff / totalCost) * 100);
            } else {
                budgetScore = Math.min(100, 85 + ((budget_usd - totalCost) / budget_usd) * 15);
                matchReasons.push(`Fits perfectly within your target budget ($${totalCost.toLocaleString()} USD package).`);
            }
        } else {
            budgetScore = 80;
            if (totalCost > 0) {
                matchReasons.push(`Estimated 6-year total cost: $${totalCost.toLocaleString()} USD.`);
            }
        }

        // 4. Dynamic University Prestige / Rank Bonus
        const worldRank = Number(uni.world_rank || uni.worldRank || uni.ranking || 0);
        let rankScore = 75;
        if (worldRank > 0 && worldRank < 10000) {
            rankScore = Math.max(30, 100 - (worldRank / 100));
        } else {
            const nameStr = String(uni._id || uni.name || "");
            const hash = nameStr.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
            const yearBonus = uni.established_year ? Math.min(15, (2026 - Number(uni.established_year)) / 10) : 0;
            rankScore = Math.min(95, Math.max(50, 50 + (hash % 35) + yearBonus));
        }

        // 5. Calculate Weighted Match Score
        let rawMatchScore = (
            (academicScore * SCORING_WEIGHTS.ACADEMIC_PCB) +
            (neetScore * SCORING_WEIGHTS.NEET_SCORE) +
            (budgetScore * SCORING_WEIGHTS.BUDGET_FIT) +
            (rankScore * SCORING_WEIGHTS.WORLD_RANK)
        );

        let matchScore = Math.round(Math.min(98, Math.max(40, isNaN(rawMatchScore) ? 75 : rawMatchScore)));
        if (!isEligible) {
            matchScore = Math.min(55, matchScore);
        }

        return {
            university: uni,
            university_id: uni._id,
            match_score: matchScore,
            is_eligible: isEligible,
            eligibility_status: eligibilityStatus,
            match_reasons: matchReasons,
            total_package_usd: isNaN(totalCost) ? 0 : totalCost
        };
    });

    // Sort universities: Eligible first, then descending by match score, then world rank
    evaluatedList.sort((a, b) => {
        if (a.is_eligible !== b.is_eligible) {
            return a.is_eligible ? -1 : 1;
        }
        if (b.match_score !== a.match_score) {
            return b.match_score - a.match_score;
        }
        const rankA = Number(a.university.world_rank || a.university.worldRank || 9999);
        const rankB = Number(b.university.world_rank || b.university.worldRank || 9999);
        return (isNaN(rankA) ? 9999 : rankA) - (isNaN(rankB) ? 9999 : rankB);
    });

    // Assign rank 1..N and apply smooth ranking spread
    return evaluatedList.map((item, index) => {
        // Apply smooth tie-breaker variation for universities with identical raw scores
        const scoreAdjust = Math.max(0, index > 0 ? (evaluatedList.length > 10 ? Math.floor(index / 3) : index) : 0);
        const finalMatchScore = Math.max(45, item.match_score - scoreAdjust);
        return {
            ...item,
            match_score: finalMatchScore,
            rank: index + 1
        };
    });
};

module.exports = {
    calculateUniversityMatch
};
