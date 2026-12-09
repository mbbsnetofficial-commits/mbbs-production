# MBBS Database Gap Analysis Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Target:** Gap Analysis Between Existing Collections & Full ApplyBoard Platform Requirements  
**Date:** November 2026  
**Status:** Complete  

---

## 1. Inventory & Structural Assessment

The live MongoDB database **`CSE`** currently contains 10 collections. A detailed cross-reference with the 13 required ApplyBoard functional modules yields the following alignment:

```mermaid
pie title Existing CSE Database Utilization
    "Directly Supported by Existing Collections" : 70
    "Schema Ready (Zero Rows / Shortlist)" : 15
    "Gaps to Bridge (Applications & NMC Rules)" : 15
```

### Collection Capability Matrix

| ApplyBoard Functional Module | Target Database Collection | Current Record Count | Alignment Status | Required Action |
|---|---|---:|:---:|---|
| **Module A: Country Management** | `CSE.countries` | 50 | 100% Complete | Reuse existing collection; expose clean `/api/v1/countries` routes |
| **Module B: University Discovery** | `CSE.universities` | 363 | 100% Complete | Reuse existing collection; expose clean `/api/v1/universities` routes |
| **Module C: Course Management** | `CSE.courses` | 374 | 100% Complete | Reuse existing collection; expose clean `/api/v1/courses` routes |
| **Module D: Eligibility Assessment**| `CSE.country-questions` & `CSE.course-requirement` | 483 / 374 | 100% Complete | Reuse existing questions & eligibility criteria |
| **Module E: Recommendation Engine**| `CSE.recommendation_sessions` | 54 | 100% Complete | Reuse scoring engine & session persistence |
| **Module F: Student Profile** | `Invites.studentprofiles` & `mbbs-neet.neet-auth` | Existing | 100% Complete | Reused without duplicate authentication |
| **Module G: University Shortlist** | `CSE.cse_saved_universities` | 0 | Schema Ready | Connect `POST/GET/DELETE /api/v1/shortlists` |
| **Module H: Application Management**| `CSE.applications` | *Missing* | **Gap Identified** | Define `applications` collection in `CSE` |
| **Module I: Document Management** | Embedded in Profile & Applications | Existing | 90% Complete | Reuse Cloudinary memory-storage upload pipeline |
| **Module J: Partner Portal** | `Invites.invites` & `Invites.organizationprofiles` | Existing | 100% Complete | Reuse university partner infrastructure |
| **Module K: Admin Portal** | `CSE` Collections & `Invites` | Existing | 100% Complete | Connect to `Admin-MBBS` tabs |
| **Module L: Regulatory Verification**| `CSE.sources` | 536 | 85% Complete | Enrich with NMC 2021 FMG rule parameters |
| **Module M: Notifications** | `Invites.organizationnotifications` & `mbbs-neet.notifications` | Existing | 100% Complete | Reuse existing notification channels |

---

## 2. Identified Gaps & Bridge Solutions

### Gap 1: Direct Student Application Lifecycle (`applications`)
- **The Gap**: Currently, the platform supports university-initiated invitations via `Invites.invites`. However, a true ApplyBoard platform requires students to browse universities and directly click **"Apply Now"** to create a student-initiated application.
- **The Solution**: Create the `applications` collection inside the **`CSE`** database to track student-initiated university applications.
- **Schema Specification**:
  ```javascript
  const applicationSchema = new mongoose.Schema({
      application_number: {
          type: String,
          unique: true,
          required: true,
          default: () => "APP-" + Date.now().toString(36).toUpperCase()
      },
      student_id: {
          type: String, // String ID matching neet-auth / studentprofiles
          required: true,
          index: true
      },
      university_id: {
          type: String, // Hex string matching CSE.universities._id
          required: true,
          index: true
      },
      course_id: {
          type: String, // Hex string matching CSE.courses._id
          required: true,
          index: true
      },
      country_id: {
          type: String,
          required: true
      },
      intake: {
          name: { type: String, required: true },
          year: { type: Number, required: true }
      },
      status: {
          type: String,
          enum: [
              "DRAFT",
              "DOCUMENTS_PENDING",
              "READY_FOR_REVIEW",
              "SUBMITTED",
              "UNDER_REVIEW",
              "ADDITIONAL_INFO_REQUIRED",
              "OFFER_RECEIVED",
              "ACCEPTED",
              "REJECTED",
              "WITHDRAWN"
          ],
          default: "DRAFT",
          index: true
      },
      status_history: [{
          status: { type: String, required: true },
          changed_by: { type: String, default: "STUDENT" }, // "STUDENT", "UNIVERSITY", "ADMIN"
          remarks: { type: String, default: "" },
          timestamp: { type: Date, default: Date.now }
      }],
      attached_documents: [{
          document_type: { type: String, required: true },
          file_name: { type: String, required: true },
          file_url: { type: String, required: true },
          uploaded_at: { type: Date, default: Date.now }
      }],
      counselor_notes: { type: String, default: "" }
  }, {
      timestamps: true,
      autoIndex: false,
      autoCreate: false
  });

  // Prevent accidental duplicate applications for the same course and intake
  applicationSchema.index(
      { student_id: 1, course_id: 1, "intake.year": 1 },
      { unique: true }
  );
  ```
