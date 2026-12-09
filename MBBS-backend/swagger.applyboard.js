"use strict";

/**
 * ============================================================================
 * MBBS.NET — APPLYBOARD-INSPIRED STUDY ABROAD OPENAPI 3.0.3 SPECIFICATION
 * ============================================================================
 * Exclusively covers International Medical Education, Medical University Discovery,
 * Course Management, Eligibility Assessment, Recommendations, Applications,
 * Student Profile & Document Vault, University Partner Portal, and Admin CMS.
 *
 * STRICT RULE ENFORCEMENT: Never includes '/cse' in any API endpoint or path.
 * ============================================================================
 */

const tags = [
    {
        name: "Country Management",
        description: "Public and administrative APIs for browsing study destination countries, country-specific questions, universities, and courses."
    },
    {
        name: "University Discovery",
        description: "APIs for searching, filtering, inspecting, and comparing 363+ accredited foreign medical universities."
    },
    {
        name: "Course Management",
        description: "Degree programmes (MBBS, MD, BA/MD), tuition fees, duration, clinical rotations, and admission requirements."
    },
    {
        name: "Student Eligibility Assessment",
        description: "Deterministic assessment engine evaluating student 10+2 PCB marks, NEET qualification, age, and language requirements."
    },
    {
        name: "University Recommendation Engine",
        description: "Multi-parameter matching algorithm ranking universities based on student academic score, budget, and destination preferences."
    },
    {
        name: "Student Profile",
        description: "Student study-abroad dossier, personal info, academic history, NEET scores, preferences, and discoverability toggle."
    },
    {
        name: "University Shortlist",
        description: "Student saved universities, heart/like bookmarking, and personalized shortlist management."
    },
    {
        name: "Application Management",
        description: "End-to-end ApplyBoard-style student application lifecycle, status tracking, and timeline history."
    },
    {
        name: "Document Management",
        description: "Secure student document vault for passport, 10th certificate, 12th PCB marksheet, and NEET scorecards."
    },
    {
        name: "Student Admission Invites",
        description: "Browse, view, accept, or decline direct admission invitations and scholarship offers issued by partner universities."
    },
    {
        name: "University Partner Portal",
        description: "Accredited foreign medical university portal: partner auth, dashboard KPIs, candidate discovery, and offer issuing."
    },
    {
        name: "Admin Portal (Study Abroad)",
        description: "Platform superadmin suite for Country/University/Course CRUD, bulk CSV ingest, partner account provisioning, and access request reviews."
    },
    {
        name: "Expert Callback Leads",
        description: "Public one-click phone number callback lead capture for study abroad counseling."
    }
];

