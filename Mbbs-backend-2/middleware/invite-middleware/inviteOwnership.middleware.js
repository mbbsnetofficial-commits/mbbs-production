"use strict";

/**
 * Ensures authenticated student context exists on the request
 */
const requireStudentContext = (req, res, next) => {
    const studentId = req.user && (req.user.student_id || req.user.id || req.user._id);

    if (!studentId) {
        return res.status(401).json({
            success: false,
            message: "Student authentication required.",
            code: "AUTHENTICATION_REQUIRED"
        });
    }

    req.studentId = String(studentId);
    next();
};

module.exports = {
    requireStudentContext
};
