# MBBS Existing API Analysis Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Target:** Complete Backend Endpoint Audit & Route Prefix Remediation  
**Date:** November 2026  
**Status:** Complete  

---

## 1. Executive Summary

This report catalogues all active and available API endpoints across **MBBS Backend 1** and **MBBS Backend 2**, evaluates their alignment with the Angular frontend interfaces, and details the necessary route remediation to comply with the project requirement:

> **STRICT REQUIREMENT:** *Never include `CSE` in API endpoint paths, route names or URL prefixes. All ApplyBoard-inspired MBBS backend data operations must use the existing MongoDB database named `CSE`.*

---

## 2. MBBS Backend 1 Existing Endpoints (`https://api.mbbs.net`)

| HTTP Method | Existing Endpoint Path | Controller / Service | Primary Database | Status |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/signup` | `auth.controller.js` | `mbbs-neet` | Active (Student signup & OTP dispatch) |
| `POST` | `/api/v1/auth/verify-signup-otp` | `auth.controller.js` | `mbbs-neet` | Active (Account activation & JWT issuance) |
| `POST` | `/api/v1/auth/login` | `auth.controller.js` | `mbbs-neet` | Active (Student password/OTP login) |
| `POST` | `/api/v1/auth/refresh-token` | `auth.controller.js` | `mbbs-neet` | Active (Silent JWT token rotation) |
| `POST` | `/api/v1/auth/logout` | `auth.controller.js` | `mbbs-neet` | Active (Revokes session) |
| `DELETE` | `/api/v1/auth/delete-account` | `accountDeletion.service.js` | `mbbs-neet` | Active (GDPR/Play Store cascade purge) |
| `GET` | `/api/v1/test-questions` | `testQuestion.controller.js` | `mbbs-neet` | Active (NEET UG chapter practice questions) |
| `POST` | `/api/v1/test-questions/submit` | `testQuestion.controller.js` | `mbbs-neet` | Active (Test session evaluation & score) |
| `GET` | `/api/v1/leaderboard` | `testLeaderboard.service.js` | `mbbs-neet` | Active (NEET student rankings) |
| `GET` | `/api/v1/pages/:slug` | `page.controller.js` | `blog` | Active (CMS landing content) |
| `GET` | `/api/v1/blog-search` | `blog.controller.js` | `blog` | Active (Public medical blog search) |
| `GET` | `/api/v1/admin/blogs` | `blog.controller.js` | `blog` | Active (Admin blog management) |
| `GET` | `/api/v1/ucat/test/*` | `ucatTestSession.controller.js`| `mbbs-UCAT` | Active (UCAT exam simulation) |
| `GET` | `/api-docs` | `swaggerUi.serve` | N/A | Active (Basic-Auth Swagger UI) |

---

## 3. MBBS Backend 2 Existing Endpoints (`https://api2.mbbs.net`)

### 3.1 Existing CSE Discovery & Admin Endpoints (Requiring Prefix Remediation)

The endpoints below currently contain `/cse` in their path. They must be re-routed to clean paths while keeping aliases for backwards compatibility:

| Current Method & Endpoint (Problematic) | Target Clean Endpoint (Requirement) | Controller / Service | Primary DB | Notes |
|---|---|---|---|---|
| `GET /api/v1/cse/countries` | **`GET /api/v1/countries`** | `cseFinderController.getCountries` | `CSE` | Step 1: Destination country listing |
| `GET /api/v1/cse/questions` | **`GET /api/v1/eligibility/questions`** | `cseFinderController.getCountryQuestions` | `CSE` | Step 2: Global eligibility questionnaire |
| `GET /api/v1/cse/countries/:id/questions`| **`GET /api/v1/countries/:id/questions`** | `cseFinderController.getCountryQuestions` | `CSE` | Step 2B: Country-specific questions |
| `POST /api/v1/cse/recommendations` | **`POST /api/v1/recommendations/generate`** | `cseFinderController.submitAnswersAndRecommend` | `CSE` | Step 3: Compute recommendations |
| `GET /api/v1/cse/recommendations/:sessionId` | **`GET /api/v1/recommendations/:sessionId`** | `cseFinderController.getRecommendationSession` | `CSE` | Step 3B: Retrieve saved session |
| `GET /api/v1/cse/universities/:identifier` | **`GET /api/v1/universities/:universityId`** | `cseFinderController.getUniversityDetails` | `CSE` | Step 4: University detail by ID or Slug |
| `POST /api/v1/cse/saved-universities` | **`POST /api/v1/shortlists`** | `cseFinderController.saveUniversity` | `CSE` | Step 4A: Save university to shortlist |
| `GET /api/v1/cse/saved-universities` | **`GET /api/v1/shortlists`** | `cseFinderController.getSavedUniversities` | `CSE` | Step 4B: Get student shortlisted universities |
| `POST /api/v1/cse/expert-leads` | **`POST /api/v1/expert-leads`** | `expertLeadService.createLead` | `CSE` | Public expert callback lead capture |
| `GET /api/v1/cse/admin/expert-leads` | **`GET /api/v1/admin/expert-leads`** | `expertLeadService.getLeads` | `CSE` | Admin: Paginated lead review |
| `PATCH /api/v1/cse/admin/expert-leads/:id`| **`PATCH /api/v1/admin/expert-leads/:id`** | `expertLeadService.updateLead` | `CSE` | Admin: Update lead status & notes |
| `GET /api/v1/cse/admin/countries` | **`GET /api/v1/admin/countries`** | `cseAdminController.getCountries` | `CSE` | Admin: Country management |
| `POST /api/v1/cse/admin/countries` | **`POST /api/v1/admin/countries`** | `cseAdminController.createCountry` | `CSE` | Admin: Create country |
| `POST /api/v1/cse/admin/countries/bulk` | **`POST /api/v1/admin/countries/bulk`** | `cseAdminController.bulkImportCountries` | `CSE` | Admin: Bulk CSV country import |
| `GET /api/v1/cse/admin/universities` | **`GET /api/v1/admin/universities`** | `cseAdminController.getUniversities` | `CSE` | Admin: University management |
| `POST /api/v1/cse/admin/universities` | **`POST /api/v1/admin/universities`** | `cseAdminController.createUniversity` | `CSE` | Admin: Create university |
| `POST /api/v1/cse/admin/universities/bulk`| **`POST /api/v1/admin/universities/bulk`**| `cseAdminController.bulkImportUniversities`| `CSE` | Admin: Bulk CSV university import |
| `GET /api/v1/cse/admin/courses` | **`GET /api/v1/admin/courses`** | `cseAdminController.getCourses` | `CSE` | Admin: Course management |
| `POST /api/v1/cse/admin/courses` | **`POST /api/v1/admin/courses`** | `cseAdminController.createCourse` | `CSE` | Admin: Create course |
| `POST /api/v1/cse/admin/courses/bulk` | **`POST /api/v1/admin/courses/bulk`** | `cseAdminController.bulkImportCourses` | `CSE` | Admin: Bulk CSV course import |
| `GET /api/v1/cse/admin/questions` | **`GET /api/v1/admin/questions`** | `cseAdminController.getQuestions` | `CSE` | Admin: Eligibility questions |
| `POST /api/v1/cse/admin/questions` | **`POST /api/v1/admin/questions`** | `cseAdminController.createQuestion` | `CSE` | Admin: Create question |
| `POST /api/v1/cse/admin/questions/bulk` | **`POST /api/v1/admin/questions/bulk`** | `cseAdminController.bulkImportQuestions` | `CSE` | Admin: Bulk CSV question import |

### 3.2 Existing University Partner Portal & Admissions Endpoints (Already Clean)

| Method | Endpoint Path | Controller / Service | Primary DB | Notes |
|---|---|---|---|---|
| `POST` | `/api/v1/university/auth/login` | `universityAuth.controller.js` | `Invites` | University scrypt login |
| `POST` | `/api/v1/university/auth/reset-password` | `universityAuth.controller.js` | `Invites` | University password reset |
| `GET` | `/api/v1/university/dashboard/summary` | `organizationDashboard.controller.js` | `Invites` | Partner KPI metrics |
| `GET` | `/api/v1/university/students` | `organizationStudent.controller.js` | `Invites` | Browse candidate students |
| `GET` | `/api/v1/university/students/:studentId` | `organizationStudent.controller.js` | `Invites` | Inspect candidate profile |
| `GET` | `/api/v1/university/invites` | `organizationInvite.controller.js` | `Invites` | Sent offers list |
| `POST` | `/api/v1/university/invites` | `organizationInvite.controller.js` | `Invites` | Issue student admission offer |
| `GET` | `/api/v1/university/templates` | `organizationTemplate.controller.js` | `Invites` | Reusable offer templates |
| `POST` | `/api/v1/university/templates` | `organizationTemplate.controller.js` | `Invites` | Create offer template |
| `GET` | `/api/v1/university/notifications` | `organizationNotification.controller.js`| `Invites` | Partner notifications |
| `GET` | `/api/v1/university/profile` | `organizationProfile.controller.js` | `Invites` | Partner institutional profile |
| `PUT` | `/api/v1/university/profile` | `organizationProfile.controller.js` | `Invites` | Update institutional profile |
| `GET` | `/api/v1/student/profile` | `studentProfile.controller.js` | `Invites` | Student admissions profile |
| `PUT` | `/api/v1/student/profile` | `studentProfile.controller.js` | `Invites` | Update admissions profile |
| `PATCH`| `/api/v1/student/profile/visibility` | `studentProfile.controller.js` | `Invites` | Toggle university discovery |
| `POST` | `/api/v1/student/profile/documents` | `studentProfile.controller.js` | `Invites` | Upload student document |
| `DELETE`|`/api/v1/student/profile/documents/:type`| `studentProfile.controller.js` | `Invites` | Delete student document |
| `POST` | `/api/v1/student/profile/photo` | `studentProfile.controller.js` | `Invites` | Upload student profile photo |
| `GET` | `/api/v1/student/invites/summary` | `studentInvite.controller.js` | `Invites` | Summary counters for student |
| `GET` | `/api/v1/student/invites` | `studentInvite.controller.js` | `Invites` | List student received offers |
| `GET` | `/api/v1/student/invites/:id` | `studentInvite.controller.js` | `Invites` | Inspect offer details |
| `POST` | `/api/v1/student/invites/:id/accept` | `studentInvite.controller.js` | `Invites` | Accept admission offer |
| `POST` | `/api/v1/student/invites/:id/decline` | `studentInvite.controller.js` | `Invites` | Decline admission offer |
| `GET` | `/api/v1/admin/universities/access-requests`| `universityAdmin.routes.js` | `Invites` | Admin: Review access requests |
| `POST` | `/api/v1/admin/universities/access-requests/:id/approve` | `universityAdmin.routes.js` | `Invites` | Admin: Approve & provision |
| `POST` | `/api/v1/admin/universities/access-requests/:id/reject` | `universityAdmin.routes.js` | `Invites` | Admin: Reject request |
| `POST` | `/api/v1/admin/universities/provision`| `universityAdmin.routes.js` | `Invites` | Admin: Manual account creation |
| `GET` | `/api/v1/admin/universities/accounts` | `universityAdmin.routes.js` | `Invites` | Admin: List partner accounts |

---

## 4. Remediation Strategy for `/cse` Elimination

To ensure zero downtime and prevent breakage across existing Angular services and mobile apps:

1. **Dual Routing Architecture**:
   - Primary routes mounted at root `/api/v1`:
     ```javascript
     app.use("/api/v1/countries", countryRoutes);
     app.use("/api/v1/universities", universityRoutes);
     app.use("/api/v1/courses", courseRoutes);
     app.use("/api/v1/recommendations", recommendationRoutes);
     app.use("/api/v1/shortlists", shortlistRoutes);
     app.use("/api/v1/expert-leads", expertLeadRoutes);
     app.use("/api/v1/admin", adminRoutes);
     ```
   - Legacy routes retained as non-breaking aliases:
     ```javascript
     // Backward compatibility alias for older builds:
     app.use("/api/v1/cse", legacyCseRouter);
     ```
2. **Frontend Service Update**:
   - Update `mbbs-front-end/src/app/shared/services/cse.service.ts`:
     - Change `/cse/admin/countries` to `/admin/countries`.
     - Change `/cse/admin/universities` to `/admin/universities`.
     - Change `/cse/expert-leads` to `/expert-leads`.
   - Update `Admin-MBBS/src/app/core/api/api.config.ts`:
     - Change `CSE_API_BASE_URL` from `https://api2.mbbs.net/api/v1/cse` to `https://api2.mbbs.net/api/v1`.