const schemas = {
    ApiSuccessEnvelope: {
        type: "object",
        properties: {
            status: { type: "string", example: "success" },
            message: { type: "string", example: "Operation completed successfully" },
            data: { type: "object" }
        }
    },
    PaginationMeta: {
        type: "object",
        properties: {
            page: { type: "integer", example: 1 },
            limit: { type: "integer", example: 20 },
            total: { type: "integer", example: 363 },
            totalPages: { type: "integer", example: 19 }
        }
    },
    Country: {
        type: "object",
        properties: {
            _id: { type: "string", example: "34cca4614372e01dfbf821b3" },
            name: { type: "string", example: "Australia" },
            slug: { type: "string", example: "australia" },
            country_code: { type: "string", example: "AU" },
            currency: { type: "string", example: "AUD" },
            status: { type: "string", enum: ["ACTIVE", "INACTIVE"], example: "ACTIVE" },
            display_order: { type: "integer", example: 1 },
            university_count: { type: "integer", example: 5 }
        }
    },
    University: {
        type: "object",
        properties: {
            _id: { type: "string", example: "cab1e03de4f53a7394c693f6" },
            country_id: { type: "string", example: "34cca4614372e01dfbf821b3" },
            name: { type: "string", example: "Adelaide University" },
            short_name: { type: "string", example: "Adelaide University" },
            type: { type: "string", enum: ["PUBLIC", "PRIVATE"], example: "PUBLIC" },
            established_year: { type: "integer", example: 2024 },
            locations: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        state: { type: "string", example: "South Australia" },
                        cities: { type: "array", items: { type: "string" }, example: ["Adelaide"] }
                    }
                }
            },
            official_website: { type: "string", example: "https://adelaideuni.edu.au" },
            ranking: {
                type: "object",
                properties: {
                    organization: { type: "string", example: "QS" },
                    rank: { type: "integer", nullable: true, example: 89 },
                    year: { type: "integer", example: 2026 }
                }
            },
            is_wdoms_approved: { type: "boolean", example: true },
            is_nmc_compliant: { type: "boolean", example: true },
            status: { type: "string", example: "ACTIVE" }
        }
    },
    Course: {
        type: "object",
        properties: {
            _id: { type: "string", example: "190cde275a00666881895947" },
            university_id: { type: "string", example: "e682ee6907189d89a2ba4f2d" },
            country_id: { type: "string", example: "34cca4614372e01dfbf821b3" },
            program_name: { type: "string", example: "Bachelor of Arts / Doctor of Medicine" },
            short_name: { type: "string", example: "BA/MD" },
            degree: { type: "string", example: "MD" },
            duration: {
                type: "object",
                properties: {
                    value: { type: "number", example: 6 },
                    unit: { type: "string", example: "YEARS" }
                }
            },
            study_mode: { type: "string", example: "FULL_TIME" },
            language: { type: "string", example: "ENGLISH" },
            intakes: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        name: { type: "string", example: "September" },
                        month: { type: "integer", example: 9 }
                    }
                }
            },
            tuition_fee_per_year_usd: { type: "number", example: 4500 }
        }
    },
    EligibilityAssessRequest: {
        type: "object",
        required: ["country_id", "answers"],
        properties: {
            country_id: { type: "string", example: "34cca4614372e01dfbf821b3" },
            answers: {
                type: "object",
                required: ["pcb_percentage", "neet_score"],
                properties: {
                    pcb_percentage: { type: "number", example: 68 },
                    neet_score: { type: "number", example: 340 },
                    budget_usd: { type: "number", example: 5000 },
                    preferred_language: { type: "string", example: "English" },
                    preferred_intake: { type: "string", example: "September 2026" }
                }
            },
            student_info: {
                type: "object",
                properties: {
                    name: { type: "string", example: "Ajay Suresh" },
                    email: { type: "string", example: "student@example.com" },
                    phone: { type: "string", example: "+919876543210" }
                }
            }
        }
    },
    RecommendationResultItem: {
        type: "object",
        properties: {
            university_id: { type: "string", example: "cab1e03de4f53a7394c693f6" },
            rank: { type: "integer", example: 1 },
            match_score: { type: "number", example: 94 },
            is_eligible: { type: "boolean", example: true },
            eligibility_status: { type: "string", enum: ["ELIGIBLE", "CONDITIONALLY_ELIGIBLE", "NOT_ELIGIBLE"], example: "ELIGIBLE" },
            match_reasons: {
                type: "array",
                items: { type: "string" },
                example: ["Meets 10+2 PCB eligibility cutoff (68% vs min 50%).", "NEET qualified (340 marks).", "Budget matches annual tuition."]
            },
            total_package_usd: { type: "number", example: 28000 }
        }
    },
    ShortlistPayload: {
        type: "object",
        required: ["university_id"],
        properties: {
            university_id: { type: "string", example: "cab1e03de4f53a7394c693f6" },
            session_id: { type: "string", example: "REC-1786010082821-C30884" },
            notes: { type: "string", example: "First choice for September 2026 intake" }
        }
    },
    ApplicationCreatePayload: {
        type: "object",
        required: ["university_id", "course_id"],
        properties: {
            university_id: { type: "string", example: "cab1e03de4f53a7394c693f6" },
            course_id: { type: "string", example: "190cde275a00666881895947" },
            country_id: { type: "string", example: "34cca4614372e01dfbf821b3" },
            intake: {
                type: "object",
                required: ["name", "year"],
                properties: {
                    name: { type: "string", example: "September" },
                    year: { type: "integer", example: 2026 }
                }
            },
            counselor_notes: { type: "string", example: "Student requested hostel accommodation" }
        }
    },
    ApplicationResponse: {
        type: "object",
        properties: {
            _id: { type: "string", example: "64f1e03de4f53a7394c693f6" },
            application_number: { type: "string", example: "APP-MK8Z4F" },
            student_id: { type: "string", example: "STU17862900" },
            university_id: { type: "string", example: "cab1e03de4f53a7394c693f6" },
            course_id: { type: "string", example: "190cde275a00666881895947" },
            status: {
                type: "string",
                enum: [
                    "DRAFT", "DOCUMENTS_PENDING", "READY_FOR_REVIEW", "SUBMITTED",
                    "UNDER_REVIEW", "ADDITIONAL_INFO_REQUIRED", "OFFER_RECEIVED",
                    "ACCEPTED", "REJECTED", "WITHDRAWN"
                ],
                example: "SUBMITTED"
            },
            status_history: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        status: { type: "string", example: "SUBMITTED" },
                        changed_by: { type: "string", example: "STUDENT" },
                        remarks: { type: "string", example: "Application submitted with documents" },
                        timestamp: { type: "string", format: "date-time" }
                    }
                }
            },
            createdAt: { type: "string", format: "date-time" }
        }
    },
    ExpertLeadPayload: {
        type: "object",
        required: ["phone"],
        properties: {
            phone: { type: "string", example: "9876543210" },
            country_code: { type: "string", default: "+91", example: "+91" },
            source: { type: "string", default: "landing-expert-callback-banner", example: "landing-expert-callback-banner" },
            notes: { type: "string", example: "Interested in MBBS in Russia or Georgia" }
        }
    },
    UniversityLoginPayload: {
        type: "object",
        required: ["email", "password"],
        properties: {
            email: { type: "string", format: "email", example: "admissions@tsmu.edu" },
            password: { type: "string", format: "password", example: "SecurePassword123!" }
        }
    },
    PartnerOfferPayload: {
        type: "object",
        required: ["studentId"],
        properties: {
            studentId: { type: "string", example: "STU17862900" },
            templateId: { type: "string", example: "TPL_SEPT2026_01" },
            programName: { type: "string", example: "Doctor of Medicine (MD)" },
            intake: { type: "string", example: "September 2026" },
            financials: {
                type: "object",
                properties: {
                    tuitionAnnual: { type: "number", example: 4500 },
                    tuitionTotal: { type: "number", example: 27000 },
                    currency: { type: "string", example: "USD" },
                    scholarshipPercentage: { type: "number", example: 10 },
                    scholarshipAmount: { type: "number", example: 450 }
                }
            },
            conditions: {
                type: "array",
                items: { type: "string" },
                example: ["Submit Apostilled 12th PCB Marksheet upon arrival", "Valid Passport with min 2 years validity"]
            }
        }
    }
};

