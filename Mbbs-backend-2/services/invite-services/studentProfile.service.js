const mongoose = require("mongoose");
const studentProfileRepository = require("../../repositories/invite-repositories/studentProfile.repository");
const Auth = require("../../models/Auth");
const { uploadImageFromBuffer } = require("../../utilities/cloudinary.utility");
const { normalizeStudentProfile, _deriveName } = require("../../utilities/studentProfileNormalization.utility");

class StudentProfileService {
    /**
     * Normalize raw or legacy profile payload into canonical structure
     */
    normalizeProfile(profileData) {
        return normalizeStudentProfile(profileData);
    }

    /**
     * Calculate completion metrics from profile document using 4 x 25% section rule
     */
    calculateCompletion(profile) {
        const sections = {
            personal: false,
            academic: false,
            entrance: false,
            preferences: false
        };

        if (profile) {
            // 1. Personal Section (25%)
            const p = profile.personal || {};
            const loc = p.location || {};
            if (
                (p.firstName || p.lastName || p.fullName) &&
                (loc.country || p.country || loc.city || p.city || p.email || p.phone || p.phoneNumber || p.dateOfBirth || p.gender || p.nationality)
            ) {
                sections.personal = true;
            }

            // 2. Academic Section (25%)
            const a = profile.academic || {};
            const hs = a.higherSecondary || {};
            const sec = a.secondary || {};
            const sub = a.subjects || {};
            if (
                (hs.marks != null || hs.percentage != null || a.twelfthMarks != null || a.pcbPercentage != null || a.pcbAggregate != null || sec.marks != null || a.tenthMarks != null) &&
                (hs.board || a.boardOfEducation || a.twelfthBoard || sec.board || a.tenthBoard || a.school?.name || a.schoolName)
            ) {
                sections.academic = true;
            }

            // 3. Entrance Section (25%)
            const e = profile.entrance || {};
            const exams = Array.isArray(e.exams) ? e.exams : [];
            if (
                exams.length > 0 ||
                e.neetScore != null ||
                e.score != null ||
                e.neetQualified != null ||
                e.qualified != null ||
                e.ucatScore != null ||
                (e.otherExams && e.otherExams.length > 0)
            ) {
                sections.entrance = true;
            }

            // 4. Preferences Section (25%)
            const pref = profile.preferences || {};
            const study = pref.study || {};
            const dest = pref.destinations || {};
            const budget = pref.budget || {};
            const hasCountries = (dest.countries && dest.countries.length > 0) || (pref.preferredCountries && pref.preferredCountries.length > 0);
            const hasBudgetOrIntake = budget.maximum != null || pref.preferredBudgetUsd != null || (pref.intake?.preferredIntakes && pref.intake.preferredIntakes.length > 0) || pref.preferredIntake || pref.targetIntake;
            const hasCourseOrMedium = Boolean(study.course || pref.course || pref.targetIntake || pref.annualBudget || pref.instructionMedium);
            if (hasCountries && (hasBudgetOrIntake || hasCourseOrMedium)) {
                sections.preferences = true;
            }
        }

        const completedSections = Object.keys(sections).filter(k => sections[k]);
        const missingSections = Object.keys(sections).filter(k => !sections[k]);
        const percentage = Math.round((completedSections.length / 4) * 100);

        return {
            percentage,
            completedSections,
            missingSections
        };
    }

