# CSE Database Schema Analysis Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Target:** Live MongoDB Database `CSE` — Collections, Document Counts, Field Schemas & Indexes  
**Date:** November 2026  
**Status:** Complete  

---

## 1. Verified Live Database Inventory

A live query against the cluster connection string in `config/config.env` confirms the following 10 collections in database **`CSE`**:

| Collection Name | Document Count | Purpose in ApplyBoard Architecture | Status |
|---|---:|---|---|
| **`countries`** | 50 | Study destinations (Russia, Australia, UK, Georgia, Uzbekistan, etc.) | Active |
| **`universities`** | 363 | Medical universities, campuses, websites, rankings, locations | Active |
| **`courses`** | 374 | Primary medical degree programs (MBBS, MD, BA/MD) with durations & intakes | Active |
| **`course-requirement`** | 374 | Admission criteria, 10+2 PCB minimums, English/IELTS rules, entrance exams | Active |
| **`country-questions`** | 483 | Dynamic country-specific questionnaire definitions with validation limits | Active |
| **`sources`** | 536 | Regulatory, QS ranking, and official government website audit trails | Active |
| **`recommendation_sessions`**| 54 | Recommendation evaluation logs, student inputs, match scores & reasons | Active |
| **`expert_leads`** | 1 | Real-time student callback requests captured from website banners | Active |
| **`cse_saved_universities`** | 0 | Student shortlisted/saved universities (Ready for production writes) | Active |
| **`cse_items`** | 0 | Internal metadata collection | Active |

---

## 2. Exhaustive Schema Analysis by Collection

### 2.1 Collection: `countries` (50 Documents)
- **Primary Identifier**: `_id` (`String` / `ObjectIdHex`, e.g., `"34cca4614372e01dfbf821b3"`)
- **Fields**:
  ```json
  {
    "_id": { "type": "String", "required": true },
    "name": { "type": "String", "required": true, "example": "Australia" },
    "slug": { "type": "String", "required": true, "unique": true, "example": "australia" },
    "country_code": { "type": "String", "required": true, "maxlength": 3, "example": "AU" },
    "currency": { "type": "String", "required": true, "example": "AUD" },
    "status": { "type": "String", "enum": ["ACTIVE", "INACTIVE"], "default": "ACTIVE" },
    "display_order": { "type": "Number", "default": 1 },
    "created_at": { "type": "Date" },
    "updated_at": { "type": "Date" }
  }
  ```
- **Indexes**:
  - `{ slug: 1 }` (unique)
  - `{ country_code: 1 }` (unique)
  - `{ display_order: 1 }`
  - `{ status: 1 }`

---

### 2.2 Collection: `universities` (363 Documents)
- **Primary Identifier**: `_id` (`String` / `ObjectIdHex`, e.g., `"cab1e03de4f53a7394c693f6"`)
- **Foreign Key**: `country_id` (`String` referencing `countries._id`)
- **Fields**:
  ```json
  {
    "_id": { "type": "String", "required": true },
    "country_id": { "type": "String", "required": true, "index": true },
    "name": { "type": "String", "required": true, "example": "Adelaide University" },
    "short_name": { "type": "String", "example": "Adelaide University" },
    "type": { "type": "String", "enum": ["PUBLIC", "PRIVATE"], "default": "PUBLIC" },
    "established_year": { "type": "Number", "example": 2024 },
    "locations": [
      {
        "state": { "type": "String", "example": "South Australia" },
        "cities": [{ "type": "String", "example": "Adelaide" }]
      }
    ],
    "international_campuses": [{ "type": "String" }],
    "official_website": { "type": "String", "example": "https://adelaideuni.edu.au" },
    "google_search_url": { "type": "String" },
    "ranking": {
      "organization": { "type": "String", "example": "QS" },
      "rank": { "type": "Number", "default": null },
      "year": { "type": "Number", "default": 2026 }
    },
    "description": { "type": "String" },
    "logo_url": { "type": "String", "default": null },
    "image_url": { "type": "String", "default": null },
    "status": { "type": "String", "enum": ["ACTIVE", "INACTIVE"], "default": "ACTIVE" },
    "created_at": { "type": "Date" },
    "updated_at": { "type": "Date" }
  }
  ```
- **Indexes**:
  - `{ country_id: 1, status: 1 }`
  - `{ name: "text", short_name: "text" }` (Full-text search)

---

