# MBBS Frontend UI Feature Analysis Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Target:** Exhaustive Component, Screen, Form, Action & Workflow Audit  
**Date:** November 2026  
**Status:** Complete  

---

## 1. Feature Area 1 — Public Landing & Destination Discovery

### 1.1 Interactive 3D Destination Map & Globe
- **Component**: [`DestinationsMap`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/students/static/dashboard/components/destinations-map/destinations-map.ts)
- **Route**: `/` (Homepage)
- **UI Elements & Actions**:
  - **3D Canvas Globe**: Renders 50 destination countries and 363 universities projected onto geographic coordinates.
  - **Country Marker Pins**: Clicking a country pin opens a reactive country modal displaying university count, flag, currency, average annual cost, and top medical colleges.
  - **University Pins**: Clicking a university pin opens a college drawer displaying official website, WDOMS/NMC recognition status, tuition fee, and location.
  - **Quick Search Filter**: Text search input filtering pins by university or country name.
- **Data Source**: Currently attempts to fetch from `GET /api/v1/cse/admin/countries` via `CseService.getAdminCountries()`; falls back to `sheet-medical-universities.data.ts` and `india-destination.data.ts`.
- **Target Clean API**: `GET /api/v1/countries` & `GET /api/v1/universities`.
- **Auth Required**: Public (No authentication required).

### 1.2 Destination Showcase & Tuition Cards
- **Component**: [`DestinationsShowcase`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/students/static/dashboard/components/destinations-showcase/destinations-showcase.ts)
- **UI Elements**:
  - Horizontal country card carousel (Russia, Uzbekistan, Kazakhstan, Georgia, Kyrgyzstan, Philippines, UK, India).
  - Metrics per card: Average annual tuition, duration (5-6 years), language of instruction (English/Bilingual), living costs.
  - "Explore Universities" button navigating to `/study-in-:countrySlug`.
- **Data Source**: Static destination data augmented by `CseService`.
- **Target Clean API**: `GET /api/v1/countries` (with enriched tuition & university counts).

### 1.3 One-Click Expert Callback Lead Banner
- **Component**: [`ExpertCallbackBanner`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/students/static/dashboard/components/expert-callback-banner/expert-callback-banner.ts)
- **UI Elements**:
  - Country code dropdown (`+91` default).
  - 10-digit mobile number input.
  - "Request Free Callback" submit button.
  - Loading spinner & success confirmation toast.
- **Action**: Submits callback lead directly into database `CSE` collection `expert_leads`.
- **API Method & Endpoint**: `POST /api/v1/cse/expert-leads` (Clean target: `POST /api/v1/expert-leads`).
- **Auth Required**: Public (Captures IP, User-Agent, and Phone).

---

## 2. Feature Area 2 — Dynamic Country Study Destinations