    /**
     * Format profile output matching canonical API specification with direct UI mapping
     */
    _formatProfileResponse(profile, authUser = null) {
        if (!profile) {
            return {
                studentId: authUser?.student_id || null,
                personal: {},
                academic: {},
                entrance: {
                    exams: []
                },
                preferences: {},
                documents: {
                    passport: { name: "International Passport", description: "Valid front & back photo ID page", status: "Not Uploaded", url: "", publicId: "", uploadedAt: null },
                    tenthCertificate: { name: "Class 10th Certificate", description: "Date of birth proof", status: "Not Uploaded", url: "", publicId: "", uploadedAt: null },
                    twelfthMarksheet: { name: "Class 12th PCB Marksheet", description: "Physics, Chemistry, Biology scores", status: "Not Uploaded", url: "", publicId: "", uploadedAt: null },
                    neetScorecard: { name: "NEET Official Scorecard", description: "NTA verified scorecard PDF", status: "Not Uploaded", url: "", publicId: "", uploadedAt: null }
                },
                goals: {},
                visibility: {
                    discoverable: true
                },
                profileCompletion: 0
            };
        }

        const canonical = normalizeStudentProfile(profile);
        
        // Pre-fill from Auth if profile fields are empty
        if (authUser) {
            if (!canonical.personal.email && authUser.email) canonical.personal.email = authUser.email;
            if (!canonical.personal.phone && !canonical.personal.phoneNumber && authUser.phoneNumber) {
                canonical.personal.phone = authUser.phoneNumber;
                canonical.personal.phoneNumber = authUser.phoneNumber;
            }
            if (!canonical.personal.fullName && authUser.fullName) {
                canonical.personal.fullName = authUser.fullName;
                if (!canonical.personal.firstName && !canonical.personal.lastName) {
                    const derived = _deriveName(authUser.fullName);
                    canonical.personal.firstName = derived.firstName;
                    canonical.personal.lastName = derived.lastName;
                }
            }
        }

        const completion = this.calculateCompletion(canonical);

        const primaryExam = (canonical.entrance.exams && canonical.entrance.exams.length > 0)
            ? canonical.entrance.exams[0]
            : { exam: "NEET", year: null, score: null, maximumScore: 720, rollNumber: "", qualified: null };

        const dob = canonical.personal.dateOfBirth;
        const dobFormatted = dob ? new Date(dob).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;

        const countriesList = (canonical.preferences.preferredCountries && canonical.preferences.preferredCountries.length > 0)
            ? canonical.preferences.preferredCountries
            : (canonical.preferences.destinations.countries && canonical.preferences.destinations.countries.length > 0 ? canonical.preferences.destinations.countries : []);

        const preferredCountriesDisplay = countriesList.length > 0
            ? countriesList.join(", ")
            : "Open to all international destinations";

        const photoUrl = profile?.photo || profile?.photoUrl || profile?.avatar || profile?.personal?.photo || profile?.personal?.avatar || authUser?.photo || authUser?.avatar || "";

        return {
            studentId: profile?.studentId || profile?.student_id || authUser?.student_id || null,
            photo: photoUrl,
            photoUrl: photoUrl,
            avatar: photoUrl,
            personal: {
                ...canonical.personal,
                photo: photoUrl,
                avatar: photoUrl,
                photoUrl: photoUrl,
                fullName: canonical.personal.fullName || (canonical.personal.firstName || canonical.personal.lastName ? `${canonical.personal.firstName} ${canonical.personal.lastName}`.trim() : ""),
                age: canonical.personal.age != null ? canonical.personal.age : (profile?.personal?.age != null ? profile.personal.age : null),
                email: canonical.personal.email || "",
                phone: canonical.personal.phone || canonical.personal.phoneNumber || "",
                phoneNumber: canonical.personal.phoneNumber || canonical.personal.phone || "",
                emergencyContact: canonical.personal.emergencyContact || profile?.personal?.emergencyContact || profile?.personal?.emergencyPhone || "",
                emergencyPhone: canonical.personal.emergencyPhone || profile?.personal?.emergencyPhone || profile?.personal?.emergencyContact || "",
                emergencyRelation: canonical.personal.emergencyRelation || profile?.personal?.emergencyRelation || "",
                dateOfBirth: canonical.personal.dateOfBirth,
                dateOfBirthFormatted: dobFormatted,
                gender: canonical.personal.gender || "",
                nationality: canonical.personal.nationality || "",
                city: canonical.personal.location.city || profile?.personal?.city || "",
                state: canonical.personal.location.state || profile?.personal?.state || "",
                country: canonical.personal.location.country || profile?.personal?.country || "",
                address: canonical.personal.location.address || profile?.personal?.address || "",
                pincode: canonical.personal.location.pincode || profile?.personal?.pincode || ""
            },
            academic: {
                ...canonical.academic,
                schoolName: canonical.academic.schoolName || canonical.academic.school?.name || profile?.academic?.schoolName || "",
                boardOfEducation: canonical.academic.boardOfEducation || canonical.academic.higherSecondary?.board || profile?.academic?.twelfthBoard || "",
                twelfthBoard: canonical.academic.boardOfEducation || canonical.academic.higherSecondary?.board || profile?.academic?.twelfthBoard || "",
                twelfthPassingYear: canonical.academic.twelfthPassingYear || canonical.academic.higherSecondary?.passingYear || profile?.academic?.twelfthPassingYear || null,
                twelfthMarks: canonical.academic.higherSecondary?.marks ?? profile?.academic?.twelfthMarks ?? null,
                twelfthGrade: canonical.academic.twelfthGrade || profile?.academic?.twelfthGrade || "",
                twelfthSchool: canonical.academic.twelfthSchool || profile?.academic?.twelfthSchool || canonical.academic.schoolName || "",
                pcbAggregate: canonical.academic.pcbAggregate != null ? canonical.academic.pcbAggregate : canonical.academic.pcbPercentage,
                pcbPercentage: canonical.academic.pcbPercentage != null ? canonical.academic.pcbPercentage : canonical.academic.pcbAggregate,
                physicsMarks: canonical.academic.subjects.physics.marks,
                chemistryMarks: canonical.academic.subjects.chemistry.marks,
                biologyMarks: canonical.academic.subjects.biology.marks,
                englishMarks: canonical.academic.subjects.english.marks,
                physicsScore: canonical.academic.subjects.physics.marks,
                chemistryScore: canonical.academic.subjects.chemistry.marks,
                biologyScore: canonical.academic.subjects.biology.marks,
                englishScore: canonical.academic.subjects.english.marks,
                tenthMarks: canonical.academic.secondary.marks || profile?.academic?.tenthMarks || null,
                tenthBoard: canonical.academic.secondary.board || profile?.academic?.tenthBoard || "",
                tenthPassingYear: canonical.academic.secondary.passingYear || profile?.academic?.tenthPassingYear || null,
                tenthSchool: canonical.academic.tenthSchool || profile?.academic?.tenthSchool || canonical.academic.schoolName || "",
                eleventhMarks: canonical.academic.eleventhMarks || profile?.academic?.eleventhMarks || null,
                eleventhBoard: canonical.academic.eleventhBoard || profile?.academic?.eleventhBoard || "",
                eleventhPassingYear: canonical.academic.eleventhPassingYear || profile?.academic?.eleventhPassingYear || null,
                eleventhSchool: canonical.academic.eleventhSchool || profile?.academic?.eleventhSchool || "",
                englishTestType: canonical.academic.englishTestType || profile?.academic?.englishTestType || "",
                englishTestScore: canonical.academic.englishTestScore || profile?.academic?.englishTestScore || "",
                englishTestYear: canonical.academic.englishTestYear || profile?.academic?.englishTestYear || null
            },
            entrance: {
                ...canonical.entrance,
                examinationType: primaryExam.exam || "NEET",
                examType: primaryExam.exam || "NEET",
                examYear: primaryExam.year,
                rollNumber: primaryExam.rollNumber || "",
                registrationNumber: primaryExam.rollNumber || "",
                score: primaryExam.score,
                maximumScore: primaryExam.maximumScore || 720,
                qualified: primaryExam.qualified,
                isQualified: primaryExam.qualified,
                neetScore: primaryExam.exam.toUpperCase() === "NEET" ? primaryExam.score : (profile?.entrance?.neetScore || null),
                neetYear: primaryExam.exam.toUpperCase() === "NEET" ? primaryExam.year : (profile?.entrance?.neetYear || null),
                neetRollNumber: primaryExam.exam.toUpperCase() === "NEET" ? primaryExam.rollNumber : (profile?.entrance?.neetRollNumber || ""),
                neetQualified: primaryExam.exam.toUpperCase() === "NEET" ? primaryExam.qualified : (profile?.entrance?.neetQualified || null),
                ucatScore: profile?.entrance?.ucatScore || (canonical.entrance.exams?.find(e => (e.exam || "").toUpperCase() === "UCAT")?.score || null),
                isatScore: profile?.entrance?.isatScore || (canonical.entrance.exams?.find(e => (e.exam || "").toUpperCase() === "ISAT")?.score || null),
                gamsatScore: profile?.entrance?.gamsatScore || (canonical.entrance.exams?.find(e => (e.exam || "").toUpperCase() === "GAMSAT")?.score || null),
                mcatScore: profile?.entrance?.mcatScore || (canonical.entrance.exams?.find(e => (e.exam || "").toUpperCase() === "MCAT")?.score || null),
                exams: canonical.entrance.exams || []
            },
            preferences: {
                ...canonical.preferences,
                course: canonical.preferences.course || canonical.preferences.study.course || profile?.preferences?.course || "MBBS",
                preferredCourse: canonical.preferences.preferredCourse || canonical.preferences.course || canonical.preferences.study.course || profile?.preferences?.preferredCourse || "MBBS",
                preferredCountries: countriesList,
                preferredCountriesDisplay,
                targetIntake: canonical.preferences.targetIntake || (canonical.preferences.intake.preferredIntakes[0] || ""),
                preferredIntake: canonical.preferences.targetIntake || (canonical.preferences.intake.preferredIntakes[0] || ""),
                intake_year: canonical.preferences.intake_year || profile?.preferences?.intake_year || profile?.preferences?.intakeYear || "",
                intake_month: canonical.preferences.intake_month || profile?.preferences?.intake_month || profile?.preferences?.intakeMonth || "",
                intakeYear: canonical.preferences.intakeYear || profile?.preferences?.intakeYear || profile?.preferences?.intake_year || "",
                intakeMonth: canonical.preferences.intakeMonth || profile?.preferences?.intakeMonth || profile?.preferences?.intake_month || "",
                annualBudget: canonical.preferences.annualBudget || (canonical.preferences.budget.maximum != null ? `${canonical.preferences.budget.maximum} USD` : "Flexible"),
                preferredBudgetUsd: canonical.preferences.budget.maximum != null ? canonical.preferences.budget.maximum : profile?.preferences?.preferredBudgetUsd,
                instructionMedium: canonical.preferences.instructionMedium || canonical.preferences.study.language || "",
                hostelRequired: canonical.preferences.requirements?.hostelRequired != null ? canonical.preferences.requirements.hostelRequired : (profile?.preferences?.hostelRequired ?? null)
            },
            documents: canonical.documents || {
                passport: { name: "International Passport", description: "Valid front & back photo ID page", status: "Not Uploaded", url: "", publicId: "", uploadedAt: null },
                tenthCertificate: { name: "Class 10th Certificate", description: "Date of birth proof", status: "Not Uploaded", url: "", publicId: "", uploadedAt: null },
                twelfthMarksheet: { name: "Class 12th PCB Marksheet", description: "Physics, Chemistry, Biology scores", status: "Not Uploaded", url: "", publicId: "", uploadedAt: null },
                neetScorecard: { name: "NEET Official Scorecard", description: "NTA verified scorecard PDF", status: "Not Uploaded", url: "", publicId: "", uploadedAt: null }
            },
            goals: canonical.goals,
            visibility: {
                ...canonical.visibility,
                discoverable: canonical.visibility.discoverable !== false,
                isEligibleForDiscovery: completion.percentage >= 50,
                autoDiscoveryThreshold: 50,
                status: (canonical.visibility.discoverable !== false) ? "Active" : "Inactive",
                displayText: (canonical.visibility.discoverable !== false)
                    ? "Active — Profile is discoverable by universities."
                    : "Inactive — Profile is currently not discoverable by universities."
            },
            profileCompletion: completion.percentage,
            createdAt: profile?.createdAt || null,
            updatedAt: profile?.updatedAt || null
        };
    }

