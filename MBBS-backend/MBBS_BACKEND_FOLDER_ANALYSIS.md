# MBBS Backend Folder Analysis Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Analysis Target:** Backend Architecture & Directory Trees  
**Date:** November 2026  
**Status:** Comprehensive Analysis Complete  

---

## 1. Executive Summary

The MBBS.net backend ecosystem currently comprises two complementary Node.js/Express service repositories operating under a microservice/modular architecture:

1. **MBBS Backend 1 (Core Engine — `/Users/ajaysuresh/Documents/MBBS-backend`)**:
   - Primary domain: Student Authentication, Platform Administration, NEET UG Prep Engine, Blog CMS, and UCAT Modules.
   - Core databases connected: `mbbs-neet`, `blog`, `mbbs-UCAT`.
   - Security infrastructure: Helmet, bulletproof CORS, CSP, Permissions Policy, multi-tier rate limiters, Basic-Auth Swagger UI.
   - Production scaling: PM2 cluster mode configuration (`ecosystem.config.js`), connection pooling, Dockerfile.

2. **MBBS Backend 2 (CSE Finder & University Portal Engine — `/Users/ajaysuresh/Documents/Mbbs-backend-2`)**:
   - Primary domain: CSE Open University Finder, University Partner Portal, Student Admissions/Invites, Community Real-time Chat (Socket.io), GAMSAT, ISAT, MCAT.
   - Core databases connected: `CSE`, `Invites`, `chat`, `blog`, `mbbs-UCAT`, `mbbs-neet`.
   - Models & Controllers: Dedicated `CSE-models`, `CSE-controllers`, `CSE-services`, `CSE-repositories`, `invite-models`, `invite-controllers`.

---

## 2. MBBS Backend 1 (`MBBS-backend`) Directory Tree & Analysis

```text
MBBS-backend/
├── config/
│   ├── adminAuth.js                    # Admin auth config & secret validation
│   ├── config.env                      # Active runtime environment configuration
│   ├── config.env.example              # Environment template
│   ├── database.js                     # Multi-connection Mongoose manager (mbbs-neet, blog, mbbs-UCAT)
│   ├── firebaseAdmin.js                # Firebase Admin SDK initialization (push notifications)
│   ├── multer.config.js                # Multer upload configuration (memoryStorage & file filters)
│   └── redis.js                        # Redis client initialization & fallback caching
├── constants/
│   ├── blog-constants/                 # Blog tags, categories, template enums
│   └── enum.js                         # Centralized system enums (roles, review statuses, test types)
├── controllers/
│   ├── blog-controllers/              # Blog CMS controllers (categories, tags, media, articles, SEO)
│   ├── neet-controller/                # NEET prep controllers (auth, questions, tests, chatbot, profile)
│   └── ucat-controller/                # UCAT examination & admin controllers
├── data/                               # Static test seed data (GAMSAT, MCAT)
├── middleware/
│   ├── blog-middleware/               # Blog permission & authorization middleware
│   ├── cache.middleware.js             # HTTP cache-control & Redis response caching
│   ├── coep.middleware.js              # Cross-Origin-Embedder-Policy middleware
│   ├── cors.middleware.js              # Strict multi-origin CORS validation with regex reflection guard
│   ├── csp.middleware.js               # Strict Content-Security-Policy headers
│   ├── permissionsPolicy.middleware.js # Browser feature permissions policy
│   ├── rateLimit.middleware.js         # Tiered rate limiting (api, mutation, admin, ai, auth)
│   ├── security.middleware.js          # NoSQL injection ($/.) key sanitization & prototype defense
│   └── swaggerAuth.middleware.js       # HTTP Basic Authentication for /api-docs
├── model/
│   ├── blog-model/                     # Mongoose schemas for blog database
│   ├── neet-models/                    # Mongoose schemas for mbbs-neet database
│   └── ucat-model/                     # Mongoose schemas for mbbs-UCAT database
├── repositories/
│   ├── blog-repositories/             # Repository pattern data access for blogs
│   ├── ucat-repositories/             # Repository pattern data access for UCAT tests
│   ├── authorFollow.repository.js      # Author following queries
│   └── blogEngagement.repository.js    # Blog likes & saves queries
├── routes/
│   ├── blog-routes/                   # Express routes for blog public & admin CMS
│   ├── neet-routes/                    # Express routes for NEET & student authentication
│   └── ucat-routes/                    # Express routes for UCAT testing engine
├── scripts/                            # Operational repair scripts (indexes, DNSSEC, load testing)
├── services/
│   ├── blog-services/                 # Business logic for CMS, templates, SEO, analytics
│   ├── ucat-services/                 # Business logic for UCAT examination runtime
│   ├── accountDeletion.service.js      # GDPR/Play Store cascade account deletion
│   ├── authToken.service.js            # JWT token signing, verification & cookie management
│   ├── chat.service.js                 # Gemini AI tutoring chat service
│   ├── notification.service.js         # Automated notifications & FCM push delivery
│   ├── passwordSetup.service.js        # First-time password setup tokens
│   ├── testLeaderboard.service.js      # Student rank aggregation
│   └── twilioWhatsapp.service.js       # OTP delivery via WhatsApp/SMS
├── src/
│   └── modules/ai/                     # Gemini AI SEO & editorial assistants
├── test/                               # Comprehensive unit & integration test suites
├── utilities/                          # Formatting, Cloudinary, SEO, schema helpers
├── validation/                         # Joi/custom request body schemas
├── app.js                              # Main Express application assembly & route mounting
├── Dockerfile                          # Production container specification
├── ecosystem.config.js                 # PM2 production multi-core cluster configuration
├── package.json                        # Node dependencies & npm scripts
├── server.js                           # Server entrypoint with database bootstrap & graceful shutdown
└── swagger.js                          # Swagger-JSDoc OpenAPI 3.0.3 specification
```

