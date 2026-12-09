# MBBS Backend 2 — Complete API Documentation & Specification

> **Interactive Swagger UI**: [https://mbbs-backend-2-production.up.railway.app/api-docs](https://mbbs-backend-2-production.up.railway.app/api-docs)  
> **Swagger Basic Auth**: Username: *(optional)* | Password: `SWAGGER_PASSWORD` (`sas1627`)  
> **Production Base URL**: `https://mbbs-backend-2-production.up.railway.app`  
> **Local Base URL**: `http://localhost:3000`  
> **API Version**: `v1.0.0` (Supports `/api/v1/*` and `/api/*` aliases)

---

## Table of Contents

1. [Architecture & System Overview](#1-architecture--system-overview)
2. [Authentication & Security Standards](#2-authentication--security-standards)
3. [Global Error Handling & Status Codes](#3-global-error-handling--status-codes)
4. [Module 1: CSE Open University Finder](#4-module-1-cse-open-university-finder)
5. [Module 2: CSE Admin Portal Management](#5-module-2-cse-admin-portal-management)
6. [Module 3: Real-Time Student Chat & Community](#6-module-3-real-time-student-chat--community)
7. [Module 4: Chat Admin Control & Moderation](#7-module-4-chat-admin-control--moderation)
8. [Module 5: MedGuide AI Chatbot](#8-module-5-medguide-ai-chatbot)
9. [Module 6: Grounded Medical KnowledgeBase AI](#9-module-6-grounded-medical-knowledgebase-ai)
10. [Module 7: Student Profile & Invitation Portal](#10-module-7-student-profile--invitation-portal)
11. [Module 8: University / Organization Portal](#11-module-8-university--organization-portal)
12. [Module 9: University Authentication & Admin Management](#12-module-9-university-authentication--admin-management)
13. [Module 10: Real-Time Socket.IO Messaging Engine](#13-module-10-real-time-socketio-messaging-engine)
14. [Module 11: ISAT Examination & Test Engine](#14-module-11-isat-examination--test-engine)
15. [Quick Test Commands (cURL)](#15-quick-test-commands-curl)

---

## 1. Architecture & System Overview

MBBS Backend 2 provides mission-critical enterprise microservices for:
- **Course & Suitability Engine (CSE)**: Multi-factor student eligibility matching, quiz workflows, dynamic scoring algorithms, and saved university shortlists across 50+ destination countries and 360+ medical universities.
- **Real-Time Student Community & Chat Engine**: 1-to-1 direct messaging, university/country/batch communities, message moderation, emoji support, replies, presence tracking, and Socket.IO real-time sync.
- **MedGuide AI & KnowledgeBase AI**: Gemini AI assistants grounded directly on live MongoDB medical database records with intelligent prompt routing.
- **University / Organization Invite Portal**: End-to-end recruitment pipeline enabling accredited foreign medical universities to discover eligible students and issue official admission invitations.

---

## 2. Authentication & Security Standards

### 2.1 Authentication Headers
- **Student & University Bearer Token**:
  ```http
  Authorization: Bearer <JWT_ACCESS_TOKEN>
  ```
- **Admin Management Operations**:
  ```http
  x-admin-key: <ADMIN_SECRET_KEY>
  # OR
  Authorization: Bearer <ADMIN_JWT_TOKEN>
  ```

### 2.2 Security Middleware Protection Pipeline
- **CORS**: Domain whitelisting with credentials support.
- **Content Security Policy (CSP)** & **Permissions Policy**.
- **NoSQL Injection & Prototype Pollution Protection**: Recursive sanitization rejecting malicious keys (`$`, `.` operator injection).
- **Rate Limiting**:
  - Global API Limiter: 500 requests / 15 minutes.
  - Mutation Limiter: 100 write operations / 15 minutes.
  - Admin Limiter: 200 requests / 15 minutes.

---

## 3. Global Error Handling & Status Codes

All responses follow standard REST JSON schemas:

### Standard Success Response
```json
{
  "status": "success",
  "message": "Operation completed successfully",
  "data": { ... }
}
```

### Standard Error Response
```json
{
  "status": "fail", // or "error"
  "message": "Descriptive error message"
}
```

| HTTP Status | Description |
|---|---|
| `200 OK` | Request succeeded |
| `201 Created` | Resource created successfully |
| `400 Bad Request` | Validation failure or malformed payload |
| `401 Unauthorized` | Missing, expired, or invalid JWT token |
| `403 Forbidden` | Insufficient permissions or feature disabled |
| `404 Not Found` | Requested resource does not exist |
| `409 Conflict` | Duplicate record or state conflict |
| `429 Too Many Requests` | Rate limit exceeded |
| `500 Server Error` | Unhandled internal exception |

---

## 4. Module 1: CSE Open University Finder

Public and authenticated endpoints for student destination discovery, questionnaire quiz, scoring recommendations, and university bookmarking.

### 4.1 Step 1 — Load Available Destination Countries
- **Endpoint**: `GET /api/v1/cse/countries`
- **Access**: Public
- **Query Parameters**:
  - `search` *(string, optional)*: Filter by country name or code.
- **Response `200 OK`**:
```json
{
  "status": "success",
  "data": [
    {
      "id": "29a10213243546576879b9c0",
      "name": "Georgia",
      "country_code": "GE",
      "currency": "GEL / USD",
      "avg_cost_range": "$4,000 - $8,000 / year",
      "universities_count": 18
    }
  ]
}
```

### 4.2 Step 2 — Get Country Questionnaire
- **Endpoint**: `GET /api/v1/cse/countries/:countryId/questions`  
  *(Aliases: `GET /api/v1/cse/questions`, `POST /api/v1/cse/countries/questions`)*
- **Access**: Public
- **Response `200 OK`**: Returns dynamic eligibility questions tailored to destination requirements (e.g., NEET qualification, PCB percentage, language proficiency, budget range).

### 4.3 Step 3 — Submit Questionnaire & Get Ranked Recommendations
- **Endpoint**: `POST /api/v1/cse/recommendations` *(Alias: `/recommendation`)*
- **Access**: Public / Optional Auth (Associates result with student profile if logged in)
- **Request Body**:
```json
{
  "country_id": "29a10213243546576879b9c0",
  "budget_range": "$4000-$6000",
  "pcb_percentage": 75,
  "neet_score": 380,
  "answers": [
    { "question_key": "neet_qualified", "answer": "yes" },
    { "question_key": "preferred_medium", "answer": "English" }
  ]
}
```
- **Response `200 OK`**:
```json
{
  "status": "success",
  "session_id": "REC-1786285992706-B4858C",
  "data": {
    "total_matched": 12,
    "universities": [
      {
        "id": "09bdf4dd9e6d2872e83618a9",
        "name": "Tbilisi State Medical University",
        "slug": "tbilisi-state-medical-university",
        "match_score": 96.5,
        "world_rank": 2100,
        "annual_tuition_fee_usd": 5500,
        "eligibility_status": "Eligible"
      }
    ]
  }
}
```

### 4.4 Step 4 — Get Saved / Liked Universities Shortlist
- **Endpoint**: `GET /api/v1/cse/saved-universities` *(Alias: `/recommendations/saved`)*
- **Access**: Private (Student Bearer Token) / Session Header
- **Response `200 OK`**: List of saved universities with notes.

### 4.5 Step 5 — Save University to Shortlist
- **Endpoint**: `POST /api/v1/cse/saved-universities` *(Alias: `/recommendations/like`, `/recommendations/save`)*
- **Access**: Private (Student)
- **Request Body**:
```json
{
  "university_id": "09bdf4dd9e6d2872e83618a9",
  "session_id": "REC-1786285992706-B4858C",
  "notes": "Top choice for English medium"
}
```

### 4.6 Step 6 — Remove University from Shortlist
- **Endpoint**: `DELETE /api/v1/cse/saved-universities/:universityId`
- **Access**: Private (Student)

---

## 5. Module 2: CSE Admin Portal Management

Administrative CRUD and bulk import (JSON/CSV) APIs for Countries, Universities, Courses, and Questionnaire configuration.

### 5.1 Countries Management
- `GET /api/v1/cse/admin/countries` — List all countries.
- `POST /api/v1/cse/admin/countries` — Create single country document.
- `POST /api/v1/cse/admin/countries/bulk` — Bulk upsert countries via JSON array or CSV string.
- `PATCH /api/v1/cse/admin/countries/:id` — Update country details.
- `DELETE /api/v1/cse/admin/countries/:id` — Delete country.

### 5.2 Universities Management
- `GET /api/v1/cse/admin/universities` — List universities with pagination.
- `POST /api/v1/cse/admin/universities` — Create single university.
- `POST /api/v1/cse/admin/universities/bulk` — Bulk upsert universities (JSON/CSV).
- `PATCH /api/v1/cse/admin/universities/:id` — Update university.
- `DELETE /api/v1/cse/admin/universities/:id` — Delete university.

### 5.3 MBBS Courses Management
- `GET /api/v1/cse/admin/courses` — List courses.
- `POST /api/v1/cse/admin/courses` — Create MBBS course document.
- `POST /api/v1/cse/admin/courses/bulk` — Bulk upsert courses.
- `PATCH /api/v1/cse/admin/courses/:id` — Update course.
- `DELETE /api/v1/cse/admin/courses/:id` — Delete course.

### 5.4 Questionnaire Questions Management
- `GET /api/v1/cse/admin/questions` — List questions.
- `POST /api/v1/cse/admin/questions` — Create question.
- `POST /api/v1/cse/admin/questions/bulk` — Bulk import questions.
- `PATCH /api/v1/cse/admin/questions/:id` — Update question.
- `DELETE /api/v1/cse/admin/questions/:id` — Delete question.

---

## 6. Module 3: Real-Time Student Chat & Community

Comprehensive student community communication suite covering direct messaging, group communities, emojis, replies, presence, and reporting.

### 6.1 Global Chat Settings
- **Endpoint**: `GET /api/v1/chat/settings`
- **Response `200 OK`**: `{ "direct_chat_enabled": true }`

### 6.2 Initialize 1-to-1 Direct Chat
- **Endpoint**: `POST /api/v1/chat/direct`
- **Request Body**:
```json
{
  "userId": "student_101",
  "targetUserId": "student_202"
}
```

### 6.3 Group Communities
- `POST /api/v1/chat/group/join` — Join public group community.
  - Body: `{ "userId": "student_101", "conversation_id": "66b0a1b2c3d4e5f6789a0b1c" }`
- `GET /api/v1/chat/groups/public` — Browse available communities (University, Country, Batch).
- `GET /api/v1/chat/conversations?userId=student_101` — List user active conversation threads.

### 6.4 Messaging Endpoints
- `POST /api/v1/chat/messages` — Send message with text, emojis, or reply context:
```json
{
  "conversation_id": "66b0a1b2c3d4e5f6789a0b1c",
  "text": "Hello future doctors! 🩺✨",
  "reply_to": {
    "message_id": "66b0a1b2c3d4e5f6789a0b10",
    "text": "When are admissions opening?",
    "sender_name": "Rahul"
  }
}
```
- `GET /api/v1/chat/messages/:conversationId?page=1&limit=50` — Paginated message history.
- `PATCH /api/v1/chat/messages/:messageId` — Edit sent message.
- `DELETE /api/v1/chat/messages/:messageId` — Soft-delete sent message.
- `GET /api/v1/chat/search?userId=student_101&q=admission` — Full-text keyword search across messages.

### 6.5 Presence & Moderation
- `GET /api/v1/chat/presence/:userId` — Query real-time online status and `last_seen_at`.
- `POST /api/v1/chat/block` — Block user from direct messaging.
- `POST /api/v1/chat/unblock` — Unblock user.
- `GET /api/v1/chat/blocked?userId=student_101` — List blocked users.
- `POST /api/v1/chat/report` — Report offensive message/user.

---

## 7. Module 4: Chat Admin Control & Moderation

Administrative suite for overseeing group communities, message moderation, and policy enforcement.

- `GET /api/v1/chat/admin/groups` — List all group communities.
- `POST /api/v1/chat/admin/groups` — Create official University/Country/Batch group.
- `PATCH /api/v1/chat/admin/groups/:groupId` — Update group metadata.
- `DELETE /api/v1/chat/admin/groups/:groupId` — Delete group and purge history.
- `POST /api/v1/chat/admin/groups/:groupId/members` — Force add member.
- `POST /api/v1/chat/admin/groups/:groupId/members/bulk` — Bulk add members.
- `DELETE /api/v1/chat/admin/groups/:groupId/members/:userId` — Kick member from group.
- `GET /api/v1/chat/admin/analytics` — Chat system statistics and KPI dashboard.
- `DELETE /api/v1/chat/admin/messages/:messageId` — Purge offensive message.
- `GET /api/v1/chat/admin/reports?status=pending` — View abuse reports queue.
- `PATCH /api/v1/chat/admin/reports/:reportId` — Update report status (`reviewed`, `actioned`, `dismissed`).
- `POST /api/v1/chat/admin/users/ban` — Ban user system-wide from chat.
- `POST /api/v1/chat/admin/users/unban` — Unban user.
- `GET /api/v1/chat/admin/settings` & `PATCH /api/v1/chat/admin/settings` — System-wide toggles.

---

## 8. Module 5: MedGuide AI Chatbot

AI-powered medical admissions assistant providing expert guidance on studying MBBS abroad, licensing exams (FMGE, NExT, USMLE), tuition fees, and admission requirements.

### Ask MedGuide AI
- **Endpoint**: `POST /api/v1/chatbot` *(Aliases: `/api/v1/chatbot/chat`, `/api/chat`)*
- **Access**: Public
- **Request Body**:
```json
{
  "prompt": "What is the NMC criteria for studying MBBS in Georgia for Indian students?"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "response": "Under the NMC Foreign Medical Graduate Licentiate (FMGL) Regulations 2021, to study MBBS in Georgia:\n1. The course duration must be minimum 54 months (4.5 years) + 12 months internship in the same institution.\n2. Medium of instruction must be entirely English.\n3. The student must qualify NEET-UG before admission..."
}
```

---

## 9. Module 6: Grounded Medical KnowledgeBase AI

High-accuracy AI engine grounded directly in live verified database records (50 countries, 363 universities, 374 courses).

### 9.1 Grounded Chat Query
- **Endpoint**: `POST /api/v1/knowledge-base/chat` *(Alias: `POST /api/v1/knowledge-base`)*
- **Access**: Public
- **Request Body**:
```json
{
  "prompt": "List top medical universities in Uzbekistan with English medium and tuition under $4000/year.",
  "model": "gemini-3.1-flash-lite",
  "temperature": 0.2
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "prompt": "List top medical universities in Uzbekistan with English medium and tuition under $4000/year.",
    "response": "Based on our verified database records:\n1. Samarkand State Medical University...",
    "groundedSourcesCount": {
      "countries": 50,
      "universities": 363,
      "courses": 374
    }
  }
}
```

### 9.2 Knowledge Base Direct Search & Sync
- `GET /api/v1/knowledge-base/search?q=Georgia&limit=10` — Direct search across indexed records.
- `GET /api/v1/knowledge-base/stats` — Total count of indexed countries, universities, and courses.
- `POST /api/v1/knowledge-base/sync` — Trigger immediate in-memory cache sync from MongoDB.

---

## 10. Module 7: Student Profile & Invitation Portal

Student-facing endpoints for profile completion and managing university invitations.

### 10.1 Student Profile
- `GET /api/v1/student/profile` — Get authenticated student profile.
- `POST /api/v1/student/profile` — Create student profile.
- `PUT /api/v1/student/profile` — Update student profile.
- `GET /api/v1/student/profile/completion` — Profile completion percentage & missing fields checklist.
- `POST /api/v1/student/profile/upload` — Upload student documents/photo directly to Cloudinary.

### 10.2 Student Invitations
- `GET /api/v1/student/invites/summary` — Status counts (`PENDING`, `ACCEPTED`, `DECLINED`).
- `GET /api/v1/student/invites?page=1&limit=20&status=PENDING` — Paginated invitations received.
- `GET /api/v1/student/invites/:inviteId` — Single invite details.
- `POST /api/v1/student/invites/:inviteId/view` — Mark invite as viewed.
- `POST /api/v1/student/invites/:inviteId/accept` — Accept university invitation.
- `POST /api/v1/student/invites/:inviteId/decline` — Decline invitation with optional reason.
- `GET /api/v1/student/invites/:inviteId/history` — Audit trail of invitation state changes.

---

## 11. Module 8: University / Organization Portal

Portal routes accessible to authenticated universities (`/api/v1/organization/*` and `/api/v1/university/*`).

### 11.1 Dashboard & Student Discovery
- `GET /api/v1/organization/dashboard/summary` — University KPI metrics (total invites sent, accepted rate, pending reviews).
- `GET /api/v1/organization/students` — Discover eligible prospective medical students.
  - Query Filters: `page`, `limit`, `search`, `country`, `entranceExam`, `profileCompletion`, `sortBy`, `sortOrder`.
- `GET /api/v1/organization/students/:studentId` — Detailed student academic profile review.

### 11.2 Admission Invites
- `POST /api/v1/organization/invites` — Issue admission invitation to a student:
```json
{
  "studentId": "66b0a1b2c3d4e5f6789a0123",
  "templateId": "66b0a1b2c3d4e5f6789a0456",
  "subject": "Direct Admission Offer - MD General Medicine 2026 Batch",
  "message": "Dear Candidate, We reviewed your academic profile and are pleased to offer admission...",
  "expiresAt": "2026-10-31T23:59:59.000Z"
}
```
- `GET /api/v1/organization/invites` — Sent invitations list with status filters.
- `GET /api/v1/organization/invites/:inviteId` — Invite details and delivery timeline.
- `POST /api/v1/organization/invites/:inviteId/cancel` — Cancel pending invite.

### 11.3 Reusable Invite Templates
- `GET /api/v1/organization/templates` — List invitation templates.
- `POST /api/v1/organization/templates` — Create reusable template (`name`, `subject`, `message`).
- `GET /api/v1/organization/templates/:templateId` — Get template details.
- `PUT /api/v1/organization/templates/:templateId` — Update template.
- `DELETE /api/v1/organization/templates/:templateId` — Archive template.

### 11.4 Notifications & Organization Profile
- `GET /api/v1/organization/notifications` — University activity alerts.
- `GET /api/v1/organization/notifications/unread-count` — Count of unread notifications.
- `PATCH /api/v1/organization/notifications/:notificationId/read` — Mark notification read.
- `PATCH /api/v1/organization/notifications/read-all` — Mark all read.
- `GET /api/v1/organization/profile` — University profile metadata.
- `PUT /api/v1/organization/profile` — Update university contact, logo, and descriptions.

---

## 12. Module 9: University Authentication & Admin Management

### 12.1 University Authentication (`/api/v1/university/auth`)
- `POST /api/v1/university/auth/login` — University login with email and salted scrypt password:
```json
{
  "email": "admissions@tsmu.edu",
  "password": "SecurePassword123!"
}
```
- `POST /api/v1/university/auth/request-access` — Public onboarding request for unlisted universities.
- `POST /api/v1/university/auth/forgot-password` — Generate single-use password reset token.
- `POST /api/v1/university/auth/reset-password` — Complete password reset with token.
- `POST /api/v1/university/auth/logout` — Revoke active JWT session.

### 12.2 University Admin Control (`/api/v1/admin/universities`)
- `POST /api/v1/admin/universities` — Provision new university account.
- `PATCH /api/v1/admin/universities/:universityId/password` — Admin reset password.
- `PATCH /api/v1/admin/universities/:universityId/status` — Toggle status (`ACTIVE` / `SUSPENDED`).
- `GET /api/v1/admin/universities/requests` — Review pending onboarding access requests.
- `GET /api/v1/admin/universities/requests/:requestId` — View access request details.
- `POST /api/v1/admin/universities/requests/:requestId/approve` — Approve request and auto-provision credentials.
- `POST /api/v1/admin/universities/requests/:requestId/reject` — Reject request with documented reason.

---

## 13. Module 10: Real-Time Socket.IO Messaging Engine

Connect via Socket.IO client:
```javascript
import { io } from "socket.io-client";

const socket = io("https://mbbs-backend-2-production.up.railway.app", {
  auth: {
    token: "<JWT_ACCESS_TOKEN>"
  },
  transports: ["websocket", "polling"]
});
```

### 13.1 Client Emit Events (Client -> Server)

| Event Name | Payload Format | Description |
|---|---|---|
| `join_conversation` | `conversation_id` or `{ "conversation_id": "..." }` | Join room for real-time messages |
| `leave_conversation` | `conversation_id` or `{ "conversation_id": "..." }` | Leave conversation room |
| `send_message` | `{ "conversation_id": "...", "text": "...", "reply_to": { ... } }` | Send text / emoji / reply message |
| `typing_start` | `conversation_id` or `{ "conversation_id": "..." }` | Broadcast typing indicator |
| `typing_stop` | `conversation_id` or `{ "conversation_id": "..." }` | Broadcast typing stopped |
| `edit_message` | `{ "message_id": "...", "text": "Updated content" }` | Real-time edit message |
| `delete_message` | `{ "message_id": "..." }` | Real-time soft-delete message |
| `mark_seen` | `conversation_id` or `{ "conversation_id": "..." }` | Mark all unread messages as seen |

### 13.2 Server Broadcast Events (Server -> Client)

| Event Name | Payload | Description |
|---|---|---|
| `receive_message` | `Message` object | New message in active conversation |
| `message_delivered` | `{ message_id, conversation_id, delivered_at }` | Delivery receipt acknowledgment |
| `user_typing` | `{ conversation_id, user_id, user_name, is_typing }` | Typing status of room participants |
| `message_updated` | `Message` object | Updated message content |
| `message_deleted` | `{ message_id, conversation_id, is_deleted: true }` | Message removed notification |
| `conversation_seen` | `{ conversation_id, seen_by_user_id, seen_at }` | Read receipt timestamp |
| `user_status_change` | `{ user_id, is_online: boolean, last_seen_at }` | User connection presence change |

---

---

## 14. Module 11: ISAT Examination & Test Engine

Comprehensive test engine for the **International Student Admissions Test (ISAT)** covering 14,500 questions, 24 topics across Critical Reasoning (CR) and Quantitative Reasoning (QR), 11 previous-year papers, raw scoring, streaks, leaderboards, and Gemini AI mistake reviews.

### 14.1 ISAT Exam Specifications & Raw Scoring
- **Total Questions**: 100 questions (or customized test size, e.g., 20/50).
- **Duration**: 180 minutes (Full test) or ~1.8 min/question.
- **Scoring**: Correct = +1, Incorrect = 0, Unanswered = 0 (No negative marking).
- **Raw Score**: Total Correct Answers.

---

### 14.2 Discovery & Test Configuration Endpoints
- `GET /api/v1/isat/test/sections` — List available ISAT sections (`Critical Reasoning`, `Quantitative Reasoning`).
- `GET /api/v1/isat/test/topics` — List all 24 dynamic topics (with optional `?section=CRITICAL_REASONING` filter).
- `GET /api/v1/isat/test/filters` — Available test options, difficulties, and question counts.
- `GET /api/v1/isat/test/questions?page=1&limit=20` — Browse questions (correct answers masked).
- `GET /api/v1/isat/tests/builtin` — List built-in mock tests and practice blueprints.
- `POST /api/v1/isat/test/custom/save` — Validate and create custom practice configuration:
```json
{
  "name": "ISAT Critical Reasoning Practice",
  "sections": ["Critical Reasoning"],
  "topicIds": [2001, 2002],
  "questionCount": 20,
  "difficulty": "Medium",
  "durationMinutes": 36
}
```

---

### 14.3 Test Session Lifecycle & Submission
- `POST /api/v1/isat/test/start` — Start timed test session (fixes question snapshot with masked answers):
```json
{
  "testType": "CUSTOM_TEST",
  "topicIds": [2017, 2018],
  "questionCount": 20,
  "difficulty": "MIXED"
}
```
- `GET /api/v1/isat/test/sessions/:sessionId` — Fetch active session state and live timer.
- `PATCH /api/v1/isat/test/sessions/:sessionId` — Autosave question response & flag state:
```json
{
  "questionId": 20001,
  "answer": "A",
  "timeSpent": 45,
  "isFlagged": true
}
```
- `POST /api/v1/isat/test/submit` — Submit and compute score:
```json
{
  "sessionId": "ISAT-178628...",
  "answers": [
    { "questionId": 20001, "answer": "A" }
  ]
}
```
- `GET /api/v1/isat/test/sessions/:sessionId/result` — Complete diagnostic score report (Overall, CR breakdown, QR breakdown, Topic breakdown, and Question Review with explanations).
- `GET /api/v1/isat/test/history` — Student attempt history with filters.

---

### 14.4 Previous Year Practice Papers (`isat-previous-year-questions`)
- `GET /api/v1/isat/previous-year-tests` — List all 11 past papers (`ISAT_Year1` to `ISAT_Year11`).
- `GET /api/v1/isat/previous-year-tests/:paperId` — Paper details.
- `POST /api/v1/isat/previous-year-tests/:paperId/start` — Start full 100-question timed practice session.
- `POST /api/v1/isat/previous-year-tests/submit` — Submit and grade previous-year paper.

---

### 14.5 Practice Streaks
- `GET /api/v1/isat/streaks` — Student's current and longest streak.
- `POST /api/v1/isat/streaks/record` — Log daily practice activity: `{ "activityType": "PRACTICE_TEST" }`.

---

### 14.6 Student Dashboard Summary & Learning Report
- `GET /api/v1/student/dashboard/isat-summary` — Real KPI metrics (`totalPracticeTime`, `averageRawScore`, `completedTests`, `currentStreak`, `averageAccuracy`).
- `GET /api/v1/student/dashboard/isat-learning-report` — Full Learning Report table and KPI cards for MBBS.NET frontend.
---

## 15. GAMSAT (Graduate Medical School Admissions Test) APIs

Comprehensive test engine for the **Graduate Medical School Admissions Test (GAMSAT)** covering 20,000 questions, 150 topics across Section I (Written Communication), Section II (Humanities & Social Sciences), and Section III (Biological & Physical Sciences), 7 previous-year style papers, raw scoring, streaks, and student learning reports.

### Base Paths
- Primary: `/api/v1/gamsat` (and `/api/gamsat`)
- Student Dashboard: `/api/v1/student/dashboard` (and `/api/student/dashboard`)

---

### 15.1 Section & Topic Discovery
- `GET /api/v1/gamsat/test/sections` — List 3 canonical GAMSAT sections (`Written Communication`, `Humanities & Social Sciences`, `Biological & Physical Sciences`).
- `GET /api/v1/gamsat/test/topics` — List all 150 topics (filter with `?section=`).
- `GET /api/v1/gamsat/test/filters` — Complete filter metadata for GAMSAT test generation UI.

---

### 15.2 Question Bank Discovery
- `GET /api/v1/gamsat/test/questions` — Paginated browsing with `?section=`, `?topicId=`, `?topicIds=`, `?difficulty=`, `?questionType=`, `?search=`, `?page=`, `?limit=`.

---

### 15.3 Built-in & Custom Tests
- `GET /api/v1/gamsat/test/builtin` (or `/tests/builtin`) — Pre-configured mock and sectional tests.
- `POST /api/v1/gamsat/test/custom/save` — Save custom test configuration.
- `POST /api/v1/gamsat/test/start` — Start timed GAMSAT practice session.
- `GET /api/v1/gamsat/test/sessions/:sessionId` — Active session state and questions.
- `PATCH /api/v1/gamsat/test/sessions/:sessionId` — Autosave progress (answers, flags, time).
- `POST /api/v1/gamsat/test/submit` — Submit test for scoring & evaluation.
- `GET /api/v1/gamsat/test/sessions/:sessionId/result` — Scorecard and 3-section breakdown.
- `GET /api/v1/gamsat/test/history` — Student test attempt history.

---

### 15.4 Previous Year Practice Papers
- `GET /api/v1/gamsat/previous-year-tests` — List all 7 GAMSAT style papers.
- `GET /api/v1/gamsat/previous-year-tests/:paperId` — Paper details.
- `POST /api/v1/gamsat/previous-year-tests/:paperId/start` — Start full 137-question timed practice session (270 mins).
- `POST /api/v1/gamsat/previous-year-tests/submit` — Submit and grade previous-year paper.

---

### 15.5 Practice Streaks
- `GET /api/v1/gamsat/streaks` — Student's current and longest streak.
- `POST /api/v1/gamsat/streaks/record` — Log daily practice activity: `{ "activityType": "PRACTICE_TEST" }`.

---

### 15.6 Student Dashboard Summary & Learning Report
- `GET /api/v1/student/dashboard/gamsat-summary` — Real KPI metrics (`totalPracticeTime`, `averageRawScore`, `completedTests`, `currentStreak`, `averageAccuracy`).
- `GET /api/v1/student/dashboard/gamsat-learning-report` — Full Learning Report table and KPI cards.
---

## 16. MCAT (Medical College Admission Test) APIs

Comprehensive test engine for the **Medical College Admission Test (MCAT)** covering 20,000 questions, 231 topics across Section 1 (Chemical and Physical Foundations), Section 2 (Critical Analysis and Reasoning Skills), Section 3 (Biological and Biochemical Foundations), and Section 4 (Psychological, Social, and Biological Foundations), 10 practice papers, raw scoring, streaks, and student learning reports.

### Base Paths
- Primary: `/api/v1/mcat` (and `/api/mcat`)
- Student Dashboard: `/api/v1/student/dashboard` (and `/api/student/dashboard`)

---

### 16.1 Section & Topic Discovery
- `GET /api/v1/mcat/test/sections` — List 4 canonical MCAT sections (`chem_phys`, `cars`, `bio_biochem`, `psych_soc`).
- `GET /api/v1/mcat/test/topics` — List all 231 topics (filter with `?section=`).
- `GET /api/v1/mcat/test/filters` — Complete filter metadata for MCAT test generation UI.

---

### 16.2 Question Bank Discovery
- `GET /api/v1/mcat/test/questions` — Paginated browsing with `?section=`, `?topicId=`, `?topicIds=`, `?difficulty=`, `?questionType=`, `?search=`, `?page=`, `?limit=`.

---

### 16.3 Built-in & Custom Tests
- `GET /api/v1/mcat/test/builtin` (or `/tests/builtin`) — Pre-configured full mock & sectional tests.
- `POST /api/v1/mcat/test/custom/save` — Save custom test configuration with strict section/topic validation.
- `POST /api/v1/mcat/test/start` — Start timed MCAT practice session.
- `GET /api/v1/mcat/test/sessions/:sessionId` — Active session state and questions.
- `PATCH /api/v1/mcat/test/sessions/:sessionId` — Autosave progress (answers, flags, time).
- `POST /api/v1/mcat/test/submit` — Submit test for scoring & 4-section evaluation.
- `GET /api/v1/mcat/test/sessions/:sessionId/result` — Scorecard and 4-section breakdown.
- `GET /api/v1/mcat/test/history` — Student test attempt history.

---

### 16.4 Practice Papers
- `GET /api/v1/mcat/previous-year-tests` — List all 10 MCAT practice papers (`MCAT_2016` to `MCAT_2025`).
- `GET /api/v1/mcat/previous-year-tests/:paperId` — Paper details.
- `POST /api/v1/mcat/previous-year-tests/:paperId/start` — Start full 233-question timed practice session (375 mins).
- `POST /api/v1/mcat/previous-year-tests/submit` — Submit and grade practice paper.

---

### 16.5 Practice Streaks
- `GET /api/v1/mcat/streaks` — Student's current and longest streak.
- `POST /api/v1/mcat/streaks/record` — Log daily practice activity: `{ "activityType": "PRACTICE_TEST" }`.

---

### 16.6 Student Dashboard Summary & Learning Report
- `GET /api/v1/student/dashboard/mcat-summary` — Real KPI metrics (`totalPracticeTime`, `averageRawScore`, `completedTests`, `currentStreak`, `averageAccuracy`).
- `GET /api/v1/student/dashboard/mcat-learning-report` — Full Learning Report table and 4-section KPI cards.
- `GET /api/v1/student/dashboard/mcat-learning-report/filters` — Filter options for Learning Report UI.

---

## 17. Quick Test Commands (cURL)

### Health Check
```bash
curl -X GET "https://mbbs-backend-2-production.up.railway.app/health"
```

### Destination Countries List
```bash
curl -X GET "https://mbbs-backend-2-production.up.railway.app/api/v1/cse/countries"
```

### ISAT Sections
```bash
curl -X GET "https://mbbs-backend-2-production.up.railway.app/api/v1/isat/test/sections"
```

### ISAT Topics
```bash
curl -X GET "https://mbbs-backend-2-production.up.railway.app/api/v1/isat/test/topics?section=CRITICAL_REASONING"
```

### ISAT Previous Year Papers
```bash
curl -X GET "https://mbbs-backend-2-production.up.railway.app/api/v1/isat/previous-year-tests"
```

### MedGuide AI Query
```bash
curl -X POST "https://mbbs-backend-2-production.up.railway.app/api/v1/chatbot" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Which country offers the best MBBS for Indian students?"}'
```

### Knowledge Base Grounded Query
```bash
curl -X POST "https://mbbs-backend-2-production.up.railway.app/api/v1/knowledge-base/chat" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Tell me about top medical universities in Georgia and their fees."}'
```