const paths = {
    // ========================================================================
    // 1. MODULE A — COUNTRY MANAGEMENT
    // ========================================================================
    "/api/v1/countries": {
        get: {
            tags: ["Country Management"],
            summary: "List all active MBBS destination countries",
            description: "Returns all supported foreign study destinations with university counts, currency, and flags.",
            parameters: [
                { name: "search", in: "query", schema: { type: "string" }, description: "Filter by country name or country code (e.g., 'Russia', 'AU')" },
                { name: "status", in: "query", schema: { type: "string", enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" } }
            ],
            responses: {
                200: {
                    description: "List of active destination countries",
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    status: { type: "string", example: "success" },
                                    count: { type: "integer", example: 50 },
                                    data: { type: "array", items: { $ref: "#/components/schemas/Country" } }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    "/api/v1/countries/{countryId}": {
        get: {
            tags: ["Country Management"],
            summary: "Get destination country details",
            description: "Fetches complete destination profile by MongoDB ID or country URL slug (e.g., 'russia', 'georgia').",
            parameters: [
                { name: "countryId", in: "path", required: true, schema: { type: "string" }, description: "Country MongoDB ID or URL slug" }
            ],
            responses: {
                200: { description: "Country details retrieved successfully" },
                404: { description: "Country not found" }
            }
        }
    },
    "/api/v1/countries/{countryId}/questions": {
        get: {
            tags: ["Country Management", "Student Eligibility Assessment"],
            summary: "Load country-specific eligibility questions",
            description: "Retrieves dynamic questionnaire questions configured for a specific destination country.",
            parameters: [
                { name: "countryId", in: "path", required: true, schema: { type: "string" }, description: "Target country ID or slug" }
            ],
            responses: {
                200: { description: "Country questions retrieved successfully" }
            }
        }
    },
    "/api/v1/countries/{countryId}/universities": {
        get: {
            tags: ["Country Management", "University Discovery"],
            summary: "List medical universities in a destination country",
            description: "Fetches all accredited medical universities operating in the specified destination country.",
            parameters: [
                { name: "countryId", in: "path", required: true, schema: { type: "string" } },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: { description: "Country universities retrieved successfully" }
            }
        }
    },
    "/api/v1/countries/{countryId}/courses": {
        get: {
            tags: ["Country Management", "Course Management"],
            summary: "List primary medical degree courses in a destination country",
            description: "Fetches all degree programmes, durations, and fee packages offered across universities in the target country.",
            parameters: [
                { name: "countryId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Country courses retrieved successfully" }
            }
        }
    },

    // ========================================================================
    // 2. MODULE B — UNIVERSITY DISCOVERY
    // ========================================================================
    "/api/v1/universities": {
        get: {
            tags: ["University Discovery"],
            summary: "Browse & filter international medical universities",
            description: "Retrieves paginated universities with country, fee, ranking, duration, and language filters.",
            parameters: [
                { name: "search", in: "query", schema: { type: "string" }, description: "Full-text search on university name or city" },
                { name: "country_id", in: "query", schema: { type: "string" }, description: "Filter by destination country ID" },
                { name: "type", in: "query", schema: { type: "string", enum: ["PUBLIC", "PRIVATE"] } },
                { name: "max_tuition_usd", in: "query", schema: { type: "number" }, description: "Maximum annual tuition fee in USD" },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: {
                    description: "Paginated universities list",
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    status: { type: "string", example: "success" },
                                    pagination: { $ref: "#/components/schemas/PaginationMeta" },
                                    data: { type: "array", items: { $ref: "#/components/schemas/University" } }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    "/api/v1/universities/{universityId}": {
        get: {
            tags: ["University Discovery"],
            summary: "Get complete medical university dossier",
            description: "Returns campus info, official website, WDOMS/NMC recognition status, courses, and fee structure.",
            parameters: [
                { name: "universityId", in: "path", required: true, schema: { type: "string" }, description: "University ID or URL slug" }
            ],
            responses: {
                200: { description: "University profile and course details retrieved successfully" },
                404: { description: "University not found" }
            }
        }
    },
    "/api/v1/universities/search": {
        get: {
            tags: ["University Discovery"],
            summary: "Fast auto-complete university search",
            description: "High-performance text search for header auto-suggest and dropdown pickers.",
            parameters: [
                { name: "q", in: "query", required: true, schema: { type: "string" }, description: "Search query" }
            ],
            responses: {
                200: { description: "Matching university suggestion list" }
            }
        }
    },
    "/api/v1/universities/{universityId}/courses": {
        get: {
            tags: ["University Discovery", "Course Management"],
            summary: "List courses offered by a university",
            parameters: [
                { name: "universityId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "University courses retrieved successfully" }
            }
        }
    },
    "/api/v1/universities/{universityId}/requirements": {
        get: {
            tags: ["University Discovery", "Course Management"],
            summary: "Get admission requirements for a university",
            parameters: [
                { name: "universityId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Admission requirements retrieved successfully" }
            }
        }
    },
    "/api/v1/universities/{universityId}/sources": {
        get: {
            tags: ["University Discovery"],
            summary: "Get verified regulatory and official sources for a university",
            description: "Lists official government ministry, WDOMS, and QS ranking verification URLs supporting this institution.",
            parameters: [
                { name: "universityId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Verified sources retrieved successfully" }
            }
        }
    },
    "/api/v1/universities/compare": {
        post: {
            tags: ["University Discovery"],
            summary: "Compare 2 to 4 universities side-by-side",
            description: "Generates a structured comparison matrix across tuition fees, duration, recognition, clinical training, and hostel costs.",
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["university_ids"],
                            properties: {
                                university_ids: {
                                    type: "array",
                                    items: { type: "string" },
                                    minItems: 2,
                                    maxItems: 4,
                                    example: ["cab1e03de4f53a7394c693f6", "ba6e699543f257cd0049413c"]
                                }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Comparison matrix generated successfully" },
                400: { description: "Provide between 2 and 4 university IDs to compare" }
            }
        }
    },

    // ========================================================================
    // 3. MODULE C — COURSE MANAGEMENT
    // ========================================================================
    "/api/v1/courses": {
        get: {
            tags: ["Course Management"],
            summary: "List all degree courses with requirements",
            parameters: [
                { name: "degree", in: "query", schema: { type: "string", enum: ["MBBS", "MD", "BA_MD"] } },
                { name: "language", in: "query", schema: { type: "string", enum: ["ENGLISH", "BILINGUAL"] } },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: { description: "Courses list retrieved successfully" }
            }
        }
    },
    "/api/v1/courses/{courseId}": {
        get: {
            tags: ["Course Management"],
            summary: "Get course details by ID",
            parameters: [
                { name: "courseId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Course profile retrieved successfully" }
            }
        }
    },
    "/api/v1/courses/{courseId}/requirements": {
        get: {
            tags: ["Course Management"],
            summary: "Get specific admission criteria for a course",
            description: "Fetches Class 12 PCB cutoffs, NEET mandates, English proficiency minimums, and selection criteria.",
            parameters: [
                { name: "courseId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Requirements retrieved successfully" }
            }
        }
    },
    "/api/v1/courses/{courseId}/fees": {
        get: {
            tags: ["Course Management"],
            summary: "Get fee breakdown for a course",
            description: "Annual tuition, hostel accommodation, medical insurance, and estimated total package.",
            parameters: [
                { name: "courseId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Fee schedule retrieved successfully" }
            }
        }
    },
    "/api/v1/courses/{courseId}/intakes": {
        get: {
            tags: ["Course Management"],
            summary: "Get upcoming admission intakes for a course",
            parameters: [
                { name: "courseId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Intake list retrieved successfully" }
            }
        }
    },

    // ========================================================================
    // 4. MODULE D — STUDENT ELIGIBILITY ASSESSMENT
    // ========================================================================
    "/api/v1/eligibility/questions": {
        get: {
            tags: ["Student Eligibility Assessment"],
            summary: "Get global eligibility questionnaire questions",
            description: "Retrieves standard questions covering Class 12 PCB marks, NEET qualification, and study preferences.",
            responses: {
                200: { description: "Global questions retrieved successfully" }
            }
        }
    },
    "/api/v1/eligibility/questions/{countryId}": {
        get: {
            tags: ["Student Eligibility Assessment"],
            summary: "Get country-specific dynamic questions",
            parameters: [
                { name: "countryId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Country questions retrieved successfully" }
            }
        }
    },
    "/api/v1/eligibility/assess": {
        post: {
            tags: ["Student Eligibility Assessment", "University Recommendation Engine"],
            summary: "Assess student eligibility & calculate recommendations",
            description: "Evaluates academic scores against deterministic admission rules and returns ranked universities.",
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/EligibilityAssessRequest" }
                    }
                }
            },
            responses: {
                201: {
                    description: "Assessment completed; recommendations generated",
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    status: { type: "string", example: "success" },
                                    message: { type: "string", example: "Recommendations generated" },
                                    data: {
                                        type: "object",
                                        properties: {
                                            session_id: { type: "string", example: "REC-1786010082821-C30884" },
                                            total_matches_count: { type: "integer", example: 363 },
                                            results: {
                                                type: "array",
                                                items: { $ref: "#/components/schemas/RecommendationResultItem" }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    "/api/v1/eligibility/sessions/{sessionId}": {
        get: {
            tags: ["Student Eligibility Assessment"],
            summary: "Get eligibility assessment session by ID",
            parameters: [
                { name: "sessionId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Session retrieved successfully" }
            }
        }
    },

    // ========================================================================
    // 5. MODULE E — UNIVERSITY RECOMMENDATION ENGINE
    // ========================================================================
    "/api/v1/recommendations/generate": {
        post: {
            tags: ["University Recommendation Engine"],
            summary: "Generate personalized recommendations session",
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/EligibilityAssessRequest" }
                    }
                }
            },
            responses: {
                201: { description: "Recommendation session created successfully" }
            }
        }
    },
    "/api/v1/recommendations/{recommendationId}": {
        get: {
            tags: ["University Recommendation Engine"],
            summary: "Retrieve recommendation session results",
            parameters: [
                { name: "recommendationId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Session results retrieved successfully" }
            }
        }
    },
    "/api/v1/recommendations/history": {
        get: {
            tags: ["University Recommendation Engine"],
            summary: "Get student recommendation search history",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "User recommendation history retrieved successfully" }
            }
        }
    },

    // ========================================================================
    // 6. MODULE F — STUDENT PROFILE
    // ========================================================================
    "/api/v1/student/profile": {
        get: {
            tags: ["Student Profile"],
            summary: "Get authenticated student admissions profile",
            description: "Retrieves complete student admissions dossier (personal, academic 10th/12th, NEET, preferences, documents).",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Profile retrieved successfully" },
                401: { description: "Unauthorized; bearer token required" }
            }
        },
        put: {
            tags: ["Student Profile"],
            summary: "Update student admissions profile",
            description: "Updates personal details, Class 10/12 PCB marks, NEET scores, or study abroad preferences.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                personal: { type: "object" },
                                academic: { type: "object" },
                                entranceExams: { type: "array", items: { type: "object" } },
                                preferences: { type: "object" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Profile updated successfully" }
            }
        }
    },
    "/api/v1/student/profile/visibility": {
        patch: {
            tags: ["Student Profile"],
            summary: "Toggle university discoverability status",
            description: "Allows student to activate or pause visibility to accredited foreign medical universities.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["discoverable"],
                            properties: {
                                discoverable: { type: "boolean", example: true }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Discoverability status updated successfully" }
            }
        }
    },
    "/api/v1/student/dashboard": {
        get: {
            tags: ["Student Profile"],
            summary: "Get student study abroad dashboard metrics",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Dashboard metrics fetched successfully" }
            }
        }
    },

    // ========================================================================
    // 7. MODULE G — UNIVERSITY SHORTLIST
    // ========================================================================
    "/api/v1/shortlists": {
        get: {
            tags: ["University Shortlist"],
            summary: "Get student saved/shortlisted universities",
            description: "Retrieves all universities bookmarked by the authenticated student.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Shortlisted universities retrieved successfully" }
            }
        },
        post: {
            tags: ["University Shortlist"],
            summary: "Save a university to student shortlist",
            description: "Bookmarks a medical university to the student's saved shortlist with optional notes.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ShortlistPayload" }
                    }
                }
            },
            responses: {
                201: { description: "University added to shortlist successfully" },
                409: { description: "University already in shortlist" }
            }
        }
    },
    "/api/v1/shortlists/{universityId}": {
        delete: {
            tags: ["University Shortlist"],
            summary: "Remove university from student shortlist",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "universityId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "University removed from shortlist" }
            }
        }
    },

    // ========================================================================
    // 8. MODULE H — APPLICATION MANAGEMENT
    // ========================================================================
    "/api/v1/applications": {
        post: {
            tags: ["Application Management"],
            summary: "Create direct university application",
            description: "Initiates a student application for a specific medical university course and intake.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ApplicationCreatePayload" }
                    }
                }
            },
            responses: {
                201: {
                    description: "Application initiated successfully",
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    status: { type: "string", example: "success" },
                                    data: { $ref: "#/components/schemas/ApplicationResponse" }
                                }
                            }
                        }
                    }
                }
            }
        },
        get: {
            tags: ["Application Management"],
            summary: "List student applications",
            description: "Lists all applications submitted or drafted by the authenticated student.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "status", in: "query", schema: { type: "string" } },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 10 } }
            ],
            responses: {
                200: { description: "Applications retrieved successfully" }
            }
        }
    },
    "/api/v1/applications/{applicationId}": {
        get: {
            tags: ["Application Management"],
            summary: "Get application details",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Application details retrieved successfully" },
                404: { description: "Application not found" }
            }
        },
        put: {
            tags: ["Application Management"],
            summary: "Update application draft",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { type: "object" }
                    }
                }
            },
            responses: {
                200: { description: "Application updated successfully" }
            }
        }
    },
    "/api/v1/applications/{applicationId}/submit": {
        post: {
            tags: ["Application Management"],
            summary: "Submit application for university review",
            description: "Locks application draft, transitions status to SUBMITTED, and alerts the university admissions office.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Application submitted successfully" }
            }
        }
    },
    "/api/v1/applications/{applicationId}/status": {
        get: {
            tags: ["Application Management"],
            summary: "Track application status history",
            description: "Returns step-by-step audit timeline from DRAFT to SUBMITTED, UNDER_REVIEW, OFFER_RECEIVED, and ENROLLED.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Status timeline retrieved successfully" }
            }
        }
    },

    // ========================================================================
    // 9. MODULE I — DOCUMENT MANAGEMENT
    // ========================================================================
    "/api/v1/documents/types": {
        get: {
            tags: ["Document Management"],
            summary: "Get supported document checklist types",
            description: "Lists mandatory documents (Passport, 10th Certificate, 12th PCB Marksheet, NEET Scorecard).",
            responses: {
                200: { description: "Document types list retrieved successfully" }
            }
        }
    },
    "/api/v1/student/profile/documents": {
        post: {
            tags: ["Document Management", "Student Profile"],
            summary: "Upload student document to vault",
            description: "Uploads a student document (Max 10MB: PDF, PNG, JPG, WEBP) to Cloudinary storage.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "multipart/form-data": {
                        schema: {
                            type: "object",
                            required: ["documentType", "file"],
                            properties: {
                                documentType: { type: "string", enum: ["passport", "tenthCertificate", "twelfthMarksheet", "neetScorecard"] },
                                file: { type: "string", format: "binary" }
                            }
                        }
                    }
                }
            },
            responses: {
                201: { description: "Document uploaded successfully" },
                400: { description: "Invalid file format or file size exceeded" }
            }
        }
    },
    "/api/v1/student/profile/documents/{type}": {
        delete: {
            tags: ["Document Management", "Student Profile"],
            summary: "Delete document from student vault",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "type", in: "path", required: true, schema: { type: "string" }, description: "Document key (e.g., 'twelfthMarksheet')" }
            ],
            responses: {
                200: { description: "Document deleted successfully" }
            }
        }
    },
    "/api/v1/student/profile/photo": {
        post: {
            tags: ["Document Management", "Student Profile"],
            summary: "Upload student profile avatar photo",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "multipart/form-data": {
                        schema: {
                            type: "object",
                            required: ["photo"],
                            properties: {
                                photo: { type: "string", format: "binary" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Profile photo updated successfully" }
            }
        }
    },

    // ========================================================================
    // 10. MODULE J — STUDENT ADMISSION INVITES & OFFERS
    // ========================================================================
    "/api/v1/student/invites/summary": {
        get: {
            tags: ["Student Admission Invites"],
            summary: "Get summary counters for student admission invites",
            description: "Returns total, pending, viewed, accepted, declined, and expired invite counts.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Summary counts retrieved successfully" }
            }
        }
    },
    "/api/v1/student/invites": {
        get: {
            tags: ["Student Admission Invites"],
            summary: "List all admission offers received by student",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "status", in: "query", schema: { type: "string", enum: ["ALL", "PENDING", "ACCEPTED", "DECLINED"] } },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 10 } }
            ],
            responses: {
                200: { description: "Offers retrieved successfully" }
            }
        }
    },
    "/api/v1/student/invites/{inviteId}": {
        get: {
            tags: ["Student Admission Invites"],
            summary: "Get offer details & admission conditions",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "inviteId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Offer details retrieved successfully" }
            }
        }
    },
    "/api/v1/student/invites/{inviteId}/accept": {
        post: {
            tags: ["Student Admission Invites"],
            summary: "Accept university admission offer",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "inviteId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                studentRemarks: { type: "string", example: "Accepted! Preparing apostilled documents." }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Offer accepted successfully" }
            }
        }
    },
    "/api/v1/student/invites/{inviteId}/decline": {
        post: {
            tags: ["Student Admission Invites"],
            summary: "Decline university admission offer",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "inviteId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["reason"],
                            properties: {
                                reason: { type: "string", example: "Tuition fee exceeds current budget" },
                                notes: { type: "string" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Offer declined" }
            }
        }
    },

    // ========================================================================
    // 11. MODULE K — UNIVERSITY PARTNER PORTAL
    // ========================================================================
    "/api/v1/university/auth/login": {
        post: {
            tags: ["University Partner Portal"],
            summary: "University partner portal sign in",
            description: "Authenticates institutional partner using scrypt password hashing and issues organization JWT token.",
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/UniversityLoginPayload" }
                    }
                }
            },
            responses: {
                200: { description: "Authenticated successfully; returns JWT token" },
                401: { description: "Invalid email or password" }
            }
        }
    },
    "/api/v1/partner/dashboard": {
        get: {
            tags: ["University Partner Portal"],
            summary: "Get university partner dashboard KPIs",
            description: "Live metrics for discoverable candidate students, invitations sent, and acceptance conversion rates.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Dashboard metrics retrieved successfully" }
            }
        }
    },
    "/api/v1/partner/students": {
        get: {
            tags: ["University Partner Portal"],
            summary: "Search candidate student pool",
            description: "Browse verified student profiles who have enabled discoverability, with PCB % and NEET filters.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "minPcb", in: "query", schema: { type: "number" } },
                { name: "neetQualified", in: "query", schema: { type: "boolean" } },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: { description: "Candidate pool retrieved successfully" }
            }
        }
    },
    "/api/v1/partner/students/{studentId}": {
        get: {
            tags: ["University Partner Portal"],
            summary: "Inspect candidate student profile & academic dossier",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "studentId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Student dossier retrieved successfully" }
            }
        }
    },
    "/api/v1/partner/offers": {
        post: {
            tags: ["University Partner Portal"],
            summary: "Issue direct admission offer to candidate student",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/PartnerOfferPayload" }
                    }
                }
            },
            responses: {
                201: { description: "Offer issued successfully" }
            }
        }
    },
    "/api/v1/partner/templates": {
        get: {
            tags: ["University Partner Portal"],
            summary: "List reusable admission offer templates",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Templates retrieved successfully" }
            }
        },
        post: {
            tags: ["University Partner Portal"],
            summary: "Create reusable admission offer template",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["title", "programName", "annualFee"],
                            properties: {
                                title: { type: "string", example: "September 2026 MD Standard Offer" },
                                programName: { type: "string", example: "Doctor of Medicine (MD)" },
                                annualFee: { type: "number", example: 4500 },
                                scholarshipPercentage: { type: "number", example: 10 }
                            }
                        }
                    }
                }
            },
            responses: {
                201: { description: "Template created successfully" }
            }
        }
    },
    "/api/v1/partner/profile": {
        get: {
            tags: ["University Partner Portal"],
            summary: "Get institutional profile & campus photos",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Institutional profile retrieved successfully" }
            }
        },
        put: {
            tags: ["University Partner Portal"],
            summary: "Update institutional profile & public details",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { type: "object" }
                    }
                }
            },
            responses: {
                200: { description: "Institutional profile updated successfully" }
            }
        }
    },

    // ========================================================================
    // 12. MODULE L — ADMIN PORTAL (STUDY ABROAD & CSE MANAGEMENT)
    // ========================================================================
    "/api/v1/admin/dashboard": {
        get: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Superadmin master platform telemetry & metrics",
            security: [{ adminBearerAuth: [] }],
            responses: {
                200: { description: "Master metrics fetched successfully" }
            }
        }
    },
    "/api/v1/admin/countries": {
        get: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - List destination countries",
            security: [{ adminBearerAuth: [] }],
            responses: {
                200: { description: "Countries list retrieved" }
            }
        },
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Create destination country document",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["country_code", "name"],
                            properties: {
                                country_code: { type: "string", example: "DE" },
                                name: { type: "string", example: "Germany" },
                                currency: { type: "string", example: "EUR" }
                            }
                        }
                    }
                }
            },
            responses: {
                201: { description: "Country created successfully" }
            }
        }
    },
    "/api/v1/admin/countries/bulk": {
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Bulk Import Countries (JSON Array or CSV)",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                items: { type: "array", items: { type: "object" } },
                                csv_data: { type: "string" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Countries bulk imported successfully" }
            }
        }
    },
    "/api/v1/admin/universities": {
        get: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - List medical universities with pagination",
            security: [{ adminBearerAuth: [] }],
            responses: {
                200: { description: "Universities list retrieved" }
            }
        },
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Create university document",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["name", "country_id"],
                            properties: {
                                name: { type: "string", example: "Kazan State Medical University" },
                                country_id: { type: "string", example: "34cca4614372e01dfbf821b3" }
                            }
                        }
                    }
                }
            },
            responses: {
                201: { description: "University created successfully" }
            }
        }
    },
    "/api/v1/admin/universities/bulk": {
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Bulk Import Universities (JSON Array or CSV)",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                items: { type: "array", items: { type: "object" } },
                                csv_data: { type: "string" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Universities bulk imported successfully" }
            }
        }
    },
    "/api/v1/admin/courses": {
        get: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - List medical courses with requirements",
            security: [{ adminBearerAuth: [] }],
            responses: {
                200: { description: "Courses retrieved successfully" }
            }
        },
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Create course document",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["program_name", "university_id"],
                            properties: {
                                program_name: { type: "string", example: "Doctor of Medicine (MD)" },
                                university_id: { type: "string" }
                            }
                        }
                    }
                }
            },
            responses: {
                201: { description: "Course created successfully" }
            }
        }
    },
    "/api/v1/admin/courses/bulk": {
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Bulk Import Courses (JSON Array or CSV)",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                items: { type: "array", items: { type: "object" } },
                                csv_data: { type: "string" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Courses bulk imported successfully" }
            }
        }
    },
    "/api/v1/admin/questions": {
        get: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - List eligibility questions",
            security: [{ adminBearerAuth: [] }],
            responses: {
                200: { description: "Questions retrieved successfully" }
            }
        },
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Create eligibility question",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["question_key", "question"],
                            properties: {
                                question_key: { type: "string", example: "pcb_percentage" },
                                question: { type: "string", example: "What is your Class 12 PCB aggregate?" }
                            }
                        }
                    }
                }
            },
            responses: {
                201: { description: "Question created successfully" }
            }
        }
    },
    "/api/v1/admin/questions/bulk": {
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Bulk Import Questions (JSON Array or CSV)",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                items: { type: "array", items: { type: "object" } },
                                csv_data: { type: "string" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Questions bulk imported successfully" }
            }
        }
    },
    "/api/v1/admin/expert-leads": {
        get: {
            tags: ["Admin Portal (Study Abroad)", "Expert Callback Leads"],
            summary: "Admin - List student callback requests with filters",
            security: [{ adminBearerAuth: [] }],
            parameters: [
                { name: "status", in: "query", schema: { type: "string", enum: ["pending", "contacted", "in_progress", "closed", "converted", "junk"] } },
                { name: "search", in: "query", schema: { type: "string" }, description: "Filter by phone number" },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: { description: "Expert callback leads list retrieved" }
            }
        }
    },
    "/api/v1/admin/expert-leads/{id}": {
        patch: {
            tags: ["Admin Portal (Study Abroad)", "Expert Callback Leads"],
            summary: "Admin - Update student callback lead status & counseling notes",
            security: [{ adminBearerAuth: [] }],
            parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                status: { type: "string", enum: ["contacted", "in_progress", "closed", "converted", "junk"], example: "contacted" },
                                notes: { type: "string", example: "Called student; interested in MBBS in Russia, PCB 68%." }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Lead updated successfully" }
            }
        }
    },
    "/api/v1/admin/universities/access-requests": {
        get: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Review pending partner registration requests",
            security: [{ adminBearerAuth: [] }],
            responses: {
                200: { description: "Access requests retrieved successfully" }
            }
        }
    },
    "/api/v1/admin/universities/access-requests/{id}/approve": {
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Approve university partner registration & provision credentials",
            security: [{ adminBearerAuth: [] }],
            parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["initialPassword"],
                            properties: {
                                initialPassword: { type: "string", example: "TempPassword123!" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Partner approved and provisioned successfully" }
            }
        }
    },
    "/api/v1/admin/universities/access-requests/{id}/reject": {
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Reject university registration request",
            security: [{ adminBearerAuth: [] }],
            parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                reason: { type: "string", example: "Unable to verify institutional domain" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Request rejected" }
            }
        }
    },
    "/api/v1/admin/universities/provision": {
        post: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Directly provision new university partner login",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["name", "email", "password", "organizationId"],
                            properties: {
                                organizationId: { type: "string", example: "ORG_TSMU_001" },
                                name: { type: "string", example: "Tbilisi State Medical University" },
                                email: { type: "string", format: "email", example: "admissions@tsmu.edu" },
                                password: { type: "string", format: "password", example: "SecurePass123!" },
                                country: { type: "string", example: "Georgia" },
                                city: { type: "string", example: "Tbilisi" }
                            }
                        }
                    }
                }
            },
            responses: {
                201: { description: "University partner provisioned successfully" }
            }
        }
    },
    "/api/v1/admin/universities/accounts": {
        get: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - List provisioned university partner accounts",
            security: [{ adminBearerAuth: [] }],
            responses: {
                200: { description: "Accounts retrieved successfully" }
            }
        }
    },
    "/api/v1/admin/universities/status": {
        patch: {
            tags: ["Admin Portal (Study Abroad)"],
            summary: "Admin - Toggle university portal access status",
            security: [{ adminBearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["organizationId", "status"],
                            properties: {
                                organizationId: { type: "string" },
                                status: { type: "string", enum: ["ACTIVE", "SUSPENDED"] }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Portal status updated successfully" }
            }
        }
    },

    // ========================================================================
    // 13. MODULE M — EXPERT CALLBACK LEADS
    // ========================================================================
    "/api/v1/expert-leads": {
        post: {
            tags: ["Expert Callback Leads"],
            summary: "Submit student callback phone request (One-Click Banner)",
            description: "Captures student phone number directly from landing banner into MongoDB CSE.expert_leads.",
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ExpertLeadPayload" }
                    }
                }
            },
            responses: {
                201: {
                    description: "Callback lead captured successfully",
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    status: { type: "string", example: "success" },
                                    message: { type: "string", example: "Expert callback request submitted successfully." },
                                    data: {
                                        type: "object",
                                        properties: {
                                            id: { type: "string", example: "6aed9444cf6844106b131d25" },
                                            phone: { type: "string", example: "9876543210" },
                                            full_phone: { type: "string", example: "+91 9876543210" },
                                            status: { type: "string", example: "pending" },
                                            created_at: { type: "string", format: "date-time" }
                                        }
                                    }
                                }
                            }
                        }
                    }
                },
                400: { description: "Valid 10-digit mobile number is required" }
            }
        }
    }
};

module.exports = {
    tags,
    schemas,
    paths
};