    /**
     * Update University Discovery Visibility directly
     */
    async updateVisibility(studentId, discoverable) {
        if (!studentId) {
            const error = new Error("Authenticated student ID is required.");
            error.statusCode = 401;
            error.code = "AUTHENTICATION_REQUIRED";
            throw error;
        }

        const isDiscoverable = discoverable !== undefined ? Boolean(discoverable) : true;
        const visibility = { discoverable: isDiscoverable };

        const profile = await studentProfileRepository.findByStudentId(studentId);
        const completion = this.calculateCompletion(profile);

        await studentProfileRepository.updateProfile(studentId, { visibility });
        return {
            success: true,
            message: `University discovery visibility set to ${isDiscoverable ? "Discoverable (Active)" : "Paused (Inactive)"}.`,
            data: {
                discoverable: isDiscoverable,
                isEligibleForDiscovery: completion.percentage >= 50,
                autoDiscoveryThreshold: 50,
                status: isDiscoverable ? "Active" : "Inactive",
                displayText: isDiscoverable
                    ? "Active — Profile is discoverable by universities."
                    : "Inactive — Profile is currently not discoverable by universities."
            }
        };
    }

    /**
     * Get profile for authenticated student
     */
    async getProfile(studentId) {
        const [profile, authUser] = await Promise.all([
            studentProfileRepository.findByStudentId(studentId),
            this._findAuthUser(studentId)
        ]);

        return this._formatProfileResponse(profile, authUser);
    }

