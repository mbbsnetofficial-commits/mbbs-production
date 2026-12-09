# MBBS Backend Architecture Analysis Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Target:** System Architecture, Security Pipeline, Database Pooling & Auth Mechanisms  
**Date:** November 2026  
**Status:** Complete  

---

## 1. Architectural Overview

MBBS.net operates a scalable, high-concurrency microservice backend architecture split into two operational services backed by MongoDB Atlas clusters:

```mermaid
graph TD
    Client["Client Layer (Angular Frontend & Mobile Apps)"]
    Proxy["Reverse Proxy / TLS Terminator (Railway, Cloudflare)"]
    
    subgraph "Backend Tier"
        B1["MBBS Backend 1 (Core Engine)<br/>Port: 3000<br/>api.mbbs.net"]
        B2["MBBS Backend 2 (CSE & Partner Engine)<br/>Port: 3000 / 3001<br/>api2.mbbs.net"]
    end
    
    subgraph "MongoDB Cluster Tier"
        DB_NEET[("mbbs-neet<br/>Auth & NEET Prep")]
        DB_CSE[("CSE<br/>Universities, Courses, Recommendations")]
        DB_INV[("Invites<br/>Student Profiles, Offers, Partner Portal")]
        DB_BLOG[("blog<br/>CMS & Media")]
        DB_UCAT[("mbbs-UCAT<br/>Exam Simulations")]
        DB_CHAT[("chat<br/>Community & Sockets")]
    end

    Client -->|HTTPS / WSS| Proxy
    Proxy -->|Load Balancer| B1
    Proxy -->|Load Balancer| B2
    
    B1 --> DB_NEET
    B1 --> DB_BLOG
    B1 --> DB_UCAT
    
    B2 --> DB_CSE
    B2 --> DB_INV
    B2 --> DB_NEET
    B2 --> DB_CHAT
```

---

## 2. Multi-Database Connection Architecture

Both services avoid single-database bottlenecks by employing Mongoose multi-database connection pooling (`mongoose.createConnection()` and `mongoose.connect()`).

### High-Concurrency Connection Pooling Options
Defined consistently across both backends to support 25,000+ simultaneous concurrent requests:

```javascript
const HIGH_CONCURRENCY_POOL_OPTIONS = {
    maxPoolSize: 100,         // High ceiling for parallel database operations
    minPoolSize: 10,          // Warm persistent socket pool
    maxIdleTimeMS: 30000,     // Reclaims stale sockets
    socketTimeoutMS: 45000,   // Prevents hanging long queries
    serverSelectionTimeoutMS: 10000,
    heartbeatFrequencyMS: 10000,
    autoIndex: false,         // Disabled in production & development to protect dropped collections
    autoCreate: false         // Strict explicit collection lifecycle
};
```

### Database Responsibility Matrix

| Database Name | Managed By | Purpose / Domain | Collections |
|---|---|---|---|
| **`CSE`** | Backend 2 (`cseConnection`) | ApplyBoard-style university discovery, countries, courses, requirements, recommendation sessions, expert leads | `countries`, `universities`, `courses`, `course-requirement`, `country-questions`, `sources`, `recommendation_sessions`, `expert_leads`, `cse_saved_universities`, `cse_items` |
| **`Invites`** | Backend 2 (`inviteConnection`) | University partner credentials, access requests, student profiles, admission invites, templates | `studentprofiles`, `invites`, `invitehistories`, `invitetemplates`, `universitycredentials`, `universityaccessrequests`, `organizationprofiles` |
| **`mbbs-neet`** | Backend 1 & 2 (`mongoose.connection`) | Student authentication, user credentials, sessions | `neet-auth`, `auth-sessions`, `devicetokens`, `questions`, `platform-tests` |
| **`blog`** | Backend 1 (`blogConnection`) | SEO marketing blogs, categories, tags, media metadata | `blogs`, `categories`, `tags`, `aurthors`, `media`, `templates` |
| **`mbbs-UCAT`** | Backend 1 & 2 (`ucatConnection`) | International medical exam simulations (UCAT, GAMSAT, ISAT, MCAT) | `gamsat_questions`, `isat_questions`, `mcat-questions`, `ucat-tests` |
| **`chat`** | Backend 2 (`chatConnection`) | Real-time student messaging, community channels, socket records | `messages`, `channels`, `conversations`, `bans` |

---

## 3. Request Lifecycle & Middleware Pipeline

Every HTTP request entering the backend passes through a rigorous security and performance pipeline:

1. **Reverse Proxy Trust**: `app.set("trust proxy", 1)` accurately resolves client IPs behind Railway and Cloudflare edge proxies.
2. **Server Identity Obfuscation**: `app.disable("x-powered-by")` suppresses Express fingerprinting.
3. **CORS Pipeline (`cors.middleware.js`)**:
   - Strict origin whitelist: `https://mbbs.net`, `https://www.mbbs.net`, `https://admin.mbbs.net`, `http://localhost:4200`.
   - Dynamic regex validation for development and staging previews.
   - Refuses arbitrary origin reflection.
   - Pre-flight handling (`OPTIONS`) with `maxAge: 86400` caching.