### 2.3 Collection: `courses` (374 Documents)
- **Primary Identifier**: `_id` (`String` / `ObjectIdHex`)
- **Foreign Keys**: `university_id` (references `universities._id`), `country_id` (references `countries._id`)
- **Fields**:
  ```json
  {
    "_id": { "type": "String", "required": true },
    "university_id": { "type": "String", "required": true, "index": true },
    "country_id": { "type": "String", "required": true, "index": true },
    "program_name": { "type": "String", "required": true, "example": "Bachelor of Arts / Doctor of Medicine" },
    "short_name": { "type": "String", "example": "BA/MD" },
    "degree": { "type": "String", "example": "BA_MD" },
    "faculty": { "type": "String", "default": null },
    "duration": {
      "value": { "type": "Number", "example": 7 },
      "unit": { "type": "String", "enum": ["YEARS", "MONTHS"], "default": "YEARS" }
    },
    "study_mode": { "type": "String", "enum": ["FULL_TIME", "PART_TIME"], "default": "FULL_TIME" },
    "language": { "type": "String", "enum": ["ENGLISH", "BILINGUAL", "RUSSIAN"], "default": "ENGLISH" },
    "intakes": [
      {
        "name": { "type": "String", "example": "February" },
        "month": { "type": "Number", "example": 2 }
      }
    ],
    "campuses": [{ "type": "String" }],
    "clinical_training": {
      "starts_from": { "type": "Number", "default": null },
      "rural_placements": { "type": "Boolean", "default": null },
      "teaching_hospitals": { "type": "Boolean", "default": true },
      "internship_included": { "type": "Boolean", "default": false }
    },
    "status": { "type": "String", "enum": ["ACTIVE", "INACTIVE"], "default": "ACTIVE" },
    "created_at": { "type": "Date" },
    "updated_at": { "type": "Date" }
  }
  ```
- **Indexes**:
  - `{ university_id: 1 }`
  - `{ country_id: 1 }`
  - `{ language: 1 }`

---

### 2.4 Collection: `course-requirement` (374 Documents)
- **Primary Identifier**: `_id` (`String` / `ObjectIdHex`)
- **Foreign Keys**: `course_id` (1-to-1 with `courses._id`), `university_id`, `country_id`
- **Fields**:
  ```json
  {
    "_id": { "type": "String", "required": true },
    "university_id": { "type": "String", "required": true, "index": true },
    "course_id": { "type": "String", "required": true, "unique": true, "index": true },
    "country_id": { "type": "String", "required": true, "index": true },
    "admission_cycle": { "type": "String", "example": "2027_ENTRY" },
    "applicant_category": { "type": "String", "example": "INTERNATIONAL_SCHOOL_LEAVER" },
    "academic_requirements": {
      "qualification": { "type": "String", "example": "12TH_OR_EQUIVALENT" },
      "required_subjects": [{ "type": "String" }],
      "recommended_subjects": [{ "type": "String" }],
      "india": {
        "CBSE": { "minimum_percentage": { "type": "Number", "default": null } },
        "CISCE": { "minimum_percentage": { "type": "Number", "default": null } },
        "STATE_BOARD": { "minimum_percentage": { "type": "Number", "default": null } }
      }
    },
    "english_requirements": {
      "required": { "type": "Boolean", "default": true },
      "tests": {
        "IELTS": {
          "required": { "type": "Boolean" },
          "overall": { "type": "Number" },
          "each_band": { "type": "Number" }
        },
        "TOEFL": { "required": { "type": "Boolean" } },
        "PTE": { "required": { "type": "Boolean" } }
      }
    },
    "selection_requirements": {
      "written_application": { "type": "Boolean" },
      "interview": { "type": "Boolean" },
      "personal_statement": { "type": "Boolean" },
      "letters_of_recommendation": { "type": "Boolean" },
      "UCAT": { "required": { "type": "Boolean" } },
      "UCAT_ANZ": { "required": { "type": "Boolean" } },
      "ISAT": { "required": { "type": "Boolean" } },
      "MCAT": { "required": { "type": "Boolean" } },
      "GAMSAT": { "required": { "type": "Boolean" } },
      "MMI": { "required": { "type": "Boolean" } },
      "CASPER": { "required": { "type": "Boolean" } }
    },
    "status": { "type": "String", "default": "ACTIVE" },
    "created_at": { "type": "Date" },
    "updated_at": { "type": "Date" }
  }
  ```

---

### 2.5 Collection: `country-questions` (483 Documents)
- **Primary Identifier**: `_id` (`String` / `ObjectIdHex`)
- **Foreign Key**: `country_id` (references `countries._id`)
- **Fields**:
  ```json
  {
    "_id": { "type": "String", "required": true },
    "country_id": { "type": "String", "required": true, "index": true },
    "question_key": { "type": "String", "required": true, "example": "overall_percentage" },
    "question": { "type": "String", "required": true },
    "type": { "type": "String", "enum": ["NUMBER", "SELECT", "RADIO", "TEXT"], "required": true },
    "validation": {
      "min": { "type": "Number" },
      "max": { "type": "Number" }
    },
    "required": { "type": "Boolean", "default": true },
    "order": { "type": "Number", "default": 1 },
    "status": { "type": "String", "default": "ACTIVE" },
    "created_at": { "type": "Date" },
    "updated_at": { "type": "Date" }
  }
  ```