    /**
     * Helper to lookup base auth info from neet-auth
     */
    async _findAuthUser(studentId) {
        if (!studentId) return null;
        try {
            const Auth = require("../../models/Auth");
            return await Auth.findOne({
                $or: [
                    { student_id: String(studentId) },
                    { _id: String(studentId).match(/^[0-9a-fA-F]{24}$/) ? studentId : null }
                ].filter(Boolean)
            }).lean();
        } catch (e) {
            return null;
        }
    }

    /**
     * Create profile for authenticated student
     */
    async createProfile(studentId, payload = {}, userId = null) {
        const existing = await studentProfileRepository.findByStudentId(studentId);
        if (existing) {
            const error = new Error("Profile already exists for this student. Use PUT to update.");
            error.statusCode = 409;
            error.code = "PROFILE_ALREADY_EXISTS";
            throw error;
        }

        const canonical = normalizeStudentProfile(payload);
        const completion = this.calculateCompletion(canonical);

        const profileData = {
            studentId: String(studentId),
            student_id: String(studentId),
            userId: userId || null,
            personal: canonical.personal,
            academic: canonical.academic,
            entrance: canonical.entrance,
            preferences: canonical.preferences,
            documents: canonical.documents,
            goals: canonical.goals,
            visibility: canonical.visibility,
            profileCompletion: completion.percentage
        };

        const created = await studentProfileRepository.createProfile(profileData);
        return this._formatProfileResponse(created);
    }

