"use strict";

const organizationStudentRepository = require("../../repositories/invite-repositories/organizationStudent.repository");
const Invite = require("../../models/invite-models/Invite");
const { INVITE_STATUS } = require("../../constants/invite-constants/invite.constants");

class OrganizationStudentService {
    /**
     * Maps raw student profile to organization-safe privacy DTO
     */
    _toOrganizationSafeDTO(student) {
        if (!student) return null;

        const personal = student.personal || {};
        const academic = student.academic || {};
        const entrance = student.entrance || {};
        const preferences = student.preferences || {};

        // 1. Personal Info mapping
        const loc = personal.location || {};
        const firstName = personal.firstName || "";
        const lastName = personal.lastName || "";
        const fullName = personal.fullName || (firstName || lastName ? `${firstName} ${lastName}`.trim() : "");
        const city = personal.city || loc.city || "";
        const state = personal.state || loc.state || "";
        const country = personal.country || loc.country || "";
        const nationality = personal.nationality || "";
        const dateOfBirth = personal.dateOfBirth || null;
        const gender = personal.gender || "";
        const photo = student.photo || student.photoUrl || student.avatar || personal.photo || personal.avatar || "";

        // 2. Academic Records mapping
        const school = academic.school || {};
        const sec = academic.secondary || {};
        const hs = academic.higherSecondary || {};
        const subj = academic.subjects || {};

        const physicsMarks = academic.physicsMarks ?? subj.physics?.marks ?? null;
        const chemistryMarks = academic.chemistryMarks ?? subj.chemistry?.marks ?? null;
        const biologyMarks = academic.biologyMarks ?? subj.biology?.marks ?? null;
        const englishMarks = academic.englishMarks ?? subj.english?.marks ?? null;

        let pcbPercentage = academic.pcbPercentage ?? academic.pcbAggregate ?? null;
        if (pcbPercentage == null && physicsMarks != null && chemistryMarks != null && biologyMarks != null) {
            pcbPercentage = Number(((physicsMarks + chemistryMarks + biologyMarks) / 3).toFixed(2));
        }

        const schoolName = academic.schoolName || school.name || "";
        const tenthMarks = academic.tenthMarks ?? sec.marks ?? null;
        const tenthBoard = academic.tenthBoard || sec.board || "";
        const tenthPassingYear = academic.tenthPassingYear ?? sec.passingYear ?? null;
        const twelfthMarks = academic.twelfthMarks ?? hs.marks ?? null;
        const twelfthBoard = academic.twelfthBoard || academic.boardOfEducation || hs.board || "";
        const twelfthPassingYear = academic.twelfthPassingYear ?? hs.passingYear ?? null;

        const eleventhMarks = academic.eleventhMarks ?? null;
        const eleventhBoard = academic.eleventhBoard || "";
        const eleventhPassingYear = academic.eleventhPassingYear ?? null;
        const eleventhSchool = academic.eleventhSchool || "";
        const tenthSchool = academic.tenthSchool || schoolName;
        const twelfthSchool = academic.twelfthSchool || schoolName;
        const twelfthGrade = academic.twelfthGrade || "";
        const englishTestType = academic.englishTestType || "";
        const englishTestScore = academic.englishTestScore || "";
        const englishTestYear = academic.englishTestYear ?? null;

        // 3. NEET & Entrance Exam mapping
        const exams = Array.isArray(entrance.exams) ? entrance.exams : [];
        const neetExam = exams.find(e => (e.exam || "").toUpperCase() === "NEET") || exams[0] || {};
        const neetScore = entrance.neetScore ?? entrance.score ?? neetExam.score ?? null;
        const neetYear = entrance.neetYear ?? entrance.examYear ?? neetExam.year ?? null;
        const neetQualified = entrance.neetQualified ?? entrance.qualified ?? neetExam.qualified ?? null;
        const ucatScore = entrance.ucatScore ?? exams.find(e => (e.exam || "").toUpperCase() === "UCAT")?.score ?? null;
        const isatScore = entrance.isatScore ?? exams.find(e => (e.exam || "").toUpperCase() === "ISAT")?.score ?? null;
        const gamsatScore = entrance.gamsatScore ?? exams.find(e => (e.exam || "").toUpperCase() === "GAMSAT")?.score ?? null;
        const mcatScore = entrance.mcatScore ?? exams.find(e => (e.exam || "").toUpperCase() === "MCAT")?.score ?? null;

        // 4. MBBS Matching Preferences mapping
        const study = preferences.study || {};
        const dest = preferences.destinations || {};
        const intake = preferences.intake || {};
        const budget = preferences.budget || {};
        const req = preferences.requirements || {};

        let preferredCountries = (Array.isArray(preferences.preferredCountries) && preferences.preferredCountries.length > 0)
            ? preferences.preferredCountries
            : ((Array.isArray(dest.countries) && dest.countries.length > 0) ? dest.countries : []);

        const preferredUniversities = (Array.isArray(preferences.preferredUniversities) && preferences.preferredUniversities.length > 0)
            ? preferences.preferredUniversities
            : (dest.universities || []);

        const preferredBudgetUsd = preferences.preferredBudgetUsd ?? budget.maximum ?? null;
        const annualBudget = preferences.annualBudget || (preferredBudgetUsd != null ? `${preferredBudgetUsd} USD` : "Flexible");
        const course = preferences.course || study.course || "Doctor of Medicine (MD / MBBS)";
        const preferredCourse = preferences.preferredCourse || course;
        const specialization = preferences.specialization || study.specialization || "";
        const preferredIntake = preferences.preferredIntake || preferences.targetIntake || intake.preferredIntakes?.[0] || "";
        const intake_year = preferences.intake_year || preferences.intakeYear || "";
        const intake_month = preferences.intake_month || preferences.intakeMonth || "";
        const preferredLanguage = preferences.preferredLanguage || preferences.instructionMedium || study.language || "English";
        const hostelRequired = preferences.hostelRequired ?? req.hostelRequired ?? null;

        return {
            studentId: student.studentId || student.student_id || String(student._id),
            photo,
            avatar: photo,
            personal: {
                fullName,
                firstName,
                lastName,
                dateOfBirth,
                gender,
                city,
                state,
                country,
                nationality,
                photo
            },
            academic: {
                tenthMarks,
                tenthBoard,
                tenthPassingYear,
                tenthSchool,
                eleventhMarks,
                eleventhBoard,
                eleventhPassingYear,
                eleventhSchool,
                twelfthMarks,
                twelfthGrade,
                twelfthBoard,
                twelfthPassingYear,
                twelfthSchool,
                boardOfEducation: twelfthBoard,
                schoolName,
                physicsMarks,
                chemistryMarks,
                biologyMarks,
                englishMarks,
                pcbPercentage,
                pcbAggregate: pcbPercentage,
                englishTestType,
                englishTestScore,
                englishTestYear
            },
            entrance: {
                examinationType: neetExam.exam || "NEET",
                examType: neetExam.exam || "NEET",
                neetScore,
                score: neetScore,
                neetYear,
                examYear: neetYear,
                neetQualified,
                qualified: neetQualified,
                ucatScore,
                isatScore,
                gamsatScore,
                mcatScore,
                exams
            },
            preferences: {
                course,
                preferredCourse,
                specialization,
                preferredCountries,
                preferredCountriesDisplay: preferredCountries.length > 0 ? preferredCountries.join(", ") : "Open to all international destinations",
                preferredUniversities,
                preferredBudgetUsd,
                annualBudget,
                preferredIntake,
                targetIntake: preferredIntake,
                intake_year,
                intake_month,
                preferredLanguage,
                instructionMedium: preferredLanguage,
                hostelRequired
            },
            profileCompletion: student.profileCompletion || 0,
            createdAt: student.createdAt
        };
    }

