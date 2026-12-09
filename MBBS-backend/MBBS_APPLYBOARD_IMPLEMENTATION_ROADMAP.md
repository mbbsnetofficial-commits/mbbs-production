# MBBS ApplyBoard Implementation Roadmap Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Target:** Phased Architecture & Execution Roadmap  
**Date:** November 2026  
**Status:** Complete  

---

## 1. Roadmap Architecture & Execution Philosophy

To deliver a rock-solid, production-ready ApplyBoard-inspired MBBS platform without regressing existing NEET prep, UCAT tests, or blog CMS modules, implementation will proceed through 9 controlled, incremental phases:

```mermaid
flowchart LR
    P1["Phase 1:<br/>Clean Routing<br/>(Drop /cse)"] --> P2["Phase 2:<br/>Discovery Engine<br/>(Countries, Unis, Courses)"]
    P2 --> P3["Phase 3:<br/>Eligibility & Scoring<br/>(Deterministic Engine)"]
    P3 --> P4["Phase 4:<br/>Profile & Shortlist<br/>(Vault & Saves)"]
    P4 --> P5["Phase 5:<br/>Application Lifecycle<br/>(Status Machine)"]
    P5 --> P6["Phase 6:<br/>University Partner<br/>(Offers & KPIs)"]
    P6 --> P7["Phase 7:<br/>Admin Portal &<br/>NMC Compliance"]
    P7 --> P8["Phase 8:<br/>Angular UI Wiring<br/>(Zero Fallbacks)"]
    P8 --> P9["Phase 9:<br/>Swagger &<br/>End-to-End Tests"]
```

---

## 2. Detailed Execution Phases

### Phase 1 — Route Cleaning & Endpoint Normalization (Strict Anti-`/cse` Enforcement)
- **Objective**: Establish primary, standardized REST routes under `/api/v1/*` without `/cse` in URL paths, while retaining legacy aliases to preserve zero downtime for deployed clients.
- **Actions**:
  1. Mount clean route handlers:
     - `/api/v1/countries` -> `countryRoutes.js`
     - `/api/v1/universities` -> `universityRoutes.js`
     - `/api/v1/courses` -> `courseRoutes.js`
     - `/api/v1/eligibility` -> `eligibilityRoutes.js`
     - `/api/v1/recommendations` -> `recommendationRoutes.js`
     - `/api/v1/shortlists` -> `shortlistRoutes.js`
     - `/api/v1/expert-leads` -> `expertLeadRoutes.js`
     - `/api/v1/admin/*` -> `adminRoutes.js`
  2. Maintain backward-compatible aliases:
     - Forward `/api/v1/cse/*` and `/api/cse/*` requests directly into clean routers.
- **Verification**: Ensure `GET /api/v1/countries` and `GET /api/v1/cse/countries` return identical 200 responses.

---

### Phase 2 — Core Discovery Engine (Countries, Universities, Courses & Comparison)
- **Objective**: Serve high-performance, filterable medical university data directly from `CSE` collections to Angular search inputs, 3D globe pins, and country destination pages.
- **Actions**:
  1. Standardize query pagination, sorting, and full-text search across 363 universities.
  2. Implement country-specific university and course sub-routers:
     - `GET /api/v1/countries/:id/universities`
     - `GET /api/v1/countries/:id/courses`
  3. Implement university comparison API:
     - `POST /api/v1/universities/compare` evaluating tuition, duration, hospital beds, and clinical rotation languages.
- **Verification**: Sub-50ms responses with warm Mongoose connection pooling.

---

### Phase 3 — Deterministic Student Eligibility & Scoring Engine
- **Objective**: Deliver a versioned, rule-based qualification matching algorithm that determines exact student eligibility against course requirements.
- **Actions**:
  1. Connect `CSE.country-questions` (483 questions) dynamically by country.
  2. Validate 10+2 PCB aggregate against minimums defined in `CSE.course-requirement`:
     - Mandatory Indian qualification standards (General category >= 50% PCB; OBC/SC/ST >= 40% PCB).
     - NEET qualifying marks verification (NMC statutory mandate).
     - Age criteria (minimum 17 years by December 31 of admission year).
     - English proficiency (IELTS/TOEFL requirements for UK, Australia, New Zealand).
  3. Compute deterministic match score ($0 \le S \le 100$) and generate transparent, human-readable match reasons.
  4. Persist assessment sessions into `CSE.recommendation_sessions`.