    /**
     * Update profile for authenticated student (supports partial updates)
     */
    async updateProfile(studentId, payload = {}) {
        let existing = await studentProfileRepository.findByStudentId(studentId);

        // Deep merge existing with payload
        const merged = {
            personal: { ...(existing?.personal || {}), ...(payload.personal || {}) },
            academic: { ...(existing?.academic || {}), ...(payload.academic || {}) },
            entrance: { ...(existing?.entrance || {}), ...(payload.entrance || {}) },
            preferences: { ...(existing?.preferences || {}), ...(payload.preferences || {}) },
            documents: { ...(existing?.documents || {}), ...(payload.documents || {}) },
            goals: { ...(existing?.goals || {}), ...(payload.goals || {}) },
            visibility: { ...(existing?.visibility || {}), ...(payload.visibility || {}) }
        };

        // Support flat payload fields passed directly at root of request body
        if (payload.fullName || payload.firstName || payload.lastName || payload.dateOfBirth || payload.dob || payload.age != null || payload.gender || payload.nationality || payload.email || payload.phone || payload.phoneNumber || payload.emergencyContact || payload.emergencyPhone || payload.emergencyRelation || payload.city || payload.state || payload.country) {
            merged.personal = {
                ...merged.personal,
                ...(payload.fullName ? { fullName: payload.fullName } : {}),
                ...(payload.firstName ? { firstName: payload.firstName } : {}),
                ...(payload.lastName ? { lastName: payload.lastName } : {}),
                ...(payload.dateOfBirth || payload.dob ? { dateOfBirth: payload.dateOfBirth || payload.dob } : {}),
                ...(payload.age != null ? { age: Number(payload.age) } : {}),
                ...(payload.gender ? { gender: payload.gender } : {}),
                ...(payload.nationality ? { nationality: payload.nationality } : {}),
                ...(payload.email ? { email: payload.email } : {}),
                ...(payload.phone || payload.phoneNumber ? { phone: payload.phone || payload.phoneNumber, phoneNumber: payload.phone || payload.phoneNumber } : {}),
                ...(payload.emergencyContact || payload.emergencyPhone ? { emergencyContact: payload.emergencyContact || payload.emergencyPhone, emergencyPhone: payload.emergencyPhone || payload.emergencyContact } : {}),
                ...(payload.emergencyRelation ? { emergencyRelation: payload.emergencyRelation } : {}),
                location: {
                    ...(merged.personal.location || {}),
                    ...(payload.city ? { city: payload.city } : {}),
                    ...(payload.state ? { state: payload.state } : {}),
                    ...(payload.country ? { country: payload.country } : {})
                },
                ...(payload.city ? { city: payload.city } : {}),
                ...(payload.state ? { state: payload.state } : {}),
                ...(payload.country ? { country: payload.country } : {})
            };
        }

        if (
            payload.schoolName || payload.boardOfEducation || payload.twelfthBoard || payload.twelfthPassingYear ||
            payload.twelfthSchool || payload.twelfthMarks != null || payload.twelfthGrade ||
            payload.pcbAggregate != null || payload.physicsMarks != null || payload.chemistryMarks != null ||
            payload.biologyMarks != null || payload.englishMarks != null || payload.physicsScore != null ||
            payload.chemistryScore != null || payload.biologyScore != null || payload.englishScore != null ||
            payload.tenthBoard || payload.boardName || payload.tenthSchool || payload.tenthMarks != null || payload.tenthPassingYear != null ||
            payload.eleventhBoard || payload.eleventhSchool || payload.eleventhPassingYear != null || payload.eleventhMarks != null ||
            payload.englishTestType || payload.englishTestScore || payload.englishTestYear != null
        ) {
            const phys = payload.physicsMarks != null ? payload.physicsMarks : (payload.physicsScore != null && !isNaN(Number(payload.physicsScore)) ? Number(payload.physicsScore) : undefined);
            const chem = payload.chemistryMarks != null ? payload.chemistryMarks : (payload.chemistryScore != null && !isNaN(Number(payload.chemistryScore)) ? Number(payload.chemistryScore) : undefined);
            const bio = payload.biologyMarks != null ? payload.biologyMarks : (payload.biologyScore != null && !isNaN(Number(payload.biologyScore)) ? Number(payload.biologyScore) : undefined);
            const eng = payload.englishMarks != null ? payload.englishMarks : (payload.englishScore != null && !isNaN(Number(payload.englishScore)) ? Number(payload.englishScore) : undefined);

            merged.academic = {
                ...merged.academic,
                school: {
                    ...(merged.academic.school || {}),
                    ...(payload.schoolName ? { name: payload.schoolName } : {})
                },
                secondary: {
                    ...(merged.academic.secondary || {}),
                    ...(payload.tenthBoard || payload.boardName ? { board: payload.tenthBoard || payload.boardName } : {}),
                    ...(payload.tenthPassingYear != null ? { passingYear: Number(payload.tenthPassingYear) } : {}),
                    ...(payload.tenthMarks != null ? { marks: Number(payload.tenthMarks) } : {})
                },
                higherSecondary: {
                    ...(merged.academic.higherSecondary || {}),
                    ...(payload.boardOfEducation || payload.twelfthBoard ? { board: payload.boardOfEducation || payload.twelfthBoard } : {}),
                    ...(payload.twelfthPassingYear != null ? { passingYear: Number(payload.twelfthPassingYear) } : {}),
                    ...(payload.twelfthMarks != null && !isNaN(Number(payload.twelfthMarks)) ? { marks: Number(payload.twelfthMarks) } : {})
                },
                subjects: {
                    ...(merged.academic.subjects || {}),
                    physics: {
                        ...(merged.academic.subjects?.physics || {}),
                        ...(phys != null ? { marks: phys } : {})
                    },
                    chemistry: {
                        ...(merged.academic.subjects?.chemistry || {}),
                        ...(chem != null ? { marks: chem } : {})
                    },
                    biology: {
                        ...(merged.academic.subjects?.biology || {}),
                        ...(bio != null ? { marks: bio } : {})
                    },
                    english: {
                        ...(merged.academic.subjects?.english || {}),
                        ...(eng != null ? { marks: eng } : {})
                    }
                },
                ...(payload.schoolName ? { schoolName: payload.schoolName } : {}),
                ...(payload.boardOfEducation || payload.twelfthBoard ? { boardOfEducation: payload.boardOfEducation || payload.twelfthBoard, twelfthBoard: payload.boardOfEducation || payload.twelfthBoard } : {}),
                ...(payload.twelfthPassingYear != null ? { twelfthPassingYear: Number(payload.twelfthPassingYear) } : {}),
                ...(payload.twelfthMarks != null && !isNaN(Number(payload.twelfthMarks)) ? { twelfthMarks: Number(payload.twelfthMarks) } : {}),
                ...(payload.twelfthGrade ? { twelfthGrade: payload.twelfthGrade } : {}),
                ...(payload.twelfthSchool ? { twelfthSchool: payload.twelfthSchool } : {}),
                ...(payload.pcbAggregate != null ? { pcbAggregate: Number(payload.pcbAggregate) } : {}),
                ...(payload.tenthBoard || payload.boardName ? { tenthBoard: payload.tenthBoard || payload.boardName, boardName: payload.tenthBoard || payload.boardName } : {}),
                ...(payload.tenthSchool ? { tenthSchool: payload.tenthSchool } : {}),
                ...(payload.tenthMarks != null ? { tenthMarks: Number(payload.tenthMarks) } : {}),
                ...(payload.tenthPassingYear != null ? { tenthPassingYear: Number(payload.tenthPassingYear) } : {}),
                ...(payload.eleventhBoard ? { eleventhBoard: payload.eleventhBoard } : {}),
                ...(payload.eleventhSchool ? { eleventhSchool: payload.eleventhSchool } : {}),
                ...(payload.eleventhMarks != null ? { eleventhMarks: Number(payload.eleventhMarks) } : {}),
                ...(payload.eleventhPassingYear != null ? { eleventhPassingYear: Number(payload.eleventhPassingYear) } : {}),
                ...(payload.englishTestType ? { englishTestType: payload.englishTestType } : {}),
                ...(payload.englishTestScore ? { englishTestScore: String(payload.englishTestScore) } : {}),
                ...(payload.englishTestYear != null ? { englishTestYear: Number(payload.englishTestYear) } : {})
            };
        }

        if (payload.exams && Array.isArray(payload.exams) && payload.exams.length > 0) {
            merged.entrance = {
                ...merged.entrance,
                exams: payload.exams
            };
        } else if (payload.examinationType || payload.examType || payload.exam || payload.examYear || payload.rollNumber || payload.registrationNumber || payload.score != null || payload.qualified !== undefined) {
            const examObj = {
                exam: payload.examinationType || payload.examType || payload.exam || "NEET",
                year: payload.examYear,
                rollNumber: payload.rollNumber || payload.registrationNumber,
                score: payload.score,
                qualified: payload.qualified !== undefined ? payload.qualified : payload.isQualified
            };
            merged.entrance = {
                ...merged.entrance,
                exams: [examObj],
                ...examObj
            };
        }

        if (payload.preferredCountries || payload.targetIntake || payload.preferredIntake || payload.intake_year || payload.intake_month || payload.intakeYear || payload.intakeMonth || payload.annualBudget || payload.preferredBudgetUsd != null || payload.instructionMedium || payload.course || payload.preferredCourse || payload.hostelRequired !== undefined) {
            const budgetNum = payload.preferredBudgetUsd != null ? Number(payload.preferredBudgetUsd) : (payload.annualBudget ? Number(String(payload.annualBudget).replace(/[^0-9.]/g, "")) : null);
            const rawIntake = payload.targetIntake || payload.preferredIntake;
            merged.preferences = {
                ...merged.preferences,
                destinations: {
                    ...(merged.preferences.destinations || {}),
                    ...(payload.preferredCountries ? { countries: Array.isArray(payload.preferredCountries) ? payload.preferredCountries : [payload.preferredCountries] } : {})
                },
                intake: {
                    ...(merged.preferences.intake || {}),
                    ...(rawIntake ? { preferredIntakes: Array.isArray(rawIntake) ? rawIntake : [rawIntake] } : {})
                },
                requirements: {
                    ...(merged.preferences.requirements || {}),
                    ...(payload.hostelRequired !== undefined ? { hostelRequired: payload.hostelRequired } : {})
                },
                study: {
                    ...(merged.preferences.study || {}),
                    ...(payload.instructionMedium ? { language: payload.instructionMedium } : {}),
                    ...(payload.course || payload.preferredCourse ? { course: payload.course || payload.preferredCourse } : {})
                },
                budget: {
                    ...(merged.preferences.budget || {}),
                    ...(budgetNum && !isNaN(budgetNum) ? { maximum: budgetNum } : {})
                },
                ...(payload.preferredCountries ? { preferredCountries: payload.preferredCountries } : {}),
                ...(payload.targetIntake ? { targetIntake: payload.targetIntake } : {}),
                ...(payload.preferredIntake ? { preferredIntake: payload.preferredIntake } : {}),
                ...(payload.intake_year ? { intake_year: payload.intake_year } : {}),
                ...(payload.intake_month ? { intake_month: payload.intake_month } : {}),
                ...(payload.intakeYear ? { intakeYear: payload.intakeYear } : {}),
                ...(payload.intakeMonth ? { intakeMonth: payload.intakeMonth } : {}),
                ...(payload.annualBudget ? { annualBudget: payload.annualBudget } : {}),
                ...(payload.preferredBudgetUsd != null ? { preferredBudgetUsd: Number(payload.preferredBudgetUsd) } : {}),
                ...(payload.instructionMedium ? { instructionMedium: payload.instructionMedium } : {}),
                ...(payload.course || payload.preferredCourse ? { course: payload.course || payload.preferredCourse, preferredCourse: payload.preferredCourse || payload.course } : {}),
                ...(payload.hostelRequired !== undefined ? { hostelRequired: payload.hostelRequired } : {})
            };
        }

        if (payload.discoverable !== undefined || payload.visibility?.discoverable !== undefined) {
            const disc = payload.discoverable !== undefined ? Boolean(payload.discoverable) : Boolean(payload.visibility.discoverable);
            merged.visibility = {
                ...(merged.visibility || {}),
                discoverable: disc
            };
        }

        const canonical = normalizeStudentProfile(merged);
        const completion = this.calculateCompletion(canonical);

        const updateData = {
            studentId: String(studentId),
            student_id: String(studentId),
            personal: canonical.personal,
            academic: canonical.academic,
            entrance: canonical.entrance,
            preferences: canonical.preferences,
            documents: canonical.documents,
            goals: canonical.goals,
            visibility: canonical.visibility,
            profileCompletion: completion.percentage
        };

        const updated = await studentProfileRepository.updateProfile(studentId, updateData);
        return this._formatProfileResponse(updated);
    }