4. **Security Headers (`helmet`, `csp.middleware.js`, `permissionsPolicy.middleware.js`)**:
   - Strict Content Security Policy (CSP).
   - Cross-Origin Embedder Policy (`require-corp`).
   - Permissions Policy restricting camera, microphone, and geolocation.
5. **Sanitization & DoS Defense (`security.middleware.js`)**:
   - `rejectUnsafeRequestKeys`: Recursively inspects `req.body`, `req.query`, and `req.params`.
   - Outlaws MongoDB operator injection (`$where`, `$gt`, `$ne`, etc.) in unescaped keys.
   - Rejects prototype pollution payloads (`__proto__`, `constructor.prototype`).
6. **Tiered Rate Limiting (`rateLimit.middleware.js`)**:
   - `apiLimiter`: 300 requests per 15 minutes for standard read endpoints.
   - `mutationLimiter`: 100 write/update operations per 15 minutes.
   - `adminLimiter`: Protected administrative operations.
   - `aiLimiter`: 15 queries per minute for Gemini AI endpoints.
   - `loginLimiter`: 5 attempts per 15 minutes to defeat brute-force credential stuffing.
7. **Body Parsing**:
   - `express.json({ limit: "1mb", strict: true })`: Validates JSON structure; rejects non-JSON payloads.
   - Malformed JSON error interceptor returns formatted `400 Bad Request` instead of crashing.

---

## 4. Authentication, Roles & Session Management

MBBS.net utilizes a shared cryptographically signed token model:

### 1. Student Authentication (NEET & Study Abroad)
- **Primary Collection**: `mbbs-neet.neet-auth`.
- **JWT Access Token**: Signed with `SECRET_KEY`, 1-hour expiration (`LOGIN_EXPIRES`).
- **JWT Refresh Token**: Signed with `REFRESH_SECRET_KEY`, 30-day expiration (`REFRESH_TOKEN_EXPIRES`).
- **Payload Claims**:
  ```json
  {
    "id": "64f1a2...",
    "student_id": "STU17862900",
    "role": "student",
    "iat": 1786280000,
    "exp": 1786283600
  }
  ```
- **Verification Middleware**: `protect` middleware in Backend 1 and Backend 2 verifies the same `SECRET_KEY`.

### 2. University Partner Authentication
- **Primary Collection**: `Invites.universitycredentials`.
- **Password Security**: Strong password hashing using Node.js native `crypto.scrypt` with cryptographic salts.
- **Session Tokens**: Organization-specific JWT with claim `role: "UNIVERSITY"` and `organizationId`.
- **Protection Guard**: `authenticateUniversity` middleware enforces partner isolation so universities can only access candidate students and admission records linked to their specific organization.

### 3. Platform Administration
- **Authorization Header**: Evaluates `adminAuth` secret key and admin JWT bearer tokens.
- **Permission Guard**: `requireAdminAuth` enforces superadmin rights for country/university creation, university provisioning, and bulk imports.

---

## 5. File Storage & Document Upload Infrastructure

- **Multer Middleware (`multer.config.js`)**:
  - Memory storage buffer (`multer.memoryStorage()`).
  - Size limitation: 10MB maximum for student academic records, transcripts, passports.
  - MIME-type enforcement: `application/pdf`, `image/png`, `image/jpeg`, `image/webp`.
- **Storage Provider**: Cloudinary (`utilities/cloudinary.js`) integration with automatic folder namespacing (`/student_documents/`, `/university_logos/`, `/blog_media/`) and secure HTTPS CDN delivery.

---

## 6. Error Handling Strategy & Standardized Response Contracts

Both backends utilize a unified JSON response envelope pattern:

### Successful Responses
```json
{
  "status": "success",
  "message": "Operation completed successfully",
  "data": {},
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 363,
    "totalPages": 19
  }
}
```

### Client Error Responses (`4xx`)
```json
{
  "status": "fail",
  "message": "Specific actionable validation error description",
  "errors": []
}
```

### Server Error Responses (`5xx`)
```json
{
  "status": "error",
  "message": "An internal server error occurred."
}
```

---

## 7. Swagger / OpenAPI Documentation Strategy

- **Specification**: OpenAPI 3.0.3 using `swagger-jsdoc`.
- **Endpoint**: Accessible at `/api-docs` on both `https://api.mbbs.net/api-docs` and `https://api2.mbbs.net/api-docs`.
- **Access Control**: Protected by HTTP Basic Authentication via `swaggerAuth.middleware.js`.
- **Specification Downloads**: Raw JSON specs served at `/api-docs.json`, `/openapi.json`, and `/swagger.json`.

