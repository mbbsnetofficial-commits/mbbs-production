"use strict";

/**
 * Normalizes any Student Profile input (legacy flat, canonical nested, or mixed)
 * into the locked canonical Master Specification format.
 * 
 * CORE PRINCIPLES:
 * 1. Canonical data wins over legacy data.
 * 2. Legacy fallback only when canonical is absent.
 * 3. Never invent missing data (leave as null or schema default).
 * 4. Derived values (percentages) calculated only when valid raw data exists.
 * 5. One-way normalization: input -> canonical.
 */

function _deriveName(fullName) {
    if (!fullName || typeof fullName !== "string") {
        return { firstName: "", lastName: "" };
    }
    const trimmed = fullName.trim();
    if (!trimmed) {
        return { firstName: "", lastName: "" };
    }
    const spaceIndex = trimmed.indexOf(" ");
    if (spaceIndex === -1) {
        return { firstName: trimmed, lastName: "" };
    }
    return {
        firstName: trimmed.slice(0, spaceIndex).trim(),
        lastName: trimmed.slice(spaceIndex + 1).trim()
    };
}

function _calculatePercentage(marks, maximumMarks) {
    if (marks == null || maximumMarks == null) return null;
    const m = Number(marks);
    const max = Number(maximumMarks);
    if (isNaN(m) || isNaN(max) || max <= 0) return null;
    return Number(((m / max) * 100).toFixed(2));
}

function _calculatePcbPercentage(subjects, legacyPcb) {
    const phys = subjects?.physics?.marks != null ? Number(subjects.physics.marks) : null;
    const chem = subjects?.chemistry?.marks != null ? Number(subjects.chemistry.marks) : null;
    const bio = subjects?.biology?.marks != null ? Number(subjects.biology.marks) : null;

    const physMax = subjects?.physics?.maximumMarks != null ? Number(subjects.physics.maximumMarks) : null;
    const chemMax = subjects?.chemistry?.maximumMarks != null ? Number(subjects.chemistry.maximumMarks) : null;
    const bioMax = subjects?.biology?.maximumMarks != null ? Number(subjects.biology.maximumMarks) : null;

    if (phys != null && chem != null && bio != null && !isNaN(phys) && !isNaN(chem) && !isNaN(bio)) {
        if (physMax != null && chemMax != null && bioMax != null && (physMax + chemMax + bioMax) > 0) {
            return Number((((phys + chem + bio) / (physMax + chemMax + bioMax)) * 100).toFixed(2));
        }
        // If all marks are valid numbers and <= 100 without explicit maxMarks, calculate 3-subject average
        if (phys <= 100 && chem <= 100 && bio <= 100 && phys >= 0 && chem >= 0 && bio >= 0) {
            return Number(((phys + chem + bio) / 3).toFixed(2));
        }
    }

    if (legacyPcb != null) {
        const parsed = Number(legacyPcb);
        return isNaN(parsed) ? null : parsed;
    }

    return null;
}

function normalizePersonal(personal = {}) {
    const raw = personal || {};
    const loc = raw.location || {};

    let firstName = raw.firstName != null ? String(raw.firstName).trim() : "";
    let lastName = raw.lastName != null ? String(raw.lastName).trim() : "";
    let fullName = raw.fullName != null ? String(raw.fullName).trim() : "";

    if (!firstName && !lastName && raw.fullName) {
        const derived = _deriveName(raw.fullName);
        firstName = derived.firstName;
        lastName = derived.lastName;
    }
    if (!fullName && (firstName || lastName)) {
        fullName = [firstName, lastName].filter(Boolean).join(" ");
    }

    return {
        fullName,
        firstName,
        lastName,
        dateOfBirth: raw.dateOfBirth ? new Date(raw.dateOfBirth) : null,
        gender: raw.gender != null ? String(raw.gender).trim() : "",
        nationality: raw.nationality != null ? String(raw.nationality).trim() : "",
        location: {
            country: loc.country != null ? String(loc.country).trim() : (raw.country != null ? String(raw.country).trim() : ""),
            state: loc.state != null ? String(loc.state).trim() : (raw.state != null ? String(raw.state).trim() : ""),
            city: loc.city != null ? String(loc.city).trim() : (raw.city != null ? String(raw.city).trim() : ""),
            address: loc.address != null ? String(loc.address).trim() : (raw.address != null ? String(raw.address).trim() : ""),
            pincode: loc.pincode != null ? String(loc.pincode).trim() : (raw.pincode != null ? String(raw.pincode).trim() : "")
        }
    };
}

