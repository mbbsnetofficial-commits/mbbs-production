# MBBS UI to API Mapping Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Target:** Exhaustive Angular Frontend Screen to Backend API Mapping  
**Date:** November 2026  
**Status:** Complete  

---

## 1. Complete UI-to-API Mapping Matrix

This table maps every user interface screen, form, user interaction, button, table, and workflow in `mbbs-front-end` and `Admin-MBBS` directly to its clean backend API endpoint (strictly omitting `/cse` from all URLs).

| # | UI Screen / View | UI Action / Trigger | Method | API Endpoint | Request Body / Params | Response Data Envelope | Role / Permission | Reused vs New |
|---|---|---|:---:|---|---|---|:---:|:---:|
| **1** | Landing / 3D Globe | Load destination markers on init | `GET` | `/api/v1/countries` | `?status=ACTIVE` | `{ status, count, data: Country[] }` | Public | Reused (Cleaned) |
| **2** | Landing / 3D Globe | Filter universities by keyword | `GET` | `/api/v1/universities` | `?search=Kazan&limit=20` | `{ status, total, data: University[] }` | Public | Reused (Cleaned) |
| **3** | Landing / 3D Globe | Open university details drawer | `GET` | `/api/v1/universities/:id` | Path `:id` (Slug or ObjectId) | `{ status, data: UniversityWithCourses }` | Public | Reused (Cleaned) |
| **4** | Landing Hero Banner | Request Free Expert Callback | `POST` | `/api/v1/expert-leads` | `{ phone, country_code, source }` | `{ status: "success", data: ExpertLead }`| Public | Reused (Cleaned) |
| **5** | Study Destination (`/study-in-:slug`) | Load country hero & facts | `GET` | `/api/v1/countries/:id` | Path `:id` (Slug or ID) | `{ status, data: CountryDetails }` | Public | Reused (Cleaned) |
| **6** | Study Destination (`/study-in-:slug`) | Load country medical colleges | `GET` | `/api/v1/countries/:id/universities` | Path `:id`, `?page=1&limit=50` | `{ status, total, data: University[] }` | Public | Reused (Cleaned) |
| **7** | Study Destination (`/study-in-:slug`) | Load country degree courses & fees | `GET` | `/api/v1/countries/:id/courses` | Path `:id` | `{ status, data: CourseWithRequirements[] }` | Public | Reused (Cleaned) |
| **8** | Study Destination (`/study-in-:slug`) | Open dynamic eligibility modal | `GET` | `/api/v1/countries/:id/questions` | Path `:id` | `{ status, data: CountryQuestion[] }` | Public | Reused (Cleaned) |
| **9** | Eligibility Questionnaire | Load general eligibility questions | `GET` | `/api/v1/eligibility/questions` | None | `{ status, data: Question[] }` | Public | Reused (Cleaned) |
| **10** | Eligibility Questionnaire | Submit answers & run scoring | `POST` | `/api/v1/recommendations/generate` | `{ country_id, answers, student_info }`| `{ status, session_id, data: RankedResults }` | Optional Auth | Reused (Cleaned) |
| **11** | Recommendations View | Re-load saved recommendation session| `GET` | `/api/v1/recommendations/:sessionId`| Path `:sessionId` | `{ status, session: RecommendationSession }` | Optional Auth | Reused (Cleaned) |
| **12** | University Card | Click "Shortlist / Heart" button | `POST` | `/api/v1/shortlists` | `{ university_id, notes, session_id }` | `{ status: "success", data: SavedRecord }` | Student / Guest | Reused (Cleaned) |
| **13** | Student Portal Header | Load student saved shortlists | `GET` | `/api/v1/shortlists` | None (reads token / session) | `{ status, count, data: ShortlistedUni[] }` | Student Auth | Reused (Cleaned) |
| **14** | Student Shortlist Drawer | Remove university from shortlist | `DELETE`| `/api/v1/shortlists/:universityId`| Path `:universityId` | `{ status: "success", message: "Removed" }`| Student Auth | New |
| **15** | University Comparison | Compare 2 to 4 universities side-by-side | `POST` | `/api/v1/universities/compare` | `{ university_ids: string[] }` | `{ status, data: ComparisonTable }` | Public | New |
| **16** | Student Profile (`/dynamic/profile`) | Load personal, academic, exams | `GET` | `/api/v1/student/profile` | None (reads Bearer JWT) | `{ success: true, data: StudentProfile }` | Student Auth | Reused |
| **17** | Student Profile (`/dynamic/profile`) | Update personal information form | `PUT` | `/api/v1/student/profile` | `{ personal: { ... } }` | `{ success: true, data: StudentProfile }` | Student Auth | Reused |
| **18** | Student Profile (`/dynamic/profile`) | Update 10th & 12th PCB marks form | `PUT` | `/api/v1/student/profile` | `{ academic: { ... } }` | `{ success: true, data: StudentProfile }` | Student Auth | Reused |
| **19** | Student Profile (`/dynamic/profile`) | Update NEET exam score & rank | `PUT` | `/api/v1/student/profile` | `{ entranceExams: [ ... ] }` | `{ success: true, data: StudentProfile }` | Student Auth | Reused |
| **20** | Student Profile (`/dynamic/profile`) | Update preferred countries & budget | `PUT` | `/api/v1/student/profile` | `{ preferences: { ... } }` | `{ success: true, data: StudentProfile }` | Student Auth | Reused |
| **21** | Student Profile (`/dynamic/profile`) | Toggle university discoverability | `PATCH`| `/api/v1/student/profile/visibility` | `{ discoverable: boolean }` | `{ success: true, data: { discoverable } }`| Student Auth | Reused |
| **22** | Student Profile (`/dynamic/profile`) | Upload document (Passport, PCB Marksheet) | `POST` | `/api/v1/student/profile/documents` | `FormData (documentType, file)` | `{ success: true, data: StudentDocument }` | Student Auth | Reused |
| **23** | Student Profile (`/dynamic/profile`) | Delete / Replace document | `DELETE`| `/api/v1/student/profile/documents/:type`| Path `:type` (e.g. `twelfthMarksheet`)| `{ success: true, message: "Deleted" }` | Student Auth | Reused |
| **24** | Student Profile (`/dynamic/profile`) | Upload profile avatar photo | `POST` | `/api/v1/student/profile/photo` | `FormData (photo)` | `{ success: true, data: { photoUrl } }` | Student Auth | Reused |
| **25** | Student Invites (`/dynamic/invites`) | Load summary metrics counters | `GET` | `/api/v1/student/invites/summary` | None | `{ success: true, data: SummaryCounts }` | Student Auth | Reused |
| **26** | Student Invites (`/dynamic/invites`) | Load received admission offers | `GET` | `/api/v1/student/invites` | `?status=ALL&page=1&limit=10` | `{ success: true, total, data: Invite[] }` | Student Auth | Reused |
| **27** | Invite Details Modal | Load complete admission letter & conditions | `GET` | `/api/v1/student/invites/:id` | Path `:id` | `{ success: true, data: InviteDetail }` | Student Auth | Reused |
| **28** | Invite Details Modal | Student clicks "Accept Offer" | `POST` | `/api/v1/student/invites/:id/accept` | `{ studentRemarks }` | `{ success: true, data: UpdatedInvite }` | Student Auth | Reused |
| **29** | Invite Details Modal | Student clicks "Decline Offer" | `POST` | `/api/v1/student/invites/:id/decline` | `{ reason: DeclineReason, notes }` | `{ success: true, data: UpdatedInvite }` | Student Auth | Reused |
| **30** | Direct Application Flow | Student applies directly to university | `POST` | `/api/v1/applications` | `{ university_id, course_id, intake }` | `{ success: true, data: Application }` | Student Auth | New |
| **31** | Direct Application Flow | Student checks application status history | `GET` | `/api/v1/applications/:id/status` | Path `:id` | `{ success: true, history: StatusStep[] }` | Student Auth | New |
| **32** | University Portal (`/university/login`)| University admissions sign in | `POST` | `/api/v1/university/auth/login` | `{ email, password }` | `{ success: true, token, user }` | Public | Reused |
| **33** | University Portal (`/university/dashboard`)| Load partner dashboard KPIs | `GET` | `/api/v1/university/dashboard/summary`| None (reads Partner JWT) | `{ success: true, data: DashboardMetrics }` | University Auth | Reused |
| **34** | University Portal (`/university/students`) | Search candidate student pool | `GET` | `/api/v1/university/students` | `?minPcb=60&neet=true&page=1` | `{ success: true, total, data: Candidate[] }` | University Auth | Reused |
| **35** | University Portal (`/university/students/:id`) | Review student candidate dossier | `GET` | `/api/v1/university/students/:id` | Path `:id` | `{ success: true, data: CandidateProfile }` | University Auth | Reused |
| **36** | University Candidate Drawer | Issue direct admission offer | `POST` | `/api/v1/university/invites` | `{ studentId, templateId, scholarship }` | `{ success: true, data: CreatedOffer }` | University Auth | Reused |
| **37** | University Templates | Load reusable offer templates | `GET` | `/api/v1/university/templates` | None | `{ success: true, data: OfferTemplate[] }` | University Auth | Reused |
| **38** | University Templates | Create new reusable offer template | `POST` | `/api/v1/university/templates` | `{ programName, annualFee, scholarship }`| `{ success: true, data: OfferTemplate }` | University Auth | Reused |
| **39** | University Profile | Load institutional profile & photos | `GET` | `/api/v1/university/profile` | None | `{ success: true, data: OrgProfile }` | University Auth | Reused |
| **40** | University Profile | Update institutional profile & photos | `PUT` | `/api/v1/university/profile` | `{ description, website, campusPhotos }` | `{ success: true, data: OrgProfile }` | University Auth | Reused |
| **41** | Admin CSE (`Admin-MBBS`) | List countries with pagination | `GET` | `/api/v1/admin/countries` | `?page=1&limit=50&search=Aus` | `{ status, total, data: Country[] }` | Admin Auth | Reused (Cleaned) |
| **42** | Admin CSE (`Admin-MBBS`) | Create single country document | `POST` | `/api/v1/admin/countries` | `{ country_code, name, currency }` | `{ status: "success", data: Country }` | Admin Auth | Reused (Cleaned) |
| **43** | Admin CSE (`Admin-MBBS`) | Bulk import countries via CSV | `POST` | `/api/v1/admin/countries/bulk` | `FormData (csv_file)` or `{ items }` | `{ status, count: 50, message }` | Admin Auth | Reused (Cleaned) |
| **44** | Admin CSE (`Admin-MBBS`) | List medical universities | `GET` | `/api/v1/admin/universities` | `?country_id=...&page=1&limit=50` | `{ status, total, data: University[] }` | Admin Auth | Reused (Cleaned) |
| **45** | Admin CSE (`Admin-MBBS`) | Create single university document | `POST` | `/api/v1/admin/universities` | `{ name, country_id, website, rank }` | `{ status: "success", data: University }`| Admin Auth | Reused (Cleaned) |
| **46** | Admin CSE (`Admin-MBBS`) | Bulk import universities via CSV | `POST` | `/api/v1/admin/universities/bulk` | `FormData (csv_file)` or `{ items }` | `{ status, count: 363, message }` | Admin Auth | Reused (Cleaned) |
| **47** | Admin CSE (`Admin-MBBS`) | List degree courses | `GET` | `/api/v1/admin/courses` | `?university_id=...&page=1` | `{ status, total, data: Course[] }` | Admin Auth | Reused (Cleaned) |
| **48** | Admin CSE (`Admin-MBBS`) | Create single course document | `POST` | `/api/v1/admin/courses` | `{ program_name, university_id, fees }`| `{ status: "success", data: Course }` | Admin Auth | Reused (Cleaned) |
| **49** | Admin CSE (`Admin-MBBS`) | Bulk import courses via CSV | `POST` | `/api/v1/admin/courses/bulk` | `FormData (csv_file)` or `{ items }` | `{ status, count: 374, message }` | Admin Auth | Reused (Cleaned) |
| **50** | Admin CSE (`Admin-MBBS`) | List dynamic eligibility questions | `GET` | `/api/v1/admin/questions` | `?country_id=...` | `{ status, total, data: Question[] }` | Admin Auth | Reused (Cleaned) |
| **51** | Admin CSE (`Admin-MBBS`) | Create dynamic eligibility question | `POST` | `/api/v1/admin/questions` | `{ question_key, question, validation }` | `{ status: "success", data: Question }` | Admin Auth | Reused (Cleaned) |
| **52** | Admin CSE (`Admin-MBBS`) | Bulk import questions via CSV | `POST` | `/api/v1/admin/questions/bulk` | `FormData (csv_file)` or `{ items }` | `{ status, count: 483, message }` | Admin Auth | Reused (Cleaned) |
| **53** | Admin Expert Leads | List real-time callback leads | `GET` | `/api/v1/admin/expert-leads` | `?status=pending&page=1&limit=20` | `{ status, total, data: ExpertLead[] }` | Admin Auth | Reused (Cleaned) |
| **54** | Admin Expert Leads | Update lead status & counseling notes | `PATCH`| `/api/v1/admin/expert-leads/:id` | `{ status: "contacted", notes }` | `{ status: "success", data: ExpertLead }`| Admin Auth | Reused (Cleaned) |
| **55** | Admin Universities | List partner registration requests | `GET` | `/api/v1/admin/universities/access-requests`| `?status=PENDING&page=1` | `{ success: true, data: AccessRequest[] }`| Admin Auth | Reused |
| **56** | Admin Universities | Approve university registration | `POST` | `/api/v1/admin/universities/access-requests/:id/approve` | `{ initialPassword, code }` | `{ success: true, data: ProvisionedUni }` | Admin Auth | Reused |
| **57** | Admin Universities | Reject university registration | `POST` | `/api/v1/admin/universities/access-requests/:id/reject` | `{ reason: string }` | `{ success: true, message: "Rejected" }` | Admin Auth | Reused |
| **58** | Admin Universities | Manually provision partner login | `POST` | `/api/v1/admin/universities/provision` | `{ name, email, password, orgId }` | `{ success: true, data: ProvisionedUni }` | Admin Auth | Reused |
| **59** | Admin Universities | Toggle partner portal status | `PATCH`| `/api/v1/admin/universities/status` | `{ organizationId, status: "SUSPENDED" }`| `{ success: true, message: "Updated" }` | Admin Auth | Reused |