    /**
     * Discover / filter students for the organization with invitation status overlay
     */
    async getStudents(filters = {}, { page = 1, limit = 20, sortBy, sortOrder } = {}, organizationId = null) {
        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const { items, total } = await organizationStudentRepository.discoverStudents(filters, {
            page: parsedPage,
            limit: parsedLimit,
            sortBy,
            sortOrder
        });

        const safeStudents = items.map(s => this._toOrganizationSafeDTO(s));
        const totalPages = Math.ceil(total / parsedLimit) || 1;

        if (organizationId && safeStudents.length > 0) {
            try {
                const studentIds = safeStudents.map(s => String(s.studentId)).filter(Boolean);
                const existingInvites = await Invite.find({
                    organizationId: String(organizationId),
                    $or: [
                        { studentId: { $in: studentIds } },
                        { student_id: { $in: studentIds } }
                    ]
                })
                .select("_id studentId student_id status subject createdAt")
                .sort({ createdAt: -1 })
                .lean();

                const inviteMap = new Map();
                for (const inv of existingInvites) {
                    const sId = String(inv.studentId || inv.student_id);
                    if (!inviteMap.has(sId)) {
                        const isActive = [INVITE_STATUS.PENDING, INVITE_STATUS.VIEWED].includes(inv.status);
                        inviteMap.set(sId, {
                            id: String(inv._id),
                            status: inv.status,
                            subject: inv.subject,
                            createdAt: inv.createdAt,
                            isActive
                        });
                    }
                }

                for (const student of safeStudents) {
                    const inv = inviteMap.get(String(student.studentId));
                    student.invitation = inv || null;
                    student.hasActiveInvite = Boolean(inv && inv.isActive);
                    student.inviteStatus = inv ? inv.status : null;
                }
            } catch (invErr) {
                // Non-blocking fallback
            }
        }

        return {
            items: safeStudents,
            pagination: {
                page: parsedPage,
                limit: parsedLimit,
                total,
                totalPages
            }
        };
    }

    /**
     * Get single student profile for organization with invitation status overlay
     */
    async getStudentById(studentId, organizationId = null) {
        const student = await organizationStudentRepository.findStudentById(studentId);
        if (!student) {
            const error = new Error("Student profile not found");
            error.statusCode = 404;
            error.code = "STUDENT_NOT_FOUND";
            throw error;
        }

        const safeStudent = this._toOrganizationSafeDTO(student);

        if (organizationId && safeStudent) {
            try {
                const sId = String(safeStudent.studentId);
                const existingInvite = await Invite.findOne({
                    organizationId: String(organizationId),
                    $or: [
                        { studentId: sId },
                        { student_id: sId }
                    ]
                })
                .select("_id status subject createdAt")
                .sort({ createdAt: -1 })
                .lean();

                if (existingInvite) {
                    const isActive = [INVITE_STATUS.PENDING, INVITE_STATUS.VIEWED].includes(existingInvite.status);
                    safeStudent.invitation = {
                        id: String(existingInvite._id),
                        status: existingInvite.status,
                        subject: existingInvite.subject,
                        createdAt: existingInvite.createdAt,
                        isActive
                    };
                    safeStudent.hasActiveInvite = isActive;
                    safeStudent.inviteStatus = existingInvite.status;
                } else {
                    safeStudent.invitation = null;
                    safeStudent.hasActiveInvite = false;
                    safeStudent.inviteStatus = null;
                }
            } catch (err) {
                // Non-blocking fallback
            }
        }

        return safeStudent;
    }
}

module.exports = new OrganizationStudentService();