    /**
     * Get completion details for authenticated student
     */
    async getProfileCompletion(studentId) {
        const profile = await studentProfileRepository.findByStudentId(studentId);
        return this.calculateCompletion(profile);
    }

    /**
     * Upload an essential student document directly to Cloudinary and attach to student profile
     * @param {string} studentId
     * @param {string} documentType - 'passport' | 'tenthCertificate' | 'twelfthMarksheet' | 'neetScorecard'
     * @param {Buffer} fileBuffer
     * @param {Object} fileMetadata
     */
    async uploadDocument(studentId, documentType, fileBuffer, fileMetadata = {}) {
        if (!studentId) {
            const error = new Error("Authenticated student ID is required.");
            error.statusCode = 401;
            error.code = "AUTHENTICATION_REQUIRED";
            throw error;
        }

        const validTypes = ["passport", "tenthCertificate", "twelfthMarksheet", "neetScorecard"];
        const normalizedType = String(documentType || "").trim();

        const docNames = {
            passport: "International Passport",
            tenthCertificate: "Class 10th Certificate",
            twelfthMarksheet: "Class 12th PCB Marksheet",
            neetScorecard: "NEET Official Scorecard"
        };

        const docDescriptions = {
            passport: "Valid front & back photo ID page",
            tenthCertificate: "Date of birth proof",
            twelfthMarksheet: "Physics, Chemistry, Biology scores",
            neetScorecard: "NTA verified scorecard PDF"
        };

        if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
            const error = new Error("Valid document file buffer is required.");
            error.statusCode = 400;
            error.code = "MISSING_FILE";
            throw error;
        }