function normalizeAcademic(academic = {}) {
    const raw = academic || {};
    const school = raw.school || {};
    const sec = raw.secondary || {};
    const hs = raw.higherSecondary || {};
    const subj = raw.subjects || {};

    // Secondary (10th)
    const secMarks = sec.marks != null ? Number(sec.marks) : (raw.tenthMarks != null ? Number(raw.tenthMarks) : null);
    const secMaxMarks = sec.maximumMarks != null ? Number(sec.maximumMarks) : null;
    const secPercentage = sec.percentage != null
        ? Number(sec.percentage)
        : _calculatePercentage(secMarks, secMaxMarks);

    // Higher Secondary (12th)
    const hsMarks = hs.marks != null ? Number(hs.marks) : (raw.twelfthMarks != null ? Number(raw.twelfthMarks) : null);
    const hsMaxMarks = hs.maximumMarks != null ? Number(hs.maximumMarks) : null;
    const hsPercentage = hs.percentage != null
        ? Number(hs.percentage)
        : _calculatePercentage(hsMarks, hsMaxMarks);

    // Subjects
    const subjects = {
        physics: {
            marks: subj.physics?.marks != null ? Number(subj.physics.marks) : (raw.physicsMarks != null ? Number(raw.physicsMarks) : null),
            maximumMarks: subj.physics?.maximumMarks != null ? Number(subj.physics.maximumMarks) : null
        },
        chemistry: {
            marks: subj.chemistry?.marks != null ? Number(subj.chemistry.marks) : (raw.chemistryMarks != null ? Number(raw.chemistryMarks) : null),
            maximumMarks: subj.chemistry?.maximumMarks != null ? Number(subj.chemistry.maximumMarks) : null
        },
        biology: {
            marks: subj.biology?.marks != null ? Number(subj.biology.marks) : (raw.biologyMarks != null ? Number(raw.biologyMarks) : null),
            maximumMarks: subj.biology?.maximumMarks != null ? Number(subj.biology.maximumMarks) : null
        },
        english: {
            marks: subj.english?.marks != null ? Number(subj.english.marks) : (raw.englishMarks != null ? Number(raw.englishMarks) : null),
            maximumMarks: subj.english?.maximumMarks != null ? Number(subj.english.maximumMarks) : null
        }
    };

    const rawPcb = raw.pcbAggregate != null ? raw.pcbAggregate : raw.pcbPercentage;
    const pcbPercentage = rawPcb != null && sec.marks == null && hs.marks == null && subj.physics == null
        ? Number(rawPcb)
        : _calculatePcbPercentage(subjects, rawPcb);

    const schoolName = school.name != null ? String(school.name).trim() : (raw.schoolName != null ? String(raw.schoolName).trim() : "");
    const boardOfEducation = hs.board != null ? String(hs.board).trim() : (raw.boardOfEducation != null ? String(raw.boardOfEducation).trim() : (raw.twelfthBoard != null ? String(raw.twelfthBoard).trim() : ""));
    const twelfthPassingYear = hs.passingYear != null ? Number(hs.passingYear) : (raw.twelfthPassingYear != null ? Number(raw.twelfthPassingYear) : null);

    return {
        school: {
            name: schoolName,
            country: school.country != null ? String(school.country).trim() : "",
            state: school.state != null ? String(school.state).trim() : "",
            city: school.city != null ? String(school.city).trim() : ""
        },
        secondary: {
            board: sec.board != null ? String(sec.board).trim() : (raw.tenthBoard != null ? String(raw.tenthBoard).trim() : ""),
            passingYear: sec.passingYear != null ? Number(sec.passingYear) : (raw.tenthPassingYear != null ? Number(raw.tenthPassingYear) : null),
            marks: isNaN(secMarks) ? null : secMarks,
            maximumMarks: isNaN(secMaxMarks) ? null : secMaxMarks,
            percentage: isNaN(secPercentage) ? null : secPercentage
        },
        higherSecondary: {
            board: boardOfEducation,
            passingYear: twelfthPassingYear,
            marks: isNaN(hsMarks) ? null : hsMarks,
            maximumMarks: isNaN(hsMaxMarks) ? null : hsMaxMarks,
            percentage: isNaN(hsPercentage) ? null : hsPercentage
        },
        subjects,
        pcbPercentage: isNaN(pcbPercentage) ? null : pcbPercentage,
        pcbAggregate: rawPcb != null && !isNaN(Number(rawPcb)) ? Number(rawPcb) : (isNaN(pcbPercentage) ? null : pcbPercentage),
        schoolName,
        tenthMarks: isNaN(secMarks) ? null : secMarks,
        tenthBoard: sec.board != null ? String(sec.board).trim() : (raw.tenthBoard != null ? String(raw.tenthBoard).trim() : ""),
        tenthPassingYear: sec.passingYear != null ? Number(sec.passingYear) : (raw.tenthPassingYear != null ? Number(raw.tenthPassingYear) : null),
        tenthSchool: raw.tenthSchool != null ? String(raw.tenthSchool).trim() : (schoolName || ""),
        eleventhMarks: raw.eleventhMarks != null && !isNaN(Number(raw.eleventhMarks)) ? Number(raw.eleventhMarks) : null,
        eleventhBoard: raw.eleventhBoard != null ? String(raw.eleventhBoard).trim() : "",
        eleventhPassingYear: raw.eleventhPassingYear != null && !isNaN(Number(raw.eleventhPassingYear)) ? Number(raw.eleventhPassingYear) : null,
        eleventhSchool: raw.eleventhSchool != null ? String(raw.eleventhSchool).trim() : "",
        twelfthMarks: isNaN(hsMarks) ? null : hsMarks,
        twelfthGrade: raw.twelfthGrade != null ? String(raw.twelfthGrade).trim() : "",
        twelfthBoard: boardOfEducation,
        twelfthPassingYear,
        twelfthSchool: raw.twelfthSchool != null ? String(raw.twelfthSchool).trim() : (schoolName || ""),
        boardOfEducation,
        physicsMarks: subjects.physics.marks,
        chemistryMarks: subjects.chemistry.marks,
        biologyMarks: subjects.biology.marks,
        englishMarks: subjects.english.marks,
        englishTestType: raw.englishTestType != null ? String(raw.englishTestType).trim() : "",
        englishTestScore: raw.englishTestScore != null ? String(raw.englishTestScore).trim() : "",
        englishTestYear: raw.englishTestYear != null && !isNaN(Number(raw.englishTestYear)) ? Number(raw.englishTestYear) : null
    };
}