### Folder Breakdown & Responsibilities
- **`config/database.js`**: Instantiates separate Mongoose connections. Currently manages `mongoose.connection` (for `mbbs-neet`), `blogConnection` (for `blog`), and `ucatConnection` (for `mbbs-UCAT`).
- **`middleware/`**: Implements industry-standard API security headers and sanitation (`rejectUnsafeRequestKeys`, `corsMiddleware`, `rateLimit`).
- **`routes/` & `controllers/`**: Separation of HTTP route definitions from request handling logic.
- **`services/` & `repositories/`**: Clean separation of business logic and domain rules from direct database queries.

---

## 3. MBBS Backend 2 (`Mbbs-backend-2`) Directory Tree & Analysis

```text
Mbbs-backend-2/
├── config/
│   ├── adminAuth.js                    # Admin auth config & secret validation
│   ├── config.env                      # Runtime configuration
│   ├── database.js                     # 6-Database registry (mbbs-neet, CSE, blog, mbbs-UCAT, chat, Invites)
│   ├── gemini.js                       # Google Gemini API client
│   ├── knowledgeBase.js                # Grounded knowledge base configuration
│   └── redis.js                        # Redis caching
├── constants/
│   ├── CSE-constants/                  # CSE scoring weights, defaults & status enums
│   └── enum.js                         # Shared enums
├── controllers/
│   ├── CSE-controllers/
│   │   ├── cseAdminController.js       # Admin CRUD & bulk import for Countries, Universities, Courses
│   │   └── cseFinderController.js      # Public country questions, recommendation scoring, saving
│   ├── chatbot-controllers/            # Grounded AI consultation chatbot
│   ├── chat-controllers/               # Community real-time chat & socket rooms
│   ├── gamsat-controllers/             # GAMSAT exam simulation controllers
│   ├── invite-controllers/
│   │   ├── organizationDashboard.controller.js # University Partner KPI metrics
│   │   ├── organizationInvite.controller.js    # Issue/manage student invites & offers
│   │   ├── organizationNotification.controller.js # Partner notifications
│   │   ├── organizationProfile.controller.js  # University profile & public page editor
│   │   ├── organizationStudent.controller.js  # Browse discoverable students
│   │   ├── organizationTemplate.controller.js # Reusable admission offer templates
│   │   ├── studentInvite.controller.js        # Student invite response actions (accept/decline)
│   │   ├── studentProfile.controller.js       # Student admissions profile & documents
│   │   └── universityAuth.controller.js       # University portal scrypt auth & provisioning
│   ├── isat-controllers/               # ISAT exam simulation controllers
│   ├── knowledgeBase-controllers/      # Grounded vector search & RAG
│   └── mcat-controllers/               # MCAT exam simulation controllers
├── middleware/
│   ├── CSE-middleware/                 # CSE custom error handling & optional auth
│   ├── invite-middleware/              # University authentication & permission guards
│   ├── authMiddleware.js               # Shared JWT protection (Backend-1 compatible)
│   ├── cache.middleware.js             # Route response caching
│   ├── cors.middleware.js              # Strict CORS protection
│   ├── rateLimit.middleware.js         # Rate limiting
│   └── security.middleware.js          # NoSQL injection protection
├── models/
│   ├── CSE-models/
│   │   ├── cseCountry.js               # Bound to CSE.countries
│   │   ├── cseCourse.js                # Bound to CSE.courses
│   │   ├── cseItem.js                  # Bound to CSE.cse_items
│   │   ├── cseQuestion.js              # Bound to CSE.country-questions
│   │   ├── cseRecommendationSession.js # Bound to CSE.recommendation_sessions
│   │   ├── CseSavedUniversity.js       # Bound to CSE.cse_saved_universities
│   │   ├── cseUniversity.js            # Bound to CSE.universities
│   │   └── expertLead.js               # Bound to CSE.expert_leads
│   ├── invite-models/                  # Bound to Invites database (Invite, StudentProfile, etc.)
│   ├── chat-models/                    # Bound to chat database
│   ├── gamsat-models/                  # Bound to mbbs-UCAT database
│   ├── isat-models/                    # Bound to mbbs-UCAT database
│   └── mcat-models/                    # Bound to mbbs-UCAT database
├── repositories/
│   └── CSE-repositories/              # Direct Mongoose repository access for CSE collections
├── routes/
│   ├── CSE-routes/
│   │   ├── cseAdminRoutes.js           # Mounted at /api/v1/cse/admin (Needs clean alias /api/v1/admin)
│   │   └── cseFinderRoutes.js          # Mounted at /api/v1/cse (Needs clean alias /api/v1)
│   ├── invite-routes/                  # University auth, organization, student invites
│   ├── chat-routes/                    # Chat & community
│   ├── chatbot-routes/                 # AI consultation chatbot
│   └── knowledgeBase-routes/           # Grounded RAG
├── services/
│   ├── CSE-services/
│   │   ├── cseAdminService.js          # CRUD, CSV parser, bulk operations
│   │   ├── cseFinderService.js         # Country questions, recommendation scoring
│   │   └── expertLeadService.js        # Lead callback capture & admin status tracking
│   └── invite-services/                # Partner portal & student admissions logic
├── utilities/
│   └── CSE-utilities/
│       ├── cseCsvParser.js             # High-performance streaming CSV parser
│       └── cseScoringEngine.js         # Multi-parameter eligibility & matching algorithm
├── app.js                              # Express app assembly
├── server.js                           # HTTP & Socket.io server bootstrap
└── swagger.js                          # Backend-2 Swagger OpenAPI documentation
```

