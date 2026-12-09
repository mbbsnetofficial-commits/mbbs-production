"use strict";

const express = require("express");
const helmet = require("helmet");

const { protect } = require("./middleware/authMiddleware");
const cseFinderRoutes = require("./routes/CSE-routes/cseFinderRoutes");
const cseAdminRoutes = require("./routes/CSE-routes/cseAdminRoutes");
const chatRoutes = require("./routes/chat-routes/chatRoutes");
const chatAdminRoutes = require("./routes/chat-routes/chatAdminRoutes");
const chatbotRoutes = require("./routes/chatbot-routes/chatbotRoutes");
const knowledgeBaseRoutes = require("./routes/knowledgeBase-routes/knowledgeBaseRoutes");
const studentProfileRoutes = require("./routes/invite-routes/studentProfile.routes");
const studentInviteRoutes = require("./routes/invite-routes/studentInvite.routes");
const organizationRoutes = require("./routes/invite-routes/organization.routes");
const universityAuthRoutes = require("./routes/invite-routes/universityAuth.routes");
const universityAdminRoutes = require("./routes/invite-routes/universityAdmin.routes");
const universityRoutes = require("./routes/invite-routes/university.routes");
const isatRoutes = require("./routes/isat-routes/isat.routes");
const isatDashboardRoutes = require("./routes/isat-routes/isatDashboard.routes");
const gamsatRoutes = require("./routes/gamsat-routes/gamsat.routes");
const gamsatDashboardRoutes = require("./routes/gamsat-routes/gamsatDashboard.routes");
const mcatRoutes = require("./routes/mcat-routes/mcat.routes");
const mcatDashboardRoutes = require("./routes/mcat-routes/mcatDashboard.routes");
const metaRoutes = require("./routes/metaRoutes");
const apiMetricsController = require("./controllers/apiMetricsController");
const { cseErrorHandler } = require("./middleware/CSE-middleware/cseMiddleware");
const setupSwagger = require("./swagger");

// Import Security Middlewares matching Backend-1 Architecture
const { corsMiddleware } = require("./middleware/cors.middleware");
const { cspMiddleware } = require("./middleware/csp.middleware");
const { permissionsPolicyMiddleware } = require("./middleware/permissionsPolicy.middleware");
const {
    apiLimiter,
    mutationLimiter,
    adminLimiter,
    aiLimiter,
    loginLimiter
} = require("./middleware/rateLimit.middleware");
const { rejectUnsafeRequestKeys } = require("./middleware/security.middleware");

const app = express();

// Trust Reverse Proxy (Railway / Dokploy / Traefik / Nginx) for IP & Forwarded headers
app.set("trust proxy", 1);

// Hide server signature
app.disable("x-powered-by");

// Apply Core Security Headers & Bulletproof CORS Middleware Pipeline (At the very top)
app.use(corsMiddleware);
app.use(cspMiddleware);
app.use(permissionsPolicyMiddleware);

app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: { policy: "require-corp" }
}));

// Standard, secure body parsing with strict type check and DoS protection limits
app.use(express.json({
    limit: "10mb",
    strict: true,
    type: "application/json"
}));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// NoSQL Injection & Prototype Pollution Protection
app.use(rejectUnsafeRequestKeys);

// Setup Swagger UI Documentation at /api-docs (Protected with Basic Auth)
setupSwagger(app);

// Public Landing & Health Check Routes
app.get("/", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "MBBS Backend 2 service is running cleanly with Backend-1 Security Protections & Real-Time Socket Engine!",
        health: "/health",
        documentation: "/api-docs"
    });
});

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "MBBS Backend 2 service health check passed",
        timestamp: new Date().toISOString()
    });
});

// Dynamic Route Calculation & Ecosystem Metrics APIs
app.get("/api/routes-count", apiMetricsController.getRoutesCount);
app.get("/api/routes", apiMetricsController.getRoutesCount);
app.use("/api/v1/meta", metaRoutes);
app.use("/api/meta", metaRoutes);

// Apply Baseline Rate Limiting & Mutation Protections on /api/v1
app.use("/api/v1", apiLimiter);
app.use("/api/v1", mutationLimiter);