- **Indexes**:
  - `{ country_id: 1, order: 1 }`
  - `{ question_key: 1 }`

---

### 2.6 Collection: `sources` (536 Documents)
- **Primary Identifier**: `_id` (`String` / `ObjectIdHex`)
- **Foreign Keys**: `country_id`, `university_id`, `course_id`
- **Fields**:
  ```json
  {
    "_id": { "type": "String", "required": true },
    "country_id": { "type": "String", "required": true },
    "university_id": { "type": "String", "default": null },
    "course_id": { "type": "String", "default": null },
    "url": { "type": "String", "required": true, "example": "https://www.topuniversities.com/universities/curtin-university" },
    "title": { "type": "String", "example": "QS university profile" },
    "source_type": { "type": "String", "enum": ["OFFICIAL_UNIVERSITY", "GOVERNMENT_MINISTRY", "RANKING_PUBLISHER", "REGULATORY_BODY"] },
    "fields_supported": [{ "type": "String" }],
    "verified_at": { "type": "Date" },
    "status": { "type": "String", "default": "ACTIVE" }
  }
  ```

---

### 2.7 Collection: `recommendation_sessions` (54 Documents)
- **Primary Identifier**: `_id` (`ObjectId`)
- **Session Key**: `session_id` (`String`, e.g., `"REC-1786010082821-C30884"`)
- **Fields**:
  ```json
  {
    "_id": { "type": "ObjectId" },
    "session_id": { "type": "String", "unique": true, "required": true },
    "student_id": { "type": "String", "default": null, "index": true },
    "student_info": {
      "name": { "type": "String" },
      "email": { "type": "String" },
      "phone": { "type": "String" }
    },
    "answers": { "type": "Object" },
    "preferences": {
      "country_id": { "type": "String" },
      "preferred_language": { "type": "String" },
      "budget_usd": { "type": "Number" }
    },
    "results": [
      {
        "university_id": { "type": "String", "required": true },
        "rank": { "type": "Number" },
        "match_score": { "type": "Number" },
        "is_eligible": { "type": "Boolean" },
        "eligibility_status": { "type": "String", "enum": ["ELIGIBLE", "CONDITIONALLY_ELIGIBLE", "NOT_ELIGIBLE"] },
        "match_reasons": [{ "type": "String" }],
        "total_package_usd": { "type": "Number" }
      }
    ],
    "total_matches_count": { "type": "Number" },
    "createdAt": { "type": "Date" },
    "updatedAt": { "type": "Date" }
  }
  ```

---

### 2.8 Collection: `expert_leads` (1 Document)
- **Primary Identifier**: `_id` (`ObjectId`)
- **Fields**:
  ```json
  {
    "_id": { "type": "ObjectId" },
    "phone": { "type": "String", "required": true },
    "country_code": { "type": "String", "default": "+91" },
    "full_phone": { "type": "String", "required": true },
    "source": { "type": "String", "default": "landing-expert-callback-banner" },
    "status": { "type": "String", "enum": ["pending", "contacted", "in_progress", "closed", "converted", "junk"], "default": "pending" },
    "notes": { "type": "String", "default": "" },
    "ip_address": { "type": "String" },
    "user_agent": { "type": "String" },
    "created_at": { "type": "Date" },
    "updated_at": { "type": "Date" }
  }
  ```

---

### 2.9 Collection: `cse_saved_universities` (0 Documents — Active Schema Ready)
- **Mongoose Model**: `CseSavedUniversity`
- **Fields**:
  ```json
  {
    "_id": { "type": "ObjectId" },
    "student_id": { "type": "Mixed", "required": true, "index": true },
    "session_id": { "type": "String", "default": null, "index": true },
    "university_id": { "type": "Mixed", "required": true, "index": true },
    "university_info": {
      "name": { "type": "String", "default": "" },
      "country_name": { "type": "String", "default": "" },
      "city": { "type": "String", "default": "" },
      "image_url": { "type": "String", "default": "" },
      "tuition_fee_per_year_usd": { "type": "Number", "default": 0 },
      "hostel_fee_per_year_usd": { "type": "Number", "default": 0 },
      "world_ranking": { "type": "Number", "default": null },
      "slug": { "type": "String", "default": "" }
    },
    "notes": { "type": "String", "default": "" },
    "createdAt": { "type": "Date" },
    "updatedAt": { "type": "Date" }
  }
  ```
- **Indexes**:
  - `{ student_id: 1, university_id: 1 }` (unique constraint prevents duplicate shortlisting)

