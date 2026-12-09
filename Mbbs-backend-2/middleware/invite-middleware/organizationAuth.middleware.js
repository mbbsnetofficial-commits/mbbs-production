"use strict";

/**
 * Enforces organization authentication context
 */
const requireOrganizationContext = (req, res, next) => {
    const orgId = req.user && (
        req.user.organizationId ||
        req.user.organization_id ||
        req.user.id ||
        req.user._id ||
        req.user.student_id
    );

    if (!orgId) {
        return res.status(401).json({
            success: false,
            error: {
                code: "AUTHENTICATION_REQUIRED",
                message: "Organization authentication required."
            }
        });
    }

    req.organizationId = String(orgId);
    next();
};

module.exports = {
    requireOrganizationContext
};