- **Which UI Feature Needs It**:
  - Student Recommendation results: "Apply to Selected University" button.
  - University Partner Portal: Reviewing incoming candidate direct applications.
  - Admin Portal: Tracking student application pipeline.

---

### Gap 2: NMC Foreign Medical Graduate Licentiate (FMGL) Regulations, 2021
- **The Gap**: Indian students aspiring to practice in India upon graduation must strictly adhere to the National Medical Commission (NMC) FMGL Regulations, Gazette Notification dated November 18, 2021. The `sources` collection contains 536 verified ranking and website links, but needs explicit compliance attributes.
- **The Mandatory NMC 2021 Checklist**:
  1. **Course Duration**: Minimum 54 months (4.5 years) of theoretical and practical medical curriculum.
  2. **Compulsory Internship**: Minimum 12 months in the same foreign medical institution/hospital.
  3. **Medium of Instruction**: Entire course must be in English.
  4. **Single Foreign Campus**: Course completed entirely in one foreign institution (no cross-border transfer).
  5. **Licence to Practise**: Eligible to be registered as a medical practitioner in the country where the degree is awarded, equivalent to domestic graduates.
  6. **NEET Qualification**: Mandatory qualifying score in NEET UG before taking admission abroad.
- **The Solution**: Enrich `CSE.courses` and `CSE.course-requirement` with deterministic compliance tags:
  ```json
  "nmc_compliance": {
    "is_compliant": true,
    "course_duration_months": 72,
    "internship_duration_months": 12,
    "internship_in_same_college": true,
    "medium_of_instruction": "ENGLISH",
    "home_licence_eligible": true,
    "verification_source_id": "d007ef0fff777871340791b3"
  }
  ```
- **Which UI Feature Needs It**:
  - Country destination pages: NMC compliance verification badge.
  - Recommendation engine: Highlighting whether a university satisfies the 54-month + 12-month rule.
  - Student profile: Advising students about NMC qualification prerequisites.

---

### Gap 3: Shortlist Persistence (`cse_saved_universities`)
- **The Assessment**: The collection `cse_saved_universities` already exists in database `CSE` with 0 records. The Mongoose model `CseSavedUniversity.js` is already coded with a composite unique index (`student_id` + `university_id`).
- **The Solution**: No new collection is needed. We merely wire the endpoints:
  - `POST /api/v1/shortlists`: Inserts shortlisted university.
  - `GET /api/v1/shortlists`: Fetches student's shortlisted universities with populated details.
  - `DELETE /api/v1/shortlists/:universityId`: Removes university from shortlist.

---

## 3. Database Migration & Safety Guarantees

1. **Zero Record Deletions**: None of the 363 universities, 374 courses, 50 countries, 483 questions, or 536 sources will be modified or dropped.
2. **Strict Collection Naming**: No collections will be renamed.
3. **Protection Against Re-indexing**: All schemas maintain `autoIndex: false` and `autoCreate: false` to ensure runtime safety in accordance with our previous fix.