function normalizeEntrance(entrance = {}) {
    const raw = entrance || {};
    const exams = [];
    const seenExamKeys = new Set();

    function addExam(examObj) {
        if (!examObj || typeof examObj !== "object") return;
        const examName = examObj.exam ? String(examObj.exam).trim() : (examObj.examinationType || examObj.examType || "NEET");
        if (!examName) return;

        const key = `${examName.toUpperCase()}_${examObj.year || "NOYEAR"}_${examObj.rollNumber || "NOROLL"}`;
        if (seenExamKeys.has(key)) return;
        seenExamKeys.add(key);

        exams.push({
            exam: examName,
            year: examObj.year != null ? Number(examObj.year) : (examObj.examYear != null ? Number(examObj.examYear) : null),
            score: examObj.score != null ? Number(examObj.score) : null,
            maximumScore: examObj.maximumScore != null ? Number(examObj.maximumScore) : null,
            percentile: examObj.percentile != null ? Number(examObj.percentile) : null,
            rank: examObj.rank != null ? Number(examObj.rank) : null,
            rollNumber: examObj.rollNumber != null ? String(examObj.rollNumber).trim() : (examObj.registrationNumber != null ? String(examObj.registrationNumber).trim() : ""),
            qualified: examObj.qualified != null ? Boolean(examObj.qualified) : (examObj.isQualified != null ? Boolean(examObj.isQualified) : null)
        });
    }

    // 1. Direct examination fields at root of entrance object
    if (raw.examinationType || raw.examType || raw.exam || raw.examYear || raw.rollNumber || raw.registrationNumber || raw.score != null) {
        addExam({
            exam: raw.examinationType || raw.examType || raw.exam || "NEET",
            year: raw.examYear || raw.year,
            score: raw.score,
            maximumScore: raw.maximumScore != null ? Number(raw.maximumScore) : null,
            rollNumber: raw.rollNumber || raw.registrationNumber,
            qualified: raw.qualified !== undefined ? raw.qualified : (raw.isQualified !== undefined ? raw.isQualified : raw.neetQualified)
        });
    }

    // 2. Process canonical exams array first
    if (Array.isArray(raw.exams)) {
        for (const item of raw.exams) {
            addExam(item);
        }
    }

    // 3. Fallback for legacy NEET fields
    if (raw.neetScore != null || raw.neetYear != null || raw.neetQualified != null || raw.neetRollNumber) {
        addExam({
            exam: "NEET",
            year: raw.neetYear,
            score: raw.neetScore,
            maximumScore: null,
            percentile: null,
            rank: null,
            rollNumber: raw.neetRollNumber,
            qualified: raw.neetQualified
        });
    }

    // 4. Fallback for legacy UCAT fields
    if (raw.ucatScore != null) {
        addExam({
            exam: "UCAT",
            year: null,
            score: raw.ucatScore,
            maximumScore: null,
            percentile: null,
            rank: null,
            rollNumber: "",
            qualified: null
        });
    }

    // 5. Fallback for legacy otherExams
    if (Array.isArray(raw.otherExams)) {
        for (const item of raw.otherExams) {
            if (item && typeof item === "object") {
                addExam({
                    exam: item.exam || item.name || "OTHER",
                    year: item.year,
                    score: item.score,
                    maximumScore: item.maximumScore,
                    percentile: item.percentile,
                    rank: item.rank,
                    rollNumber: item.rollNumber,
                    qualified: item.qualified
                });
            }
        }
    }

    return { exams };
}