// Mount CSE Open University Finder, Admin & Chat Routes (Includes aliases for /api/v1 & /api)
app.use("/api/v1/cse/admin", adminLimiter, cseAdminRoutes);
app.use("/api/cse/admin", adminLimiter, cseAdminRoutes);

app.use("/api/v1/chat/admin", adminLimiter, chatAdminRoutes);
app.use("/api/chat/admin", adminLimiter, chatAdminRoutes);

app.use("/api/v1/cse", cseFinderRoutes);
app.use("/api/cse", cseFinderRoutes);

app.use("/api/v1/chat", chatRoutes);
app.use("/api/chat", chatRoutes);

// Mount AI Chatbot Routes
app.use("/api/v1/chatbot", aiLimiter, chatbotRoutes);
app.use("/api/chatbot", aiLimiter, chatbotRoutes);

// Mount Grounded KnowledgeBase AI Routes (CSE Database Grounding)
app.use("/api/v1/knowledge-base", aiLimiter, knowledgeBaseRoutes);
app.use("/api/knowledge-base", aiLimiter, knowledgeBaseRoutes);
app.use("/api/v1/knowledgebase", aiLimiter, knowledgeBaseRoutes);
app.use("/api/knowledgebase", aiLimiter, knowledgeBaseRoutes);

// Mount Student Invite Module Routes (Profile & Invites)
app.use("/api/v1/student/profile", studentProfileRoutes);
app.use("/api/student/profile", studentProfileRoutes);
app.use("/api/v1/student/invites", studentInviteRoutes);
app.use("/api/student/invites", studentInviteRoutes);

// Mount University / Organization Portal Routes
app.use("/api/v1/organization", organizationRoutes);
app.use("/api/organization", organizationRoutes);

// Mount University Authentication Routes
app.use("/api/v1/university/auth", loginLimiter, universityAuthRoutes);
app.use("/api/university/auth", loginLimiter, universityAuthRoutes);

// Mount University Admin Management Routes
app.use("/api/v1/admin/universities", adminLimiter, universityAdminRoutes);
app.use("/api/admin/universities", adminLimiter, universityAdminRoutes);

// Admin fallback handler matching Backend-1
app.use("/api/v1/admin", (req, res) => {
    return res.status(404).json({
        status: "fail",
        message: "Admin route not found. Check the API URL and HTTP method."
    });
});

// Mount University Portal Routes
app.use("/api/v1/university", universityRoutes);
app.use("/api/university", universityRoutes);

// Mount ISAT (International Student Admissions Test) Engine Routes
app.use("/api/v1/isat", isatRoutes);
app.use("/api/isat", isatRoutes);

// Mount ISAT Student Dashboard & Learning Report Routes
app.use("/api/v1/student/dashboard", isatDashboardRoutes);
app.use("/api/student/dashboard", isatDashboardRoutes);

// Mount GAMSAT (Graduate Medical School Admissions Test) Engine Routes
app.use("/api/v1/gamsat", gamsatRoutes);
app.use("/api/gamsat", gamsatRoutes);

// Mount GAMSAT Student Dashboard & Learning Report Routes
app.use("/api/v1/student/dashboard", gamsatDashboardRoutes);
app.use("/api/student/dashboard", gamsatDashboardRoutes);

// Mount MCAT (Medical College Admission Test) Engine Routes
app.use("/api/v1/mcat", mcatRoutes);
app.use("/api/mcat", mcatRoutes);

// Mount MCAT Student Dashboard & Learning Report Routes
app.use("/api/v1/student/dashboard", mcatDashboardRoutes);
app.use("/api/student/dashboard", mcatDashboardRoutes);

// Example Protected Route requiring Backend 1 Access Token
app.get("/api/v1/protected-example", protect, (req, res) => {
    res.status(200).json({
        status: "success",
        message: "Access granted! Authenticated via Backend 1 access token.",
        user: req.user
    });
});

// Global Error Handler for CSE Module & Malformed JSON Protection
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    const malformedJson = err.type === "entity.parse.failed";
    if (malformedJson) {
        return res.status(400).json({
            status: "fail",
            message: "Request body contains invalid JSON."
        });
    }

    return cseErrorHandler(err, req, res, next);
});

// 404 Catch-All Handler
app.use((req, res) => {
    res.status(404).json({
        status: "fail",
        message: `Can't find ${req.originalUrl} on this server!`
    });
});

module.exports = app;