---

## 4. Architectural Relationship Between Backend 1 and Backend 2

| Feature Area | Backend 1 (`MBBS-backend`) | Backend 2 (`Mbbs-backend-2`) | Target Unified Pattern |
|---|---|---|---|
| **Student Auth** | Issues JWT Access & Refresh Tokens (`neet-auth`) | Validates JWT using shared `SECRET_KEY` | Shared auth verification verified |
| **Database Connections** | `mbbs-neet`, `blog`, `mbbs-UCAT` | `CSE`, `Invites`, `chat`, `blog`, `mbbs-UCAT` | `CSE` database is active in Backend 2 |
| **ApplyBoard Discovery** | Not present | Implemented under `/api/v1/cse/*` | Must eliminate `/cse` URL prefix |
| **University Partner Portal** | Not present | Implemented under `/api/v1/university/*` | Active & ready for UI wiring |
| **Admissions & Invites** | Not present | Implemented under `/api/v1/student/*` | Active & ready for UI wiring |
| **Swagger UI** | `/api-docs` on `https://api.mbbs.net` | `/api-docs` on `https://api2.mbbs.net` | Complete Swagger documentation |

---

## 5. Key Findings & Recommendations

1. **Do Not Duplicate Folder Structures**: Both backends follow standard Express MVC-R (Model-View-Controller-Repository-Service) layered patterns with strict separation of concerns.
2. **Elimination of `/cse` from URL Paths**: In `Mbbs-backend-2`, the routes in `cseFinderRoutes.js` and `cseAdminRoutes.js` are currently mounted at `/api/v1/cse` and `/api/v1/cse/admin`. According to the strict project rule (*"Never include CSE in API endpoint paths, route names or URL prefixes"*), clean routes (`/api/v1/countries`, `/api/v1/universities`, `/api/v1/courses`, `/api/v1/recommendations`, `/api/v1/admin/universities`) must be provided as primary first-class endpoints, while retaining legacy aliases for backward compatibility with old client builds.
3. **Database Consistency**: All country, university, course, requirements, questions, sources, recommendations, and shortlists must strictly target the Mongoose connection bound to database `CSE`.