function normalizePreferences(preferences = {}) {
    const raw = preferences || {};
    const study = raw.study || {};
    const dest = raw.destinations || {};
    const intake = raw.intake || {};
    const budget = raw.budget || {};
    const req = raw.requirements || {};

    // Destinations
    let countries = [];
    if (Array.isArray(raw.preferredCountries) && raw.preferredCountries.length > 0) {
        countries = raw.preferredCountries.map(c => String(c).trim()).filter(Boolean);
    } else if (Array.isArray(dest.countries) && dest.countries.length > 0) {
        countries = dest.countries.map(c => String(c).trim()).filter(Boolean);
    } else if (typeof raw.preferredCountries === "string" && raw.preferredCountries.trim()) {
        countries = [raw.preferredCountries.trim()];
    }

    let universities = [];
    if (Array.isArray(raw.preferredUniversities) && raw.preferredUniversities.length > 0) {
        universities = raw.preferredUniversities.map(u => String(u).trim()).filter(Boolean);
    } else if (Array.isArray(dest.universities) && dest.universities.length > 0) {
        universities = dest.universities.map(u => String(u).trim()).filter(Boolean);
    }

    // Intakes
    let preferredIntakes = [];
    if (Array.isArray(raw.preferredIntake) && raw.preferredIntake.length > 0) {
        preferredIntakes = raw.preferredIntake.map(i => String(i).trim()).filter(Boolean);
    } else if (Array.isArray(intake.preferredIntakes) && intake.preferredIntakes.length > 0) {
        preferredIntakes = intake.preferredIntakes.map(i => String(i).trim()).filter(Boolean);
    } else if (typeof raw.preferredIntake === "string" && raw.preferredIntake.trim()) {
        preferredIntakes = [raw.preferredIntake.trim()];
    } else if (typeof raw.targetIntake === "string" && raw.targetIntake.trim()) {
        preferredIntakes = [raw.targetIntake.trim()];
    }

    // Budget
    const rawAnnualBudget = raw.annualBudget != null ? raw.annualBudget : raw.preferredBudgetUsd;
    const minBudget = budget.minimum != null ? Number(budget.minimum) : null;
    const maxBudget = budget.maximum != null
        ? Number(budget.maximum)
        : (rawAnnualBudget != null && !isNaN(Number(rawAnnualBudget)) ? Number(rawAnnualBudget) : null);
    const currency = budget.currency != null
        ? String(budget.currency).trim()
        : "USD";

    const hostelReq = req.hostelRequired != null ? Boolean(req.hostelRequired) : (raw.hostelRequired != null ? Boolean(raw.hostelRequired) : null);
    const instructionMedium = study.language != null ? String(study.language).trim() : (raw.instructionMedium != null ? String(raw.instructionMedium).trim() : (raw.preferredLanguage != null ? String(raw.preferredLanguage).trim() : ""));
    const course = study.course != null ? String(study.course).trim() : (raw.course != null ? String(raw.course).trim() : "");
    const preferredCourse = raw.preferredCourse || course || "";

    return {
        study: {
            course,
            specialization: study.specialization != null ? String(study.specialization).trim() : (raw.specialization != null ? String(raw.specialization).trim() : ""),
            durationYears: study.durationYears != null ? Number(study.durationYears) : null,
            language: instructionMedium
        },
        destinations: {
            countries,
            universities
        },
        intake: {
            preferredIntakes
        },
        budget: {
            minimum: isNaN(minBudget) ? null : minBudget,
            maximum: isNaN(maxBudget) ? null : maxBudget,
            currency
        },
        requirements: {
            hostelRequired: hostelReq,
            scholarshipRequired: req.scholarshipRequired != null ? Boolean(req.scholarshipRequired) : null
        },
        preferredCountries: countries,
        preferredUniversities: universities,
        preferredBudgetUsd: maxBudget,
        annualBudget: raw.annualBudget || (maxBudget != null ? `${maxBudget} USD` : ""),
        preferredIntake: preferredIntakes,
        targetIntake: raw.targetIntake || (preferredIntakes.length > 0 ? preferredIntakes[0] : ""),
        intake_year: raw.intake_year || raw.intakeYear || "",
        intake_month: raw.intake_month || raw.intakeMonth || "",
        intakeYear: raw.intakeYear || raw.intake_year || "",
        intakeMonth: raw.intakeMonth || raw.intake_month || "",
        preferredLanguage: instructionMedium,
        instructionMedium,
        course,
        preferredCourse,
        hostelRequired: hostelReq
    };
}