### 2.1 Dynamic Destination Landing (`/study-in-:countrySlug`)
- **Component**: [`StudyDestinationComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/students/static/study-destination/study-destination.ts)
- **Route**: `studyInMatcher` matches `/study-in-russia`, `/study-in-georgia`, `/study-in-uzbekistan`, etc.
- **UI Elements & Workflows**:
  - **Hero Section**: Country title, banner image, quick facts (WDOMS recognized, WHO listed, English medium, clinical rotations).
  - **Tuition & Cost Breakdown Table**: Tuition fee per year, hostel fees, medical insurance, visa renewal cost.
  - **University Listing Grid**: Filterable cards of medical colleges in this destination.
  - **Eligibility Criteria Card**: Minimum 10+2 PCB aggregate (50% for General, 40% for Reserved), NEET qualification mandate under NMC guidelines.
  - **FAQ Accordion**: Expandable collapsible answers covering post-graduation licence, clinical exposure, and safety.
  - **Download Guidebook CTA Modal**: Captures student email/phone and triggers PDF guidebook download.
- **Target Clean APIs**:
  - `GET /api/v1/countries/:countryId` (or slug lookup)
  - `GET /api/v1/countries/:countryId/universities`
  - `GET /api/v1/countries/:countryId/courses`

---

## 3. Feature Area 3 — ApplyBoard-Inspired Eligibility Assessment & Recommendation Engine

### 3.1 Dynamic Eligibility Questionnaire
- **Component**: Embedded Finder / Questionnaire modal across destination pages and student portal.
- **Forms & Inputs**:
  1. **Academic Aggregate**: Class 12 overall percentage (number input 0–100).
  2. **PCB Aggregate**: Physics, Chemistry, Biology aggregate percentage (number input 0–100).
  3. **NEET Status**: Radio selector (`Qualified`, `Not Qualified`, `Appearing This Year`).
  4. **NEET Score**: Numeric score input (0–720).
  5. **Annual Tuition Budget (USD)**: Slider or select (`< $3,000`, `$3,000–$5,000`, `$5,000–$8,000`, `> $8,000`).
  6. **Medium of Instruction**: Radio selector (`English Only`, `Bilingual`).
  7. **Dynamic Country-Specific Questions**: Injected based on selected country (e.g., IELTS requirements for UK, age restrictions for Georgia).
- **Target Clean APIs**:
  - `GET /api/v1/countries/:countryId/questions`
  - `POST /api/v1/eligibility/assess` (or `POST /api/v1/recommendations`)

### 3.2 Recommendation Results & Shortlisting
- **Display Elements**:
  - **Match Score Gauge**: 0–100% computed match score based on deterministic eligibility engine.
  - **Eligibility Status Pill**: `ELIGIBLE`, `CONDITIONALLY_ELIGIBLE`, `NOT_ELIGIBLE`.
  - **Match Reasons Breakdown**: Detailed bullet points (e.g., *"Meets PCB cutoff (65% vs min 50%)"*, *"Budget fits within estimated tuition package"*).
  - **Total Package USD**: Computed total cost including tuition, accommodation, and living fees.
  - **"Save to Shortlist" Heart Button**: Saves university to student's shortlisted universities list.
  - **"Apply Now" Button**: Initiates formal admission application workflow.
- **Target Clean APIs**:
  - `GET /api/v1/recommendations/:sessionId`
  - `POST /api/v1/shortlists` (Saves to `cse_saved_universities`)
  - `GET /api/v1/shortlists` (Retrieves saved list)

---

## 4. Feature Area 4 — Student Admissions Suite & Profile

### 4.1 Student Profile Management (`/dynamic/profile`)
- **Component**: [`StudentProfileComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/students/dynamic/admissions/components/profile/student-profile/student-profile.component.ts)
- **Sections & Forms**:
  1. **Personal Information**:
     - Full Name, Gender, Nationality, Passport Number.
     - Structured Date of Birth (Day, Month, Year dropdowns with leap-year date validation).
     - Contact Mobile (`+` country code prefix), Email address.
  2. **Academic Information**:
     - Class 10 Board, Passing Year, Percentage / CGPA.
     - Class 12 Board (CBSE, CISCE, State Board, NIOS, IB, Cambridge).
     - Class 12 Passing Year, School Name, Physics marks, Chemistry marks, Biology marks, English marks.
     - Auto-calculated PCB percentage indicator.
  3. **Entrance Examinations**:
     - NEET UG: Roll Number, Score (0–720), Percentile, All India Rank (AIR), Qualification Year.
     - Other exams (optional): UCAT, MCAT, IELTS, TOEFL scores.
  4. **MBBS Study Preferences**:
     - Multi-select Preferred Countries (Russia, Uzbekistan, Georgia, Kazakhstan, Kyrgyzstan, UK, etc.).
     - Target Intake (September 2026, February 2027, etc.).
     - Maximum Annual Budget (USD).
     - University Discovery Toggle (`isDiscoverable` boolean activating profile visibility to verified university admissions officers).
  5. **Document Vault**:
     - Passport Front/Back (`PASSPORT`).
     - Class 10 Marksheet (`TENTH_CERTIFICATE`).
     - Class 12 PCB Marksheet (`TWELFTH_CERTIFICATE`).
     - NEET Official Scorecard (`NEET_SCORECARD`).
     - Status indicators: `NOT_UPLOADED`, `UPLOADING`, `UPLOADED`, `VERIFIED`, `REJECTED`.
     - File drag-and-drop & native file picker (10MB limit, PDF/PNG/JPG/WEBP).
     - Download/View document preview button.
     - Delete/Replace document button.
- **Target Clean APIs**:
  - `GET /api/v1/student/profile`
  - `PUT /api/v1/student/profile`
  - `PATCH /api/v1/student/profile/visibility`
  - `POST /api/v1/student/profile/documents`
  - `DELETE /api/v1/student/profile/documents/:type`
  - `POST /api/v1/student/profile/photo`

### 4.2 Student Application & Invitation Tracker (`/dynamic/invites`)
- **Component**: [`StudentInvitesComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/students/dynamic/admissions/components/invites/student-invites/student-invites.component.ts)
- **UI Elements & Actions**:
  - **Summary Counters**: Total, Pending, Accepted, Declined, Expired invitation pills.
  - **Invitation Cards**:
    - University logo, name, country, city, global ranking.
    - Offered Degree Program (`MD / MBBS`).
    - Offered Intake (`September 2026`).
    - Financial Details: Annual tuition, total package, offered scholarship percentage & amount.
    - Expiration countdown badge.
  - **Actions**:
    - "View Details": Opens [`InviteDetailsComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/students/dynamic/admissions/components/invites/invite-details/invite-details.component.ts) with full breakdown, conditions, and official admission letter preview.
    - "Accept Offer": Triggers confirmation modal and updates status to `ACCEPTED`.
    - "Decline Offer": Triggers decline reason modal (`Tuition too high`, `Chose another university`, `Destination preference`, `Other`) and updates status to `DECLINED`.
- **Target Clean APIs**:
  - `GET /api/v1/student/invites/summary`
  - `GET /api/v1/student/invites`
  - `GET /api/v1/student/invites/:inviteId`
  - `POST /api/v1/student/invites/:inviteId/accept`
  - `POST /api/v1/student/invites/:inviteId/decline`