        const sanitizedId = String(studentId).replace(/[^a-zA-Z0-9_-]/g, "_");
        const { uploadFileFromBuffer } = require("../../utilities/cloudinary.utility");

        const uploadResult = await uploadFileFromBuffer(fileBuffer, {
            folder: `mbbs/students/${sanitizedId}/documents`,
            public_id: `${normalizedType}_${Date.now()}`,
            resource_type: "auto",
            overwrite: true,
            invalidate: true
        });

        const fileUrl = uploadResult.secure_url || uploadResult.url;
        const uploadedAt = new Date();

        const docPayload = {
            name: docNames[normalizedType] || fileMetadata.originalname || "Document",
            description: docDescriptions[normalizedType] || "Uploaded document",
            url: fileUrl,
            publicId: uploadResult.public_id,
            status: "Uploaded",
            uploadedAt
        };

        // Update profile in DB
        let existing = await studentProfileRepository.findByStudentId(studentId);
        const documents = { ...(existing?.documents || {}), [normalizedType]: docPayload };
        const updated = await studentProfileRepository.updateProfile(studentId, { documents });

        return {
            success: true,
            message: `${docPayload.name} uploaded successfully.`,
            data: {
                documentType: normalizedType,
                ...docPayload,
                format: uploadResult.format,
                bytes: uploadResult.bytes
            }
        };
    }

    /**
     * Delete an uploaded document from student profile and Cloudinary
     */
    async deleteDocument(studentId, documentType) {
        if (!studentId) {
            const error = new Error("Authenticated student ID is required.");
            error.statusCode = 401;
            error.code = "AUTHENTICATION_REQUIRED";
            throw error;
        }

        const normalizedType = String(documentType || "").trim();
        const existing = await studentProfileRepository.findByStudentId(studentId);
        const currentDoc = existing?.documents?.[normalizedType];

        if (currentDoc?.publicId) {
            const { deleteImageByPublicId } = require("../../utilities/cloudinary.utility");
            try {
                await deleteImageByPublicId(currentDoc.publicId, "auto");
            } catch (e) {
                // Non-fatal
            }
        }

        const docNames = {
            passport: "International Passport",
            tenthCertificate: "Class 10th Certificate",
            twelfthMarksheet: "Class 12th PCB Marksheet",
            neetScorecard: "NEET Official Scorecard"
        };

        const docDescriptions = {
            passport: "Valid front & back photo ID page",
            tenthCertificate: "Date of birth proof",
            twelfthMarksheet: "Physics, Chemistry, Biology scores",
            neetScorecard: "NTA verified scorecard PDF"
        };

        const resetDoc = {
            name: docNames[normalizedType] || "Document",
            description: docDescriptions[normalizedType] || "",
            url: "",
            publicId: "",
            status: "Not Uploaded",
            uploadedAt: null
        };

        const documents = { ...(existing?.documents || {}), [normalizedType]: resetDoc };
        await studentProfileRepository.updateProfile(studentId, { documents });

        return {
            success: true,
            message: `${resetDoc.name} removed successfully.`
        };
    }

    /**
     * Upload any student image directly to Cloudinary
     */
    async uploadImage(studentId, fileBuffer, options = {}) {
        if (!studentId) {
            const error = new Error("Authenticated student ID is required.");
            error.statusCode = 401;
            error.code = "AUTHENTICATION_REQUIRED";
            throw error;
        }

        if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
            const error = new Error("Valid image file buffer is required.");
            error.statusCode = 400;
            error.code = "MISSING_FILE";
            throw error;
        }

        const sanitizedId = String(studentId).replace(/[^a-zA-Z0-9_-]/g, "_");
        const uploadResult = await uploadImageFromBuffer(fileBuffer, {
            folder: options.folder || "mbbs/students",
            public_id: `stu_${sanitizedId}_${Date.now()}`,
            overwrite: true,
            invalidate: true,
            transformation: options.transformation || [
                { quality: "auto:good", fetch_format: "auto" }
            ],
            ...options
        });

        const fileUrl = uploadResult.secure_url || uploadResult.url;

        // Persist photo URL into student profile in database
        try {
            await studentProfileRepository.updateProfile(studentId, {
                photo: fileUrl,
                photoUrl: fileUrl,
                avatar: fileUrl,
                "personal.photo": fileUrl,
                "personal.avatar": fileUrl
            });
        } catch (dbErr) {
            console.error("Warning: Failed to update StudentProfile photo field in DB:", dbErr.message);
        }

        // Also sync photo to Auth record in neet-auth
        try {
            const authConditions = [
                { student_id: String(studentId) },
                { studentId: String(studentId) }
            ];
            if (mongoose.Types.ObjectId.isValid(studentId)) {
                authConditions.push({ _id: new mongoose.Types.ObjectId(studentId) });
            }
            await Auth.updateOne(
                { $or: authConditions },
                { $set: { photo: fileUrl, avatar: fileUrl } }
            );
        } catch (authErr) {
            // Non-blocking sync
        }

        return {
            success: true,
            message: "Image uploaded successfully to Cloudinary and profile updated.",
            data: {
                url: fileUrl,
                secure_url: fileUrl,
                publicId: uploadResult.public_id,
                format: uploadResult.format,
                bytes: uploadResult.bytes,
                width: uploadResult.width,
                height: uploadResult.height,
                resource_type: uploadResult.resource_type
            }
        };
    }

    // Alias for backward compatibility
    async uploadProfilePhoto(studentId, fileBuffer, options = {}) {
        return this.uploadImage(studentId, fileBuffer, options);
    }
}

module.exports = new StudentProfileService();
