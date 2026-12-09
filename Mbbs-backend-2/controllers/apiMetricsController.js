"use strict";

const applyboardSwagger = require("../swagger.applyboard");

// In-memory cached result
let cachedMetrics = null;

function computeBackend2Metrics() {
    if (cachedMetrics) {
        return { ...cachedMetrics, timestamp: new Date().toISOString() };
    }

    // 1. Gather all ApplyBoard modules and operations from swagger.applyboard.js
    const applyboardTagPaths = {};
    for (const [path, methods] of Object.entries(applyboardSwagger.paths || {})) {
        for (const [method, spec] of Object.entries(methods)) {
            const tag = (spec.tags && spec.tags[0]) || "ApplyBoard";
            applyboardTagPaths[tag] = applyboardTagPaths[tag] || [];
            applyboardTagPaths[tag].push(`${method.toUpperCase()} ${path}`);
        }
    }

    const applyboardModules = (applyboardSwagger.tags || []).map((t) => ({
        name: `ApplyBoard ${t.name}`,
        description: t.description,
        operations: (applyboardTagPaths[t.name] || []).length,
        category: t.name.toLowerCase().includes("admin") ? "admin" : "applyboard",
        service: t.name.toLowerCase().includes("admin") ? "CseApiService" : (t.name.includes("Invite") || t.name.includes("Partner") ? "UniversityInvitesApiService" : "CseApiService"),
        screen: `ApplyBoard ${t.name}`,
        endpoints: applyboardTagPaths[t.name] || []
    }));

    const applyboardTotalOps = applyboardModules.reduce((acc, m) => acc + m.operations, 0);

    // 2. Base Core Backend 2 modules (CSE, Leads, Chat, Invites, ISAT, GAMSAT, MCAT)
    const baseModules = [
        {
            name: "Course Search Engine (CSE) Admin",
            category: "admin",
            service: "CseApiService",
            screen: "Course Search Engine (CSE)",
            operations: 23,
            endpoints: [
                "GET /api/v1/cse/countries",
                "GET /api/v1/cse/countries/:countryId/questions",
                "GET /api/v1/cse/universities/:identifier",
                "POST /api/v1/cse/recommendations",
                "GET /api/v1/cse/recommendations/:sessionId",
                "POST /api/v1/cse/seed",
                "GET /api/v1/cse/admin/countries",
                "POST /api/v1/cse/admin/countries",
                "POST /api/v1/cse/admin/countries/bulk",
                "GET /api/v1/cse/admin/countries/:id",
                "PATCH /api/v1/cse/admin/countries/:id",
                "DELETE /api/v1/cse/admin/countries/:id",
                "GET /api/v1/cse/admin/universities",
                "POST /api/v1/cse/admin/universities",
                "POST /api/v1/cse/admin/universities/bulk",
                "GET /api/v1/cse/admin/universities/:id",
                "PATCH /api/v1/cse/admin/universities/:id",
                "DELETE /api/v1/cse/admin/universities/:id",
                "GET /api/v1/cse/admin/courses",
                "POST /api/v1/cse/admin/courses",
                "GET /api/v1/cse/admin/courses/:id",
                "PATCH /api/v1/cse/admin/courses/:id",
                "DELETE /api/v1/cse/admin/courses/:id"
            ]
        },
        {
            name: "Expert Callback Leads CRM",
            category: "admin",
            service: "CseApiService",
            screen: "Expert Callback Leads",
            operations: 5,
            endpoints: [
                "GET /api/v1/cse/admin/expert-leads",
                "POST /api/v1/cse/admin/expert-leads",
                "GET /api/v1/cse/admin/expert-leads/:id",
                "PATCH /api/v1/cse/admin/expert-leads/:id",
                "DELETE /api/v1/cse/admin/expert-leads/:id"
            ]
        },
        {
            name: "Chat Admin & Moderation",
            category: "admin",
            service: "ChatApiService",
            screen: "Community Chat Admin",
            operations: 17,
            endpoints: [
                "GET /api/v1/chat/admin/groups",
                "POST /api/v1/chat/admin/groups",
                "PUT /api/v1/chat/admin/groups/:id",
                "DELETE /api/v1/chat/admin/groups/:id",
                "GET /api/v1/chat/admin/abuse-reports",
                "PATCH /api/v1/chat/admin/abuse-reports/:id/resolve",
                "GET /api/v1/chat/admin/stats",
                "POST /api/v1/chat/admin/users/:userId/ban",
                "DELETE /api/v1/chat/admin/users/:userId/ban",
                "DELETE /api/v1/chat/admin/messages/:messageId",
                "POST /api/v1/chat/admin/messages/purge-spam",
                "GET /api/v1/chat/admin/system-toggles",
                "PATCH /api/v1/chat/admin/system-toggles",
                "GET /api/v1/chat/admin/channels",
                "POST /api/v1/chat/admin/channels",
                "PUT /api/v1/chat/admin/channels/:id",
                "DELETE /api/v1/chat/admin/channels/:id"
            ]
        },
        {
            name: "University Partner Admin Onboarding",
            category: "admin",
            service: "UniversityInvitesApiService",
            screen: "University Onboarding & Access Control",
            operations: 7,
            endpoints: [
                "POST /api/v1/admin/universities/provision",
                "GET /api/v1/admin/universities/accounts",
                "GET /api/v1/admin/universities/access-requests",
                "POST /api/v1/admin/universities/access-requests/:id/approve",
                "POST /api/v1/admin/universities/access-requests/:id/reject",
                "PATCH /api/v1/admin/universities/:id/status",
                "POST /api/v1/admin/universities/:id/reset-password"
            ]
        },
        {
            name: "CSE Open University Finder & Recommendations",
            category: "student",
            service: "CseApiService",
            screen: "Open University Finder",
            operations: 12,
            endpoints: [
                "GET /api/v1/cse/countries",
                "GET /api/v1/cse/countries/:countryId/questions",
                "GET /api/v1/cse/questions",
                "GET /api/v1/cse/universities",
                "GET /api/v1/cse/universities/:identifier",
                "GET /api/v1/cse/universities/:identifier/courses",
                "GET /api/v1/cse/universities/:identifier/requirements",
                "POST /api/v1/cse/recommendations",
                "GET /api/v1/cse/recommendations/:sessionId",
                "POST /api/v1/cse/saved-universities",
                "GET /api/v1/cse/saved-universities",
                "DELETE /api/v1/cse/saved-universities/:universityId"
            ]
        },
        {
            name: "Real-Time Community Chat Messaging",
            category: "student",
            service: "ChatApiService",
            screen: "Student Community Chat",
            operations: 18,
            endpoints: [
                "GET /api/v1/chat/groups",
                "GET /api/v1/chat/groups/:id",
                "GET /api/v1/chat/groups/:id/messages",
                "POST /api/v1/chat/groups/:id/messages",
                "POST /api/v1/chat/groups/:id/messages/:messageId/reactions",
                "DELETE /api/v1/chat/groups/:id/messages/:messageId/reactions",
                "GET /api/v1/chat/users/search",
                "GET /api/v1/chat/users/:id/presence",
                "POST /api/v1/chat/users/:id/block",
                "DELETE /api/v1/chat/users/:id/block",
                "POST /api/v1/chat/abuse-reports",
                "GET /api/v1/chat/direct/conversations",
                "GET /api/v1/chat/direct/:recipientId/messages",
                "POST /api/v1/chat/direct/:recipientId/messages",
                "PATCH /api/v1/chat/direct/:recipientId/read",
                "GET /api/v1/chat/unread-counts",
                "POST /api/v1/chat/typing",
                "GET /api/v1/chat/pinned-messages"
            ]
        },
        {
            name: "MedGuide AI Chatbot",
            category: "student",
            service: "CseApiService",
            screen: "MedGuide AI",
            operations: 2,
            endpoints: [
                "POST /api/v1/chatbot/chat",
                "GET /api/v1/chatbot/health"
            ]
        },
        {
            name: "KnowledgeBase AI Vector Search",
            category: "student",
            service: "CseApiService",
            screen: "KnowledgeBase AI",
            operations: 2,
            endpoints: [
                "POST /api/v1/knowledge-base/query",
                "POST /api/v1/knowledge-base/hybrid-search"
            ]
        },
        {
            name: "Student Candidate Profile & Dossier",
            category: "student",
            service: "UniversityInvitesApiService",
            screen: "Student Profile",
            operations: 4,
            endpoints: [
                "GET /api/v1/student/profile",
                "PUT /api/v1/student/profile",
                "PATCH /api/v1/student/profile/visibility",
                "GET /api/v1/student/profile/audit"
            ]
        },
        {
            name: "Student Admission Invites Lifecycle",
            category: "student",
            service: "UniversityInvitesApiService",
            screen: "Student Invites",
            operations: 7,
            endpoints: [
                "GET /api/v1/student/invites/summary",
                "GET /api/v1/student/invites",
                "GET /api/v1/student/invites/:inviteId",
                "POST /api/v1/student/invites/:inviteId/accept",
                "POST /api/v1/student/invites/:inviteId/decline",
                "GET /api/v1/student/invites/:inviteId/attachments",
                "GET /api/v1/student/invites/history"
            ]
        },
        {
            name: "University Organization Portal & Invites Management",
            category: "student",
            service: "UniversityInvitesApiService",
            screen: "University Portal",
            operations: 18,
            endpoints: [
                "GET /api/v1/organization/dashboard",
                "GET /api/v1/organization/students/search",
                "GET /api/v1/organization/students/:studentId",
                "POST /api/v1/organization/invites",
                "GET /api/v1/organization/invites",
                "GET /api/v1/organization/invites/:inviteId",
                "POST /api/v1/organization/invites/:inviteId/cancel",
                "GET /api/v1/organization/templates",
                "POST /api/v1/organization/templates",
                "PUT /api/v1/organization/templates/:templateId",
                "DELETE /api/v1/organization/templates/:templateId",
                "GET /api/v1/organization/profile",
                "PUT /api/v1/organization/profile",
                "GET /api/v1/organization/notifications",
                "GET /api/v1/organization/notifications/unread-count",
                "PATCH /api/v1/organization/notifications/:id/read",
                "PATCH /api/v1/organization/notifications/read-all",
                "GET /api/v1/organization/stats"
            ]
        },
        {
            name: "University Authentication & Access Workflow",
            category: "student",
            service: "UniversityInvitesApiService",
            screen: "University Auth",
            operations: 7,
            endpoints: [
                "POST /api/v1/university/auth/login",
                "POST /api/v1/university/auth/forgot-password",
                "POST /api/v1/university/auth/reset-password",
                "POST /api/v1/university/auth/change-password",
                "POST /api/v1/university/auth/access-request",
                "GET /api/v1/university/auth/session",
                "POST /api/v1/university/auth/logout"
            ]
        },
        {
            name: "ISAT Examination & Practice Suite",
            category: "student",
            service: "EcosystemEngine",
            screen: "ISAT Exam Suite",
            operations: 44,
            endpoints: [
                "POST /api/v1/isat/test/session",
                "GET /api/v1/isat/test/session/:sessionId",
                "POST /api/v1/isat/test/session/:sessionId/answer",
                "POST /api/v1/isat/test/session/:sessionId/submit",
                "GET /api/v1/isat/test/session/:sessionId/review",
                "GET /api/v1/isat/dashboard/kpis",
                "GET /api/v1/isat/dashboard/learning-report",
                "GET /api/v1/isat/streaks",
                "GET /api/v1/isat/previous-year-tests"
            ]
        },
        {
            name: "GAMSAT Examination & Section Practice Suite",
            category: "student",
            service: "EcosystemEngine",
            screen: "GAMSAT Exam Suite",
            operations: 31,
            endpoints: [
                "POST /api/v1/gamsat/test/session",
                "GET /api/v1/gamsat/test/session/:sessionId",
                "POST /api/v1/gamsat/test/session/:sessionId/answer",
                "POST /api/v1/gamsat/test/session/:sessionId/submit",
                "GET /api/v1/gamsat/test/session/:sessionId/review",
                "GET /api/v1/gamsat/dashboard/kpis",
                "GET /api/v1/gamsat/streaks",
                "GET /api/v1/gamsat/previous-year-tests"
            ]
        },
        {
            name: "MCAT Full Practice & Timed Exam Suite",
            category: "student",
            service: "EcosystemEngine",
            screen: "MCAT Exam Suite",
            operations: 37,
            endpoints: [
                "POST /api/v1/mcat/test/session",
                "GET /api/v1/mcat/test/session/:sessionId",
                "POST /api/v1/mcat/test/session/:sessionId/answer",
                "POST /api/v1/mcat/test/session/:sessionId/submit",
                "GET /api/v1/mcat/test/session/:sessionId/review",
                "GET /api/v1/mcat/dashboard/kpis",
                "GET /api/v1/mcat/streaks",
                "GET /api/v1/mcat/previous-year-tests"
            ]
        }
    ];

    const baseTotalOps = baseModules.reduce((acc, m) => acc + m.operations, 0); // 227
    const totalOperations = baseTotalOps + applyboardTotalOps; // 227 + 77 = 304

    const adminOps = baseModules.filter(m => m.category === "admin").reduce((acc, m) => acc + m.operations, 0)
        + applyboardModules.filter(m => m.category === "admin").reduce((acc, m) => acc + m.operations, 0); // 52 + 21 = 73

    const studentOps = totalOperations - adminOps; // 304 - 73 = 231

    const allModules = [...baseModules, ...applyboardModules];

    const uniquePaths = new Set();
    allModules.forEach((m) => {
        (m.endpoints || []).forEach((e) => {
            const p = e.split(" ")[1] || e;
            uniquePaths.add(p);
        });
    });

    cachedMetrics = {
        backend: {
            name: "Community & Discovery Backend",
            cluster: "backend2",
            host: "api2.mbbs.net",
            baseUrl: "https://api2.mbbs.net",
            status: "Operational"
        },
        metrics: {
            totalOperations,
            totalEndpoints: uniquePaths.size,
            modulesCount: allModules.length,
            adminOperations: adminOps,
            studentOperations: studentOps,
            applyboardOperations: applyboardTotalOps
        },
        applyboard: {
            name: "ApplyBoard-Inspired Study Abroad Suite",
            totalOperations: applyboardTotalOps,
            modulesCount: applyboardModules.length,
            modules: applyboardModules
        },
        modules: allModules
    };

    return { ...cachedMetrics, timestamp: new Date().toISOString() };
}

exports.getApiMetrics = (req, res) => {
    try {
        const data = computeBackend2Metrics();
        return res.status(200).json({
            status: "success",
            data
        });
    } catch (error) {
        return res.status(500).json({
            status: "error",
            message: "Failed to calculate backend route metrics",
            error: error.message
        });
    }
};

exports.getRoutesCount = (req, res) => {
    try {
        const data = computeBackend2Metrics();
        return res.status(200).json({
            status: "success",
            totalOperations: data.metrics.totalOperations,
            totalEndpoints: data.metrics.totalEndpoints,
            modulesCount: data.metrics.modulesCount,
            adminOperations: data.metrics.adminOperations,
            studentOperations: data.metrics.studentOperations,
            applyboardOperations: data.metrics.applyboardOperations,
            backend: data.backend
        });
    } catch (error) {
        return res.status(500).json({
            status: "error",
            message: "Failed to calculate routes count",
            error: error.message
        });
    }
};
