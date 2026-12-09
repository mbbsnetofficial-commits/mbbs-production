"use strict";

const path = require("path");
const swaggerJsDoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");
const swaggerAuthMiddleware = require("./middleware/swaggerAuthMiddleware");
const applyboardSwagger = require("./swagger.applyboard");
const b2bSwagger = require("./swagger.b2b");

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "MBBS Backend 2 - Complete Interactive API Documentation",
            version: "1.0.0",
            description: "Official interactive Swagger UI API documentation covering CSE Open University Finder, CSE Admin Portal Management, Real-Time Student Chat & Community, and Chat Admin Control Suite.",
            contact: {
                name: "MBBS Net Official Team",
                email: "mbbs.net.official@gmail.com"
            }
        },
        servers: [
            {
                url: process.env.PUBLIC_API_URL || "https://mbbs-backend-2-production.up.railway.app",
                description: "Production Server"
            },
            {
                url: "http://localhost:3000",
                description: "Local Development Server"
            },
            {
                url: "/",
                description: "Relative Current Server URL"
            },
            {
                url: "https://api2.mbbs.net",
                description: "Production API Server (Backend 2)"
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Enter Student JWT Access Token"
                },
                basicAuth: {
                    type: "http",
                    scheme: "basic",
                    description: "Swagger Basic Auth Credentials"
                }
            }
        },
        tags: [
            {
                name: "CSE Open University Finder",
                description: "Public Endpoints for Open University Finder workflow, eligibility scoring engine & recommendations"
            },
            {
                name: "CSE Admin Portal Management",
                description: "Administrative CRUD & Bulk Import (JSON/CSV) APIs for Countries, Universities, Courses & Questions"
            },
            {
                name: "Real-Time Student Chat & Community",
                description: "Endpoints for Community Group Messaging, Student User Search, Emojis, Replies, Presence, Block & Abuse Reporting"
            },
            {
                name: "Chat Admin Control & Moderation",
                description: "Administrative Control APIs for Group Communities, System Toggles, Message Purging, Abuse Reports & User Bans"
            },
            {
                name: "MedGuide AI Chatbot",
                description: "AI-Powered Assistant for MBBS Abroad, Foreign Universities, Eligibility, Fees & Licensing Inquiries"
            },
            {
                name: "University / Organization Invite Portal",
                description: "Official Endpoints for University / Organization Discovery, Invites, Templates, Notifications & Profile"
            },
            {
                name: "University Authentication & Access",
                description: "Authentication, Login, and Password Recovery Endpoints for University Organizations"
            },
            {
                name: "University Admin Management",
                description: "MBBS.net Administrative APIs for University Onboarding, Password Resets & Access Control"
            },
            {
                name: "ISAT Test Engine & Practice",
                description: "International Student Admissions Test (ISAT) practice tests, dynamic sections, topics, autosave & raw scoring"
            },
            {
                name: "ISAT Previous Year Papers",
                description: "Full-length past year ISAT papers with 100-question timed practice sessions"
            },
            {
                name: "ISAT Streaks",
                description: "Daily test practice streaks and student activity tracking"
            },
            {
                name: "ISAT Learning Report & Dashboard",
                description: "Dynamic KPI metrics, practice test summary, and detailed student learning reports"
            },
            {
                name: "GAMSAT Test Engine & Practice",
                description: "Graduate Medical School Admissions Test (GAMSAT) practice tests, Section I/II/III breakdowns, topics, autosave & raw scoring"
            },
            {
                name: "GAMSAT Previous Year Papers",
                description: "Full-length past year GAMSAT style papers with 137-question timed practice sessions"
            },
            {
                name: "GAMSAT Streaks",
                description: "Daily test practice streaks and student activity tracking"
            },
            {
                name: "GAMSAT Learning Report & Dashboard",
                description: "Dynamic KPI metrics, practice test summary, and detailed student learning reports for GAMSAT"
            },
            {
                name: "MCAT Test Engine & Practice",
                description: "Medical College Admission Test (MCAT) practice tests, 4 Section breakdowns, 231 topics, autosave & raw scoring"
            },
            {
                name: "MCAT Practice Papers",
                description: "Full-length MCAT style practice papers with 233-question timed exam sessions"
            },
            {
                name: "MCAT Streaks",
                description: "Daily test practice streaks and student activity tracking for MCAT"
            },
            {
                name: "MCAT Learning Report & Dashboard",
                description: "Dynamic KPI metrics, practice test summary, and detailed student learning reports for MCAT"
            }
        ]
    },
    apis: [
        path.join(__dirname, "routes", "CSE-routes", "*.js"),
        path.join(__dirname, "routes", "chat-routes", "*.js"),
        path.join(__dirname, "routes", "chatbot-routes", "*.js"),
        path.join(__dirname, "routes", "**", "*.js"),
        "./routes/CSE-routes/*.js",
        "./routes/chat-routes/*.js",
        "./routes/chatbot-routes/*.js",
        "./routes/**/*.js",
        "./app.js"
    ]
};


const swaggerSpec = swaggerJsDoc(options);

if (swaggerSpec) {
    swaggerSpec.tags = [...(swaggerSpec.tags || []), ...(applyboardSwagger.tags || []), ...(b2bSwagger.tags || [])];
    swaggerSpec.components = swaggerSpec.components || {};
    swaggerSpec.components.schemas = {
        ...(swaggerSpec.components.schemas || {}),
        ...(applyboardSwagger.schemas || {}),
        ...(b2bSwagger.schemas || {})
    };
    swaggerSpec.paths = {
        ...(swaggerSpec.paths || {}),
        ...(applyboardSwagger.paths || {}),
        ...(b2bSwagger.paths || {})
    };
}

const uiOptions = {
    customSiteTitle: "MBBS Backend 2 - Complete API Documentation",
    swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        docExpansion: "list",
        defaultModelsExpandDepth: 2,
        showExtensions: true,
        showCommonExtensions: true
    }
};

const setupSwagger = (app) => {
    // Protect Swagger UI at /api-docs and raw OpenAPI spec at /api-docs.json, /openapi.json, /swagger.json with HTTP Basic Auth (password: sas1627)
    app.get(["/api-docs.json", "/openapi.json", "/swagger.json"], swaggerAuthMiddleware, (req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.send(swaggerSpec);
    });

    app.use("/api-docs", swaggerAuthMiddleware, swaggerUi.serve, swaggerUi.setup(swaggerSpec, uiOptions));

    console.log("📄 Interactive Swagger UI documentation mounted cleanly at /api-docs (Protected with Basic Auth)");
};

module.exports = setupSwagger;