---

## 5. Feature Area 5 — University Partner Portal (`/university/*`)

### 5.1 Partner Authentication & Access Guard
- **Components**: [`UniversityLoginComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/universities/auth/components/university-login/university-login.ts), [`ResetPasswordComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/universities/auth/components/reset-password/reset-password.ts)
- **Guards**: `universityAuthGuard` verifying active partner JWT token.
- **APIs**:
  - `POST /api/v1/university/auth/login`
  - `POST /api/v1/university/auth/reset-password`

### 5.2 University Partner Dashboard (`/university/dashboard`)
- **Component**: [`UniversityDashboardComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/universities/dashboard/university-dashboard.ts)
- **KPI Metrics**:
  - Total Eligible Candidates Discovered.
  - Direct Invitations Sent.
  - Offers Accepted / Students Enrolled.
  - Pending Student Responses.
  - Acceptance Conversion Rate (%).
- **Target Clean API**: `GET /api/v1/university/dashboard/summary`.

### 5.3 Candidate Student Discovery (`/university/students`)
- **Component**: [`UniversityStudentsComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/universities/students/components/university-students/university-students.ts)
- **Search & Filters**:
  - Filter by minimum PCB aggregate (50%, 60%, 70%+).
  - Filter by NEET status (`Qualified Only`).
  - Filter by student preferred countries.
  - Filter by student budget range.
- **Candidate Table**: Student ID, Name (masked if pending initial invite), PCB %, NEET Score, Target Intake, Actions.
- **Action**: "Send Invitation / Admission Offer" button.
- **Target Clean APIs**:
  - `GET /api/v1/university/students`
  - `GET /api/v1/university/students/:studentId`

### 5.4 Offer Templates & Invitations Management (`/university/templates` & `/university/invites`)
- **Components**: [`UniversityTemplatesComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/universities/templates/components/university-templates/university-templates.ts), [`UniversityInvitesComponent`](file:///Users/ajaysuresh/Documents/mbbs-front-end/src/app/universities/invites/components/university-invites/university-invites.ts)
- **Functionality**:
  - Create reusable offer templates: Program name, annual fee, scholarship %, conditions, valid days.
  - Issue offers individually or in batch.
  - Audit trail of sent invites: Status, Viewed timestamp, Response timestamp.
- **Target Clean APIs**:
  - `GET /api/v1/university/templates`
  - `POST /api/v1/university/templates`
  - `GET /api/v1/university/invites`
  - `POST /api/v1/university/invites`

---

## 6. Feature Area 6 — Admin Management Suite (`Admin-MBBS`)

### 6.1 Master CSE Admin Management
- **Component**: [`CseAdminComponent`](file:///Users/ajaysuresh/Documents/Admin-MBBS/src/app/dynamic/cse-admin/cse-admin.ts)
- **Tabs**:
  1. **Countries**: Full CRUD for destination countries (Code, Name, Currency, Cost Range, Display Order, Status).
  2. **Universities**: Full CRUD for 363 universities (Name, Country ID, City, World Rank, Annual Fee USD, WDOMS/NMC status, Official URL).
  3. **Courses**: Full CRUD for medical degree programs (Program Name, Degree Title, Duration Years, Language, Intake months).
  4. **Questions**: Add/edit dynamic country-specific eligibility questions with JSON validation rules.
  5. **Bulk Upload**: JSON array import and streaming CSV upload for high-volume ingest.
  6. **Expert Leads**: Live feed of callback requests; update status (`pending`, `contacted`, `converted`, `junk`) with notes.
- **Target Clean APIs**:
  - `GET /api/v1/admin/countries` & `POST /api/v1/admin/countries`
  - `GET /api/v1/admin/universities` & `POST /api/v1/admin/universities`
  - `GET /api/v1/admin/courses` & `POST /api/v1/admin/courses`
  - `GET /api/v1/admin/questions` & `POST /api/v1/admin/questions`
  - `POST /api/v1/admin/countries/bulk`, `/universities/bulk`, `/courses/bulk`
  - `GET /api/v1/admin/expert-leads` & `PATCH /api/v1/admin/expert-leads/:id`

### 6.2 University Account Provisioning & Access Requests
- **Component**: [`UniversityInvitesComponent`](file:///Users/ajaysuresh/Documents/Admin-MBBS/src/app/dynamic/university-invites/university-invites.ts)
- **Functionality**:
  - Review pending university registration access requests.
  - Approve request: Automatically provisions scrypt credentials and activates portal login.
  - Reject request with recorded administrative reason.
  - Direct account provision: Manually create institutional logins.
  - Reset university password / Toggle portal status (`ACTIVE` / `SUSPENDED`).
- **Target Clean APIs**:
  - `GET /api/v1/admin/universities/access-requests`
  - `POST /api/v1/admin/universities/access-requests/:id/approve`
  - `POST /api/v1/admin/universities/access-requests/:id/reject`
  - `POST /api/v1/admin/universities/provision`
  - `GET /api/v1/admin/universities/accounts`
  - `PATCH /api/v1/admin/universities/status`

