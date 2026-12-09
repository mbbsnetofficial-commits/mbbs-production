"use strict";

const mongoose = require("mongoose");

/**
 * Validates that :inviteId param is a valid MongoDB ObjectId
 */
const validateInviteIdParam = (req, res, next) => {
    const { inviteId } = req.params;
    if (!inviteId || !mongoose.Types.ObjectId.isValid(inviteId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid invite ID format.",
            code: "INVALID_INVITE_ID"
        });
    }
    next();
};

/**
 * Validates pagination and status query parameters for invite listings
 */
const validateInviteQueryParams = (req, res, next) => {
    if (req.query.page !== undefined) {
        const page = Number(req.query.page);
        if (isNaN(page) || page < 1) {
            return res.status(400).json({
                success: false,
                message: "Page parameter must be a positive integer.",
                code: "VALIDATION_ERROR"
            });
        }
    }

    if (req.query.limit !== undefined) {
        const limit = Number(req.query.limit);
        if (isNaN(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({
                success: false,
                message: "Limit parameter must be an integer between 1 and 100.",
                code: "VALIDATION_ERROR"
            });
        }
    }

    if (req.query.status !== undefined) {
        const validStatuses = ["PENDING", "VIEWED", "ACCEPTED", "DECLINED", "EXPIRED", "CANCELLED"];
        if (!validStatuses.includes(String(req.query.status).toUpperCase())) {
            return res.status(400).json({
                success: false,
                message: `Status must be one of: ${validStatuses.join(", ")}`,
                code: "INVALID_INVITE_STATUS"
            });
        }
    }

    next();
};

/**
 * Validates decline payload
 */
const validateDeclineBody = (req, res, next) => {
    const { reason, comment } = req.body || {};

    if (reason !== undefined && typeof reason !== "string") {
        return res.status(400).json({
            success: false,
            message: "Reason must be a string.",
            code: "VALIDATION_ERROR"
        });
    }

    if (comment !== undefined && typeof comment !== "string") {
        return res.status(400).json({
            success: false,
            message: "Comment must be a string.",
            code: "VALIDATION_ERROR"
        });
    }

    next();
};

/**
 * Validates profile body structure, types, and constraints for both legacy and canonical schemas
 */
const validateProfileBody = (req, res, next) => {
    const body = req.body;
    if (body !== undefined && (typeof body !== "object" || body === null || Array.isArray(body))) {
        return res.status(400).json({
            success: false,
            message: "Profile payload must be a valid JSON object.",
            code: "VALIDATION_ERROR"
        });
    }

    if (!body || Object.keys(body).length === 0) {
        return next();
    }

    const { personal, academic, entrance, preferences, goals, visibility } = body;

    // 1. Personal validation
    if (personal !== undefined) {
        if (typeof personal !== "object" || personal === null || Array.isArray(personal)) {
            return res.status(400).json({
                success: false,
                message: "personal must be a valid object.",
                code: "VALIDATION_ERROR"
            });
        }
        if (personal.dateOfBirth !== undefined && personal.dateOfBirth !== null) {
            const dob = new Date(personal.dateOfBirth);
            if (isNaN(dob.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "personal.dateOfBirth must be a valid ISO date.",
                    code: "VALIDATION_ERROR"
                });
            }
        }
    }

    // 2. Academic validation
    if (academic !== undefined) {
        if (typeof academic !== "object" || academic === null || Array.isArray(academic)) {
            return res.status(400).json({
                success: false,
                message: "academic must be a valid object.",
                code: "VALIDATION_ERROR"
            });
        }

        // Validate secondary
        const sec = academic.secondary;
        if (sec !== undefined && sec !== null) {
            if (sec.marks !== undefined && sec.marks !== null) {
                const marks = Number(sec.marks);
                if (isNaN(marks) || marks < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "academic.secondary.marks must be a non-negative number.",
                        code: "VALIDATION_ERROR"
                    });
                }
            }
            if (sec.maximumMarks !== undefined && sec.maximumMarks !== null) {
                const max = Number(sec.maximumMarks);
                if (isNaN(max) || max <= 0) {
                    return res.status(400).json({
                        success: false,
                        message: "academic.secondary.maximumMarks must be a positive number.",
                        code: "VALIDATION_ERROR"
                    });
                }
                if (sec.marks !== undefined && sec.marks !== null && Number(sec.marks) > max) {
                    return res.status(400).json({
                        success: false,
                        message: "academic.secondary.marks cannot exceed maximumMarks.",
                        code: "VALIDATION_ERROR"
                    });
                }
            }
        }

        // Validate higherSecondary
        const hs = academic.higherSecondary;
        if (hs !== undefined && hs !== null) {
            if (hs.marks !== undefined && hs.marks !== null) {
                const marks = Number(hs.marks);
                if (isNaN(marks) || marks < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "academic.higherSecondary.marks must be a non-negative number.",
                        code: "VALIDATION_ERROR"
                    });
                }
            }
            if (hs.maximumMarks !== undefined && hs.maximumMarks !== null) {
                const max = Number(hs.maximumMarks);
                if (isNaN(max) || max <= 0) {
                    return res.status(400).json({
                        success: false,
                        message: "academic.higherSecondary.maximumMarks must be a positive number.",
                        code: "VALIDATION_ERROR"
                    });
                }
                if (hs.marks !== undefined && hs.marks !== null && Number(hs.marks) > max) {
                    return res.status(400).json({
                        success: false,
                        message: "academic.higherSecondary.marks cannot exceed maximumMarks.",
                        code: "VALIDATION_ERROR"
                    });
                }
            }
        }

        // Validate subjects
        const subjects = academic.subjects;
        if (subjects !== undefined && subjects !== null) {
            for (const subjKey of ["physics", "chemistry", "biology", "english"]) {
                const subj = subjects[subjKey];
                if (subj !== undefined && subj !== null) {
                    if (subj.marks !== undefined && subj.marks !== null) {
                        const marks = Number(subj.marks);
                        if (isNaN(marks) || marks < 0) {
                            return res.status(400).json({
                                success: false,
                                message: `academic.subjects.${subjKey}.marks must be a non-negative number.`,
                                code: "VALIDATION_ERROR"
                            });
                        }
                    }
                    if (subj.maximumMarks !== undefined && subj.maximumMarks !== null) {
                        const max = Number(subj.maximumMarks);
                        if (isNaN(max) || max <= 0) {
                            return res.status(400).json({
                                success: false,
                                message: `academic.subjects.${subjKey}.maximumMarks must be a positive number.`,
                                code: "VALIDATION_ERROR"
                            });
                        }
                        if (subj.marks !== undefined && subj.marks !== null && Number(subj.marks) > max) {
                            return res.status(400).json({
                                success: false,
                                message: `academic.subjects.${subjKey}.marks cannot exceed maximumMarks.`,
                                code: "VALIDATION_ERROR"
                            });
                        }
                    }
                }
            }
        }
    }

    // 3. Entrance validation
    if (entrance !== undefined) {
        if (typeof entrance !== "object" || entrance === null || Array.isArray(entrance)) {
            return res.status(400).json({
                success: false,
                message: "entrance must be a valid object.",
                code: "VALIDATION_ERROR"
            });
        }
        if (entrance.exams !== undefined && entrance.exams !== null) {
            if (!Array.isArray(entrance.exams)) {
                return res.status(400).json({
                    success: false,
                    message: "entrance.exams must be an array.",
                    code: "VALIDATION_ERROR"
                });
            }
            for (let i = 0; i < entrance.exams.length; i++) {
                const exam = entrance.exams[i];
                if (typeof exam !== "object" || exam === null) {
                    return res.status(400).json({
                        success: false,
                        message: `entrance.exams[${i}] must be an object.`,
                        code: "VALIDATION_ERROR"
                    });
                }
                if (exam.score !== undefined && exam.score !== null) {
                    const score = Number(exam.score);
                    if (isNaN(score) || score < 0) {
                        return res.status(400).json({
                            success: false,
                            message: `entrance.exams[${i}].score must be a non-negative number.`,
                            code: "VALIDATION_ERROR"
                        });
                    }
                }
                if (exam.maximumScore !== undefined && exam.maximumScore !== null) {
                    const max = Number(exam.maximumScore);
                    if (isNaN(max) || max <= 0) {
                        return res.status(400).json({
                            success: false,
                            message: `entrance.exams[${i}].maximumScore must be a positive number.`,
                            code: "VALIDATION_ERROR"
                        });
                    }
                    if (exam.score !== undefined && exam.score !== null && Number(exam.score) > max) {
                        return res.status(400).json({
                            success: false,
                            message: `entrance.exams[${i}].score cannot exceed maximumScore.`,
                            code: "VALIDATION_ERROR"
                        });
                    }
                }
                if (exam.percentile !== undefined && exam.percentile !== null) {
                    const pct = Number(exam.percentile);
                    if (isNaN(pct) || pct < 0 || pct > 100) {
                        return res.status(400).json({
                            success: false,
                            message: `entrance.exams[${i}].percentile must be a number between 0 and 100.`,
                            code: "VALIDATION_ERROR"
                        });
                    }
                }
                if (exam.rank !== undefined && exam.rank !== null) {
                    const rank = Number(exam.rank);
                    if (isNaN(rank) || rank < 1) {
                        return res.status(400).json({
                            success: false,
                            message: `entrance.exams[${i}].rank must be a positive integer.`,
                            code: "VALIDATION_ERROR"
                        });
                    }
                }
                if (exam.qualified !== undefined && exam.qualified !== null && typeof exam.qualified !== "boolean") {
                    return res.status(400).json({
                        success: false,
                        message: `entrance.exams[${i}].qualified must be a boolean.`,
                        code: "VALIDATION_ERROR"
                    });
                }
            }
        }
    }

    // 4. Preferences validation
    if (preferences !== undefined) {
        if (typeof preferences !== "object" || preferences === null || Array.isArray(preferences)) {
            return res.status(400).json({
                success: false,
                message: "preferences must be a valid object.",
                code: "VALIDATION_ERROR"
            });
        }
        if (preferences.budget !== undefined && preferences.budget !== null) {
            const b = preferences.budget;
            if (b.minimum !== undefined && b.minimum !== null) {
                const min = Number(b.minimum);
                if (isNaN(min) || min < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "preferences.budget.minimum must be a non-negative number.",
                        code: "VALIDATION_ERROR"
                    });
                }
            }
            if (b.maximum !== undefined && b.maximum !== null) {
                const max = Number(b.maximum);
                if (isNaN(max) || max < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "preferences.budget.maximum must be a non-negative number.",
                        code: "VALIDATION_ERROR"
                    });
                }
            }
            if (b.minimum !== undefined && b.minimum !== null && b.maximum !== undefined && b.maximum !== null) {
                if (Number(b.minimum) > Number(b.maximum)) {
                    return res.status(400).json({
                        success: false,
                        message: "preferences.budget.minimum cannot exceed maximum.",
                        code: "VALIDATION_ERROR"
                    });
                }
            }
        }
        if (preferences.requirements !== undefined && preferences.requirements !== null) {
            const reqs = preferences.requirements;
            if (reqs.hostelRequired !== undefined && reqs.hostelRequired !== null && typeof reqs.hostelRequired !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "preferences.requirements.hostelRequired must be a boolean or null.",
                    code: "VALIDATION_ERROR"
                });
            }
            if (reqs.scholarshipRequired !== undefined && reqs.scholarshipRequired !== null && typeof reqs.scholarshipRequired !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "preferences.requirements.scholarshipRequired must be a boolean or null.",
                    code: "VALIDATION_ERROR"
                });
            }
        }
    }

    // 5. Visibility validation
    if (visibility !== undefined && visibility !== null) {
        if (visibility.discoverable !== undefined && visibility.discoverable !== null && typeof visibility.discoverable !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "visibility.discoverable must be a boolean.",
                code: "VALIDATION_ERROR"
            });
        }
    }

    next();
};

module.exports = {
    validateInviteIdParam,
    validateInviteQueryParams,
    validateDeclineBody,
    validateProfileBody
};