function normalizeDocuments(documents = {}) {
    const raw = documents || {};

    const defaultPassport = {
        name: "International Passport",
        description: "Valid front & back photo ID page",
        url: "",
        publicId: "",
        status: "Not Uploaded",
        uploadedAt: null
    };

    const defaultTenth = {
        name: "Class 10th Certificate",
        description: "Date of birth proof",
        url: "",
        publicId: "",
        status: "Not Uploaded",
        uploadedAt: null
    };

    const defaultTwelfth = {
        name: "Class 12th PCB Marksheet",
        description: "Physics, Chemistry, Biology scores",
        url: "",
        publicId: "",
        status: "Not Uploaded",
        uploadedAt: null
    };

    const defaultNeet = {
        name: "NEET Official Scorecard",
        description: "NTA verified scorecard PDF",
        url: "",
        publicId: "",
        status: "Not Uploaded",
        uploadedAt: null
    };

    function formatDoc(rawDoc, defaults) {
        if (!rawDoc || typeof rawDoc !== "object") return defaults;
        const url = rawDoc.url || rawDoc.fileUrl || rawDoc.secure_url || "";
        const isUploaded = Boolean(url && url.trim().length > 0) || rawDoc.status === "Uploaded" || rawDoc.status === "UPLOADED";
        return {
            name: rawDoc.name || defaults.name,
            description: rawDoc.description || defaults.description,
            url: url || "",
            publicId: rawDoc.publicId || rawDoc.public_id || "",
            status: isUploaded ? "Uploaded" : "Not Uploaded",
            uploadedAt: rawDoc.uploadedAt ? new Date(rawDoc.uploadedAt) : (isUploaded ? (rawDoc.createdAt ? new Date(rawDoc.createdAt) : new Date()) : null)
        };
    }

    return {
        passport: formatDoc(raw.passport || raw.internationalPassport, defaultPassport),
        tenthCertificate: formatDoc(raw.tenthCertificate || raw.class10thCertificate || raw.tenthMarksheet, defaultTenth),
        twelfthMarksheet: formatDoc(raw.twelfthMarksheet || raw.class12thPcbMarksheet || raw.twelfthCertificate || raw.pcbMarksheet, defaultTwelfth),
        neetScorecard: formatDoc(raw.neetScorecard || raw.neetOfficialScorecard || raw.neetScoreCard, defaultNeet)
    };
}

function normalizeGoals(goals = {}) {
    const raw = goals || {};
    return {
        intendedCareer: raw.intendedCareer != null ? String(raw.intendedCareer).trim() : "",
        futurePracticeCountry: raw.futurePracticeCountry != null ? String(raw.futurePracticeCountry).trim() : "",
        postgraduateInterest: raw.postgraduateInterest != null ? String(raw.postgraduateInterest).trim() : "",
        futureSpecialization: raw.futureSpecialization != null ? String(raw.futureSpecialization).trim() : ""
    };
}

function normalizeVisibility(visibility = {}) {
    const raw = visibility || {};
    return {
        discoverable: raw.discoverable != null ? Boolean(raw.discoverable) : true
    };
}

/**
 * Main normalization function
 * Converts any raw profile object (legacy, mixed, or canonical) into canonical format
 */
function normalizeStudentProfile(profileData = {}) {
    const raw = profileData || {};

    return {
        personal: normalizePersonal(raw.personal),
        academic: normalizeAcademic(raw.academic),
        entrance: normalizeEntrance(raw.entrance),
        preferences: normalizePreferences(raw.preferences),
        documents: normalizeDocuments(raw.documents),
        goals: normalizeGoals(raw.goals),
        visibility: normalizeVisibility(raw.visibility)
    };
}

module.exports = {
    normalizeStudentProfile,
    normalizePersonal,
    normalizeAcademic,
    normalizeEntrance,
    normalizePreferences,
    normalizeDocuments,
    normalizeGoals,
    normalizeVisibility,
    _deriveName,
    _calculatePercentage,
    _calculatePcbPercentage
};