---

### Phase 4 — Student Profile, Document Vault & Shortlist Management
- **Objective**: Connect the student admissions dashboard and document upload vault to persistent backend storage.
- **Actions**:
  1. Leverage existing `Invites.studentprofiles` model for detailed student dossiers (DOB, 10th/12th marks, passport details, study preferences).
  2. Implement document upload pipeline via Multer memory storage and Cloudinary:
     - Passport Front/Back (`PASSPORT`).
     - Class 10 Certificate (`TENTH_CERTIFICATE`).
     - Class 12 PCB Marksheet (`TWELFTH_CERTIFICATE`).
     - NEET Scorecard (`NEET_SCORECARD`).
  3. Wire `CSE.cse_saved_universities` with composite unique indexing (`student_id` + `university_id`).
- **Verification**: Upload and retrieve sample PDF/image documents without corrupting payloads.

---

### Phase 5 — Direct Student Application Workflow & State Machine
- **Objective**: Bridge the identified gap by creating the `CSE.applications` collection and implementing a robust application state machine.
- **Actions**:
  1. Implement `applications` Mongoose model in `CSE` database with audit trail.
  2. Implement state transition validation:
     $$\text{DRAFT} \longrightarrow \text{SUBMITTED} \longrightarrow \text{UNDER\_REVIEW} \longrightarrow \text{OFFER\_RECEIVED} \longrightarrow \text{ACCEPTED / DECLINED}$$
  3. Endpoints:
     - `POST /api/v1/applications` (Draft & initiate)
     - `POST /api/v1/applications/:id/submit` (Final student submission)
     - `GET /api/v1/applications/:id/status` (Timeline & history tracker)
- **Verification**: State transitions enforce authorization (students cannot self-approve applications; universities cannot modify draft applications).

---

### Phase 6 — University Partner Portal Integration
- **Objective**: Connect the existing Angular university portal (`/university/*`) to backend partner APIs.
- **Actions**:
  1. Verify university scrypt authentication and JWT issuance (`POST /api/v1/university/auth/login`).
  2. Provide live KPI metric calculations (`GET /api/v1/university/dashboard/summary`):
     - Total discovered eligible candidates.
     - Direct invitations/offers sent.
     - Applications accepted vs declined.
  3. Connect candidate student discovery and profile inspection drawers.
  4. Connect offer template creation and direct invitation issuance.
- **Verification**: Complete partner flow from login $\rightarrow$ student search $\rightarrow$ offer dispatch $\rightarrow$ student acceptance.

---

### Phase 7 — Administration Portal & NMC Regulatory Verification Suite
- **Objective**: Wire `Admin-MBBS` tabs to backend administrative endpoints and establish regulatory compliance markers.
- **Actions**:
  1. Connect Country, University, and Course CRUD and bulk CSV upload endpoints.
  2. Connect University Access Request approval and account provisioning.
  3. Integrate NMC 2021 Foreign Medical Graduate Regulations validator:
     - Rule 1: Course duration $\ge 54$ months.
     - Rule 2: Internship $\ge 12$ months in the same institution.
     - Rule 3: English medium of instruction.
     - Rule 4: Registration/licence to practice in host country.
  4. Real-time Expert Callback lead manager with status updating.

---

### Phase 8 — Angular Frontend Service Wiring & Elimination of Fallback Data
- **Objective**: Connect every Angular UI screen to live backend endpoints and replace static data.
- **Actions**:
  1. Update `mbbs-front-end/src/app/shared/services/cse.service.ts`:
     - Clean all `/cse` URL concatenations.
     - Ensure live API responses populate country and university lists with zero fallback invocation.
  2. Update `Admin-MBBS/src/app/core/api/api.config.ts`:
     - Set `CSE_API_BASE_URL` to clean `/api/v1`.
  3. Wire UI buttons, loading spinners, empty states, and error toasts across all screens.

---

### Phase 9 — OpenAPI/Swagger Documentation & Full-Suite Verification
- **Objective**: Document all new and cleaned endpoints in OpenAPI 3.0.3 and execute integration tests.
- **Actions**:
  1. Add JSDoc annotations for all newly implemented clean endpoints in Swagger.
  2. Test student authentication, university partner portal, and admin portal roles independently.
  3. Verify that zero dropped collections are recreated in `mbbs-neet`.
  4. Generate live Swagger UI links and report completion.

