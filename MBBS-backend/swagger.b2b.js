"use strict";

const tags = [
    {
        name: "B2B Agency Management",
        description: "Education consultancy & agency registration, business profile, KYC document upload, team roles, and dashboard summary."
    },
    {
        name: "B2B University Partnerships",
        description: "Official university representation agreements, validity start/end dates, supported intakes, proof upload, and admin verification."
    },
    {
        name: "Agency Counsellor Management",
        description: "Counsellor creation, active caseload tracking, performance metrics, and student portfolio reassignment."
    },
    {
        name: "Agency Student Lead Management",
        description: "Student lead registration, academic profile, NEET scores, target preferences, student consent, and session counseling notes."
    },
    {
        name: "Agency B2B Collaborations",
        description: "Bilateral agency-to-agency student application partnerships, commercial share negotiations, terms agreements, and active processing without student ownership transfer."
    },
    {
        name: "Agency Application Lifecycle & Checklist",
        description: "End-to-end university application management, mandatory MBBS document verification checklists, internal audits, and university submission."
    },
    {
        name: "Application Communications & Comments",
        description: "Threaded communication comments on applications with scoped visibility (internal agency, collaboration partner, or student visible)."
    },
    {
        name: "B2B University Partner Discovery",
        description: "Search and discover verified university partner agencies across countries, institutions, programs, and intakes."
    },
    {
        name: "B2B Application Offers & Admissions",
        description: "Conditional/unconditional offer issuance, condition fulfillment, student offer acceptance/rejection, deposit payments, and admission confirmation."
    }
];

const schemas = {
    AgencyRegisterRequest: {
        type: "object",
        required: ["legal_business_name", "brand_name", "country", "city", "primary_contact", "password"],
        properties: {
            legal_business_name: {
                type: "string",
                example: "Apex Global Medical Education Pvt Ltd",
                description: "Full registered legal company entity name"
            },
            brand_name: {
                type: "string",
                example: "Apex MedEd",
                description: "Trading brand or commercial agency name"
            },
            registration_number: {
                type: "string",
                example: "U80904DL2026PTC123456",
                description: "Official government business registration / incorporation number"
            },
            tax_id: {
                type: "string",
                example: "GSTIN07AAAAA0000A1Z5",
                description: "Tax identification or GST / VAT number"
            },
            country: {
                type: "string",
                example: "India",
                description: "Country of legal establishment"
            },
            city: {
                type: "string",
                example: "New Delhi",
                description: "City of principal business office"
            },
            address: {
                type: "string",
                example: "Plot 14, Connaught Place, New Delhi 110001",
                description: "Physical office address"
            },
            website: {
                type: "string",
                example: "https://apexmeded.com",
                description: "Official agency website"
            },
            primary_contact: {
                type: "object",
                required: ["name", "email", "phone"],
                properties: {
                    name: { type: "string", example: "Rajesh Sharma" },
                    email: { type: "string", format: "email", example: "director@apexmeded.com" },
                    phone: { type: "string", example: "+919876543210" },
                    designation: { type: "string", example: "Managing Director / Owner" }
                }
            },
            password: {
                type: "string",
                format: "password",
                minLength: 8,
                example: "SecureAgencyPass@2026",
                description: "Owner account master login password (min 8 characters)"
            }
        }
    },
    AgencyLoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
            email: {
                type: "string",
                format: "email",
                example: "director@apexmeded.com",
                description: "Registered team member or owner email"
            },
            password: {
                type: "string",
                format: "password",
                example: "SecureAgencyPass@2026",
                description: "Member login password"
            },
            agency_id: {
                type: "string",
                example: "AGY_MW68ZR1Z_001CE6",
                description: "Optional specific agency identifier if email belongs to multiple workspaces"
            }
        }
    },
    AgencyProfileUpdateRequest: {
        type: "object",
        properties: {
            brand_name: { type: "string", example: "Apex MedEd Global" },
            website: { type: "string", example: "https://www.apex-meded-global.com" },
            address: { type: "string", example: "Tower B, Level 8, DLF Cyber City, Gurugram" },
            city: { type: "string", example: "Gurugram" },
            logo_url: { type: "string", example: "https://res.cloudinary.com/mbbs/apex-logo.png" },
            primary_contact: {
                type: "object",
                properties: {
                    phone: { type: "string", example: "+919876543299" },
                    designation: { type: "string", example: "Chief Executive Officer" }
                }
            }
        }
    },
    AgencyKycDocumentRequest: {
        type: "object",
        required: ["document_type", "title", "file_url"],
        properties: {
            document_type: {
                type: "string",
                enum: [
                    "BUSINESS_LICENSE",
                    "CERTIFICATE_OF_INCORPORATION",
                    "TAX_REGISTRATION",
                    "DIRECTOR_ID",
                    "ACCREDITATION_CERTIFICATE",
                    "OTHER"
                ],
                example: "CERTIFICATE_OF_INCORPORATION",
                description: "Standard regulatory KYC document category"
            },
            title: {
                type: "string",
                example: "Certificate of Incorporation - Ministry of Corporate Affairs",
                description: "Document display title"
            },
            file_url: {
                type: "string",
                format: "uri",
                example: "https://storage.googleapis.com/mbbs-verifications/apex-coi-2026.pdf",
                description: "Uploaded document URL"
            },
            file_name: { type: "string", example: "apex-coi-2026.pdf" },
            file_size_bytes: { type: "integer", example: 524288 },
            mime_type: { type: "string", example: "application/pdf" }
        }
    },
    AgencyTeamMemberRequest: {
        type: "object",
        required: ["full_name", "email", "password", "role"],
        properties: {
            full_name: { type: "string", example: "Anita Verma" },
            email: { type: "string", format: "email", example: "anita.counselor@apexmeded.com" },
            password: { type: "string", format: "password", example: "CounselorPass@2026" },
            phone: { type: "string", example: "+919876543299" },
            designation: { type: "string", example: "Senior Admissions Counselor" },
            role: {
                type: "string",
                enum: ["AGENCY_ADMIN", "AGENCY_COUNSELOR", "AGENCY_PROCESSOR"],
                example: "AGENCY_COUNSELOR",
                description: "Team role determining operational permissions"
            },
            permissions: {
                type: "array",
                items: { type: "string" },
                example: ["STUDENT_READ", "COLLABORATION_DRAFT"]
            }
        }
    },
    PartnershipRegisterRequest: {
        type: "object",
        required: ["university_id", "partnership_type", "validity_start_date", "validity_end_date"],
        properties: {
            university_id: {
                type: "string",
                example: "09bdf4dd9e6d2872e83618a9",
                description: "MongoDB _id or slug of the foreign university from CSE.universities"
            },
            campus: { type: "string", example: "Main Campus" },
            course_id: { type: "string", example: "54a0f9bd77ee8ba0fea43ca1", description: "Optional course reference from CSE.courses" },
            partnership_type: {
                type: "string",
                enum: ["DIRECT_REPRESENTATIVE", "REGIONAL_OFFICE", "SUPER_AGENT", "AUTHORIZED_PARTNER"],
                example: "AUTHORIZED_PARTNER"
            },
            validity_start_date: {
                type: "string",
                format: "date",
                example: "2026-01-01",
                description: "Agreement start date"
            },
            validity_end_date: {
                type: "string",
                format: "date",
                example: "2027-12-31",
                description: "Agreement expiration date"
            },
            supported_intakes: {
                type: "array",
                items: { type: "string" },
                example: ["September 2026", "March 2027", "September 2027"]
            },
            application_availability: {
                type: "object",
                properties: {
                    is_available: { type: "boolean", default: true },
                    turnaround_days: { type: "integer", example: 5 },
                    processing_fee_usd: { type: "number", example: 0 },
                    service_notes: { type: "string", example: "Direct admissions liaison with international office" }
                }
            }
        }
    },
    PartnershipDocumentRequest: {
        type: "object",
        required: ["title", "document_type", "file_url"],
        properties: {
            title: { type: "string", example: "Official University Representation Authorization 2026-2027" },
            document_type: {
                type: "string",
                enum: ["AUTHORIZATION_LETTER", "REPRESENTATION_AGREEMENT", "MOU", "CERTIFICATE_OF_APPOINTMENT", "OTHER"],
                example: "AUTHORIZATION_LETTER"
            },
            file_url: { type: "string", format: "uri", example: "https://storage.googleapis.com/mbbs-verifications/auth-letter-curtin.pdf" },
            file_name: { type: "string", example: "auth-letter-curtin.pdf" }
        }
    },
    CounsellorCreateRequest: {
        type: "object",
        required: ["email", "password", "full_name"],
        properties: {
            email: { type: "string", format: "email", example: "ananya.counsellor@edurecruit.com" },
            password: { type: "string", format: "password", example: "SecurePass123!" },
            full_name: { type: "string", example: "Ananya Sharma" },
            phone: { type: "string", example: "+919876543210" },
            designation: { type: "string", example: "Senior Admissions Counsellor" }
        }
    },
    CounsellorReassignRequest: {
        type: "object",
        required: ["toCounsellorId"],
        properties: {
            fromCounsellorId: { type: "string", example: "6af1abc7de30663b92e0cf9c", description: "Source counsellor ID (optional: if omitted, reassigns specified leadIds)" },
            toCounsellorId: { type: "string", example: "6af1abc7de30663b92e0cf9d", description: "Target active counsellor ID in the same agency" },
            leadIds: { type: "array", items: { type: "string" }, example: ["LED_C8698318"], description: "Optional list of specific lead IDs to transfer" }
        }
    },
    StudentLeadRegisterRequest: {
        type: "object",
        required: ["first_name", "last_name", "email", "phone"],
        properties: {
            first_name: { type: "string", example: "Pooja" },
            last_name: { type: "string", example: "Patel" },
            email: { type: "string", format: "email", example: "pooja.patel@gmail.com" },
            phone: { type: "string", example: "+919876543210" },
            country_code: { type: "string", example: "+91" },
            date_of_birth: { type: "string", format: "date", example: "2005-04-12" },
            gender: { type: "string", enum: ["male", "female", "other"], example: "female" },
            nationality: { type: "string", example: "Indian" },
            passport_number: { type: "string", example: "Z1234567" },
            assigned_counsellor_id: { type: "string", example: "6af1abc7de30663b92e0cf9c", description: "Optional counsellor ID (auto-assigned to authenticated counsellor)" },
            academic_profile: {
                type: "object",
                properties: {
                    tenth_percentage: { type: "number", example: 88.5 },
                    twelfth_pcb_percentage: { type: "number", example: 82.0 },
                    neet_status: { type: "string", enum: ["QUALIFIED", "NOT_QUALIFIED", "APPEARING", "NOT_APPEARED"], example: "QUALIFIED" },
                    neet_score: { type: "number", example: 540 },
                    neet_year: { type: "integer", example: 2025 }
                }
            },
            target_preferences: {
                type: "object",
                properties: {
                    preferred_countries: { type: "array", items: { type: "string" }, example: ["Australia", "Georgia", "Russia"] },
                    preferred_intake: { type: "string", example: "September 2026" },
                    max_budget_usd: { type: "number", example: 15000 }
                }
            }
        }
    },
    StudentLeadNoteRequest: {
        type: "object",
        required: ["note"],
        properties: {
            note: { type: "string", example: "Student confirmed preference for English medium 6-year MBBS with clinical rotations." }
        }
    },
    CollaborationCreateRequest: {
        type: "object",
        required: ["processing_agency_id", "student_lead_id", "partnership_id", "university_id", "intake"],
        properties: {
            processing_agency_id: { type: "string", example: "AGY_MW96QHEM_08386A", description: "Agency B (Verified University Partner ID)" },
            student_lead_id: { type: "string", example: "LED_DA6AE84B", description: "Student lead owned by Agency A" },
            partnership_id: { type: "string", example: "PRT_55B6A81F", description: "Agency B verified university representation agreement ID" },
            university_id: { type: "string", example: "09bdf4dd9e6d2872e83618a9", description: "Foreign medical university ID" },
            university_name: { type: "string", example: "Curtin University" },
            course_name: { type: "string", example: "Bachelor of Medicine, Bachelor of Surgery (MBBS)" },
            intake: { type: "string", example: "September 2026" },
            application_scope: {
                type: "object",
                properties: {
                    responsibilities_source_agency: { type: "array", items: { type: "string" }, example: ["Student counseling", "Document collection", "Visa documentation support"] },
                    responsibilities_processing_agency: { type: "array", items: { type: "string" }, example: ["Direct university liaison", "Application submission", "Securing offer letter & fee invoice"] },
                    special_instructions: { type: "string", example: "Student has qualified NEET with 550 score and requested fast-track processing." }
                }
            },
            commercial_terms: {
                type: "object",
                properties: {
                    total_expected_commission_usd: { type: "number", example: 3000 },
                    source_agency_share_percentage: { type: "number", example: 60, description: "Share % for Lead Owning Agency (Agency A)" },
                    processing_agency_share_percentage: { type: "number", example: 40, description: "Share % for University Partner Agency (Agency B)" },
                    service_fee_usd: { type: "number", example: 0 },
                    payment_milestone: { type: "string", enum: ["ON_OFFER", "ON_VISA", "ON_ENROLMENT", "ON_COMMISSION_RECEIVED"], example: "ON_ENROLMENT" }
                }
            }
        }
    },
    CollaborationCounterOfferRequest: {
        type: "object",
        required: ["source_agency_share_percentage", "processing_agency_share_percentage"],
        properties: {
            source_agency_share_percentage: { type: "number", example: 50 },
            processing_agency_share_percentage: { type: "number", example: 50 },
            service_fee_usd: { type: "number", example: 0 },
            notes: { type: "string", example: "Requesting 50/50 split due to direct university liaison expedited service." }
        }
    },
    CollaborationRejectRequest: {
        type: "object",
        required: ["reason"],
        properties: {
            reason: { type: "string", example: "University quota full for September 2026 intake." }
        }
    },
    CollaborationCancelRequest: {
        type: "object",
        properties: {
            reason: { type: "string", example: "Student decided to apply to domestic counselling." }
        }
    },
    ApplicationCreateRequest: {
        type: "object",
        required: ["student_lead_id", "university_id", "intake"],
        properties: {
            student_lead_id: { type: "string", example: "LED_86726BC6", description: "Owned student lead ID" },
            university_id: { type: "string", example: "09bdf4dd9e6d2872e83618a9", description: "Target university ID" },
            intake: { type: "string", example: "September 2026" },
            course_name: { type: "string", example: "Bachelor of Medicine, Bachelor of Surgery (MBBS)" },
            degree_type: { type: "string", example: "MBBS" },
            annual_tuition_fee_usd: { type: "number", example: 45000 },
            collaboration_id: { type: "string", example: "COL_A6FAEBD7", description: "Optional active collaboration agreement ID" }
        }
    },
    ApplicationDocumentUploadRequest: {
        type: "object",
        required: ["document_type", "file_url"],
        properties: {
            document_type: {
                type: "string",
                enum: ["PASSPORT", "10TH_MARKSHEET", "12TH_PCB_MARKSHEET", "NEET_SCORECARD", "BIRTH_CERTIFICATE", "MEDICAL_FITNESS_CERTIFICATE", "PASSPORT_SIZE_PHOTO", "POLICE_CLEARANCE", "BANK_STATEMENT", "OTHER"],
                example: "PASSPORT"
            },
            file_url: { type: "string", format: "uri", example: "https://docs.mbbs.net/passport_rahul.pdf" },
            file_name: { type: "string", example: "passport_rahul.pdf" }
        }
    },
    ApplicationDocumentVerifyRequest: {
        type: "object",
        required: ["document_type", "verification_status"],
        properties: {
            document_type: { type: "string", example: "PASSPORT" },
            verification_status: { type: "string", enum: ["verified", "rejected"], example: "verified" },
            rejection_reason: { type: "string", example: "Passport expires within 6 months. Minimum 2 years required." }
        }
    },
    ApplicationSubmitRequest: {
        type: "object",
        properties: {
            submission_reference: { type: "string", example: "CURTIN_APP_2026_0982" },
            remarks: { type: "string", example: "Official dossier submitted via Curtin International Portal." }
        }
    },
    ApplicationStatusUpdateRequest: {
        type: "object",
        required: ["new_status"],
        properties: {
            new_status: {
                type: "string",
                enum: [
                    "university_acknowledged",
                    "under_university_review",
                    "additional_information_required",
                    "conditional_offer",
                    "offer_received",
                    "offer_accepted",
                    "payment_pending",
                    "payment_completed",
                    "admission_confirmed",
                    "rejected",
                    "withdrawn",
                    "cancelled"
                ],
                example: "offer_received"
            },
            remarks: { type: "string", example: "Official admission offer issued by university board." }
        }
    },
    ApplicationCommentCreateRequest: {
        type: "object",
        required: ["content"],
        properties: {
            content: { type: "string", example: "Student's apostilled 12th mark sheet verified with state board." },
            visibility: {
                type: "string",
                enum: ["internal", "collaboration", "student_visible"],
                default: "collaboration",
                example: "collaboration"
            }
        }
    },
    CollaborationCompleteRequest: {
        type: "object",
        properties: {
            resolution_notes: { type: "string", example: "Student successfully enrolled and fee invoice confirmed." },
            final_outcome: { type: "string", enum: ["enrolled", "withdrawn", "rejected"], example: "enrolled" }
        }
    },
    OfferIssueRequest: {
        type: "object",
        required: ["application_id", "offer_type"],
        properties: {
            application_id: { type: "string", example: "APP_7CD6BE63", description: "Application ID to issue the offer for" },
            offer_type: { type: "string", enum: ["conditional", "unconditional"], example: "conditional" },
            academic_conditions: {
                type: "array",
                items: {
                    type: "object",
                    required: ["title"],
                    properties: {
                        condition_code: { type: "string", example: "CND_1" },
                        title: { type: "string", example: "Apostilled 12th PCB Marksheet" },
                        description: { type: "string", example: "Original apostilled certificate must be submitted before registration" },
                        mandatory: { type: "boolean", example: true },
                        deadline: { type: "string", format: "date", example: "2026-08-15" }
                    }
                }
            },
            financials: {
                type: "object",
                properties: {
                    annual_tuition_fee: { type: "number", example: 45000 },
                    deposit_amount: { type: "number", example: 5000 },
                    currency: { type: "string", example: "USD" },
                    deposit_deadline: { type: "string", format: "date", example: "2026-07-31" }
                }
            },
            offer_letter: {
                type: "object",
                required: ["file_url"],
                properties: {
                    file_url: { type: "string", example: "https://docs.mbbs.net/offers/offer_app_01.pdf" },
                    expiry_date: { type: "string", format: "date", example: "2026-08-31" }
                }
            },
            program_details: {
                type: "object",
                properties: {
                    program_name: { type: "string", example: "Bachelor of Medicine, Bachelor of Surgery (MBBS)" },
                    intake: { type: "string", example: "September 2026" },
                    start_date: { type: "string", format: "date", example: "2026-09-15" }
                }
            },
            notes: { type: "string", example: "Direct university offer issued with scholarship eligibility." }
        }
    },
    OfferConditionUpdateRequest: {
        type: "object",
        required: ["condition_code", "status"],
        properties: {
            condition_code: { type: "string", example: "CND_1" },
            status: { type: "string", enum: ["pending", "submitted", "fulfilled", "waived", "rejected"], example: "fulfilled" },
            fulfillment_notes: { type: "string", example: "Apostille verified by overseas admissions board." },
            proof_document_url: { type: "string", example: "https://docs.mbbs.net/conditions/apostille_proof.pdf" }
        }
    },
    OfferAcceptRequest: {
        type: "object",
        properties: {
            notes: { type: "string", example: "Student accepted conditional offer and signed declaration." },
            signed_acceptance_document_url: { type: "string", example: "https://docs.mbbs.net/acceptance/signed_acceptance.pdf" }
        }
    },
    OfferRejectRequest: {
        type: "object",
        required: ["rejection_reason"],
        properties: {
            rejection_reason: { type: "string", example: "Student opted for alternative medical university in Georgia." },
            notes: { type: "string", example: "Declined Curtin offer by student choice." }
        }
    },
    OfferDepositPaymentRequest: {
        type: "object",
        required: ["payment_reference", "amount_paid"],
        properties: {
            payment_reference: { type: "string", example: "SWIFT-2026-088921" },
            amount_paid: { type: "number", example: 5000 },
            payment_method: { type: "string", example: "wire_transfer" },
            payment_receipt_url: { type: "string", example: "https://docs.mbbs.net/receipts/swift_wire.pdf" }
        }
    },
    OfferAdmissionConfirmRequest: {
        type: "object",
        required: ["enrollment_number"],
        properties: {
            enrollment_number: { type: "string", example: "ENR-2026-MED-098" },
            visa_letter_url: { type: "string", example: "https://docs.mbbs.net/visa/curtin_visa_letter.pdf" },
            notes: { type: "string", example: "Official acceptance and CAS/Visa authorization letter issued." }
        }
    }
};

const paths = {
    // ==========================================
    // MODULE 1: AGENCY MANAGEMENT ENDPOINTS
    // ==========================================
    "/api/v1/agencies/register": {
        post: {
            tags: ["B2B Agency Management"],
            summary: "Register new education consultancy agency",
            description: "Creates an agency profile with initial pending_verification status and provisions the owner account with role AGENCY_OWNER.",
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/AgencyRegisterRequest" } } }
            },
            responses: {
                201: {
                    description: "Agency registered successfully.",
                    content: {
                        "application/json": {
                            example: {
                                status: "success",
                                message: "Agency registered successfully. KYC verification is pending.",
                                data: {
                                    agency: {
                                        agency_id: "AGY_MW68ZR1Z_001CE6",
                                        legal_business_name: "Apex Global Medical Education Pvt Ltd",
                                        brand_name: "Apex MedEd",
                                        country: "India",
                                        city: "New Delhi",
                                        verification_status: "pending_verification",
                                        status: "active"
                                    },
                                    member: {
                                        email: "director@apexmeded.com",
                                        full_name: "Rajesh Sharma",
                                        role: "AGENCY_OWNER"
                                    },
                                    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                                }
                            }
                        }
                    }
                },
                400: { description: "Missing mandatory fields or password too short." },
                409: { description: "Registration number or contact email already registered." }
            }
        }
    },
    "/api/v1/auth/agency/login": {
        post: {
            tags: ["B2B Agency Authentication"],
            summary: "Agency member login with Access Token & HTTP-only Refresh Cookie",
            description: "Authenticates agency credentials, updates last_login_at timestamp, generates a 15-minute Access Token, and sets a 7-day secure HTTP-only Refresh Token cookie.",
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/AgencyLoginRequest" } } }
            },
            responses: {
                200: { description: "Login successful. Returns access token, refresh token, user profile, and parent agency details." },
                401: { description: "Invalid email/password or pending invitation activation." },
                403: { description: "Account or parent agency is suspended." }
            }
        }
    },
    "/api/v1/auth/agency/refresh-token": {
        post: {
            tags: ["B2B Agency Authentication"],
            summary: "Rotate refresh token & issue fresh access token",
            description: "Accepts refresh token from HTTP-only cookie or request body, verifies token version against DB, and issues new tokens.",
            requestBody: {
                required: false,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                refreshToken: { type: "string", description: "Optional if passed via HTTP-only cookie" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Token rotated successfully." },
                401: { description: "Invalid, expired, or revoked refresh token." }
            }
        }
    },
    "/api/v1/auth/agency/logout": {
        post: {
            tags: ["B2B Agency Authentication"],
            summary: "Logout agency member",
            description: "Increments member token version to invalidate outstanding sessions and clears HTTP-only refresh cookie.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Logged out successfully." }
            }
        }
    },
    "/api/v1/auth/agency/request-credentials": {
        post: {
            tags: ["B2B Agency Authentication"],
            summary: "Invite agency team member & generate activation credentials",
            description: "Generates a cryptographically secure 32-byte hex one-time activation token with 48h expiry and dispatches an invitation link.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["email", "full_name"],
                            properties: {
                                email: { type: "string", format: "email" },
                                full_name: { type: "string" },
                                role: { type: "string", enum: ["AGENCY_OWNER", "AGENCY_ADMIN", "AGENCY_COUNSELOR", "AGENCY_PROCESSOR"], default: "AGENCY_COUNSELOR" },
                                phone: { type: "string" },
                                designation: { type: "string" },
                                agency_id: { type: "string", description: "Required if invoked by Platform Admin" }
                            }
                        }
                    }
                }
            },
            responses: {
                201: { description: "Invitation credentials generated successfully." },
                403: { description: "Forbidden; only Agency Owners, Admins, or Platform Admins can request credentials." },
                409: { description: "Member is already active." }
            }
        }
    },
    "/api/v1/auth/agency/set-password": {
        post: {
            tags: ["B2B Agency Authentication"],
            summary: "Activate account & configure password via invitation token",
            description: "Validates one-time invitation token, enforces strong password complexity, activates account, and issues initial session tokens.",
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["token", "new_password"],
                            properties: {
                                token: { type: "string", description: "32-byte hex invitation token" },
                                new_password: { type: "string", description: "Strong password (8+ chars, upper, lower, number, special)" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Account activated and initial session issued." },
                400: { description: "Invalid/expired token or password does not meet complexity requirements." }
            }
        }
    },
    "/api/v1/auth/agency/forgot-password": {
        post: {
            tags: ["B2B Agency Authentication"],
            summary: "Request password reset one-time token",
            description: "Generates a 1-hour password reset token and dispatches reset instructions. Prevents user enumeration by returning a generic success message.",
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["email"],
                            properties: {
                                email: { type: "string", format: "email" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Password reset dispatched if matching account found." }
            }
        }
    },
    "/api/v1/auth/agency/reset-password": {
        post: {
            tags: ["B2B Agency Authentication"],
            summary: "Reset password with one-time token",
            description: "Hashes new password with 12 bcrypt rounds, clears reset token, and increments token version to invalidate prior sessions.",
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["token", "new_password"],
                            properties: {
                                token: { type: "string", description: "32-byte hex reset token" },
                                new_password: { type: "string", description: "New strong password" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Password reset successfully." },
                400: { description: "Invalid/expired token or password complexity failure." }
            }
        }
    },
    "/api/v1/agencies/login": {
        post: {
            tags: ["B2B Agency Management"],
            summary: "Agency team member & owner login (Alias)",
            description: "Authenticates agency credentials, updates last_login_at timestamp, and returns a signed JWT access token.",
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/AgencyLoginRequest" } } }
            },
            responses: {
                200: { description: "Login successful." },
                401: { description: "Invalid email or password." },
                403: { description: "Agency account is suspended (AGENCY_SUSPENDED)." }
            }
        }
    },
    "/api/v1/agencies/auth/login": {
        post: {
            tags: ["B2B Agency Management"],
            summary: "Agency team member & owner login",
            description: "Authenticates agency credentials, updates last_login_at timestamp, and returns a signed JWT access token.",
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/AgencyLoginRequest" } } }
            },
            responses: {
                200: {
                    description: "Login successful.",
                    content: {
                        "application/json": {
                            example: {
                                status: "success",
                                message: "Logged in successfully.",
                                data: {
                                    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
                                    agency: {
                                        agency_id: "AGY_MW68ZR1Z_001CE6",
                                        brand_name: "Apex MedEd",
                                        verification_status: "under_review",
                                        status: "active"
                                    },
                                    member: {
                                        email: "director@apexmeded.com",
                                        full_name: "Rajesh Sharma",
                                        role: "AGENCY_OWNER"
                                    }
                                }
                            }
                        }
                    }
                },
                401: { description: "Invalid email or password." },
                403: { description: "Agency account is suspended (AGENCY_SUSPENDED)." }
            }
        }
    },
    "/api/v1/agencies/profile": {
        get: {
            tags: ["B2B Agency Management"],
            summary: "Get authenticated agency profile",
            description: "Retrieves complete business profile, verification status, primary contact, and uploaded KYC documents.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Agency profile retrieved successfully." },
                401: { description: "Unauthorized; Bearer token required." }
            }
        },
        put: {
            tags: ["B2B Agency Management"],
            summary: "Update agency business profile",
            description: "Updates brand name, website, address, city, logo, and contact info. Restricted to AGENCY_OWNER and AGENCY_ADMIN.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/AgencyProfileUpdateRequest" } } }
            },
            responses: {
                200: { description: "Agency profile updated successfully." },
                403: { description: "Forbidden; Requires AGENCY_OWNER or AGENCY_ADMIN role." }
            }
        }
    },
    "/api/v1/agencies/documents": {
        post: {
            tags: ["B2B Agency Management"],
            summary: "Submit agency KYC verification documents",
            description: "Uploads business incorporation, tax certificates, or accreditation proof. Automatically transitions status from pending_verification to under_review.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/AgencyKycDocumentRequest" } } }
            },
            responses: {
                201: { description: "KYC document submitted successfully. Status transitioned to under_review." },
                400: { description: "Invalid document type or missing required parameters." },
                403: { description: "Forbidden; Requires AGENCY_OWNER or AGENCY_ADMIN role." }
            }
        }
    },
    "/api/v1/agencies/team": {
        get: {
            tags: ["B2B Agency Management"],
            summary: "List agency team members",
            description: "Lists active team members belonging strictly to the authenticated agency (data-isolated). Excludes password hashes.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Team members retrieved successfully." }
            }
        },
        post: {
            tags: ["B2B Agency Management"],
            summary: "Add new team member",
            description: "Provisions a new agency member with role AGENCY_ADMIN, AGENCY_COUNSELOR, or AGENCY_PROCESSOR. Restricted to OWNER and ADMIN.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/AgencyTeamMemberRequest" } } }
            },
            responses: {
                201: { description: "Team member provisioned successfully." },
                403: { description: "Forbidden; Requires AGENCY_OWNER or AGENCY_ADMIN role." },
                409: { description: "Email already registered for this agency." }
            }
        }
    },
    "/api/v1/agencies/team/{memberId}": {
        patch: {
            tags: ["B2B Agency Management"],
            summary: "Update team member role or active status",
            description: "Modifies team member designation, role, or activates/deactivates. Deactivating increments token_version to immediately revoke all active JWT sessions. Protects the sole active owner from deactivation.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "memberId", in: "path", required: true, schema: { type: "string" }, description: "MongoDB _id of the team member" }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                role: { type: "string", enum: ["AGENCY_ADMIN", "AGENCY_COUNSELOR", "AGENCY_PROCESSOR"] },
                                designation: { type: "string" },
                                is_active: { type: "boolean" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Team member updated successfully." },
                400: { description: "Cannot deactivate sole active owner." },
                403: { description: "Forbidden; Requires AGENCY_OWNER or AGENCY_ADMIN role." },
                404: { description: "Member not found in authenticated agency." }
            }
        }
    },
    "/api/v1/agencies/dashboard": {
        get: {
            tags: ["B2B Agency Management"],
            summary: "Agency KPI overview & collaboration eligibility",
            description: "Returns aggregated KPI metrics: team size, KYC documents count, verification status, and can_collaborate boolean flag.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: {
                    description: "Dashboard summary retrieved successfully.",
                    content: {
                        "application/json": {
                            example: {
                                status: "success",
                                data: {
                                    dashboard: {
                                        agency_id: "AGY_MW68ZR1Z_001CE6",
                                        brand_name: "Apex MedEd",
                                        verification_status: "under_review",
                                        status: "active",
                                        kyc_documents_count: 1,
                                        team_members_count: 2,
                                        can_collaborate: false,
                                        created_at: "2026-11-07T10:15:44.000Z"
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    },

    // ==========================================
    // MODULE 2: UNIVERSITY PARTNERSHIP ENDPOINTS
    // ==========================================
    "/api/v1/partnerships": {
        post: {
            tags: ["B2B University Partnerships"],
            summary: "Register official university representation agreement",
            description: "Agency B registers an authorization agreement with a university from CSE.universities. Initial verification status is pending_verification.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/PartnershipRegisterRequest" } } }
            },
            responses: {
                201: { description: "Partnership registered successfully; pending admin verification." },
                400: { description: "Invalid validity dates or missing required parameters." },
                404: { description: "Target university not found in database CSE." },
                409: { description: "Agency already registered a partnership for this university." }
            }
        },
        get: {
            tags: ["B2B University Partnerships"],
            summary: "List agency's registered partnerships",
            description: "Retrieves all university partnerships registered by the authenticated agency with dynamic validity evaluation.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "status", in: "query", schema: { type: "string", enum: ["active", "suspended", "inactive"] } },
                { name: "verification_status", in: "query", schema: { type: "string", enum: ["pending_verification", "verified", "rejected", "expired"] } }
            ],
            responses: {
                200: { description: "Partnership list retrieved successfully." }
            }
        }
    },
    "/api/v1/partnerships/discover": {
        get: {
            tags: ["B2B University Partner Discovery"],
            summary: "Discover verified university partner agencies",
            description: "Allows registered education agencies to search and discover active, verified partner agencies that hold official agreements with foreign medical universities.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "country", in: "query", schema: { type: "string" }, description: "Country filter (case-insensitive regex match)" },
                { name: "university_id", in: "query", schema: { type: "string" }, description: "Specific university ObjectId or ID" },
                { name: "intake", in: "query", schema: { type: "string" }, description: "Intake term filter (e.g. 'September 2026')" },
                { name: "course", in: "query", schema: { type: "string" }, description: "Program / course filter" },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: {
                    description: "Verified partnerships matching search criteria retrieved successfully.",
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    status: { type: "string", example: "success" },
                                    data: {
                                        type: "object",
                                        properties: {
                                            partnerships: { type: "array", items: { type: "object" } },
                                            pagination: {
                                                type: "object",
                                                properties: {
                                                    total: { type: "integer" },
                                                    page: { type: "integer" },
                                                    limit: { type: "integer" },
                                                    pages: { type: "integer" }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                },
                401: { description: "Agency authentication required." }
            }
        }
    },
    "/api/v1/partnerships/{partnershipId}": {
        get: {
            tags: ["B2B University Partnerships"],
            summary: "Get single partnership details",
            description: "Returns partnership validity window, supported intakes, application turnaround days, and proof documents.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "partnershipId", in: "path", required: true, schema: { type: "string" }, description: "Partnership unique ID (e.g. PRT_471829)" }
            ],
            responses: {
                200: { description: "Partnership details retrieved successfully." },
                404: { description: "Partnership not found." }
            }
        },
        put: {
            tags: ["B2B University Partnerships"],
            summary: "Update partnership processing details & intakes",
            description: "Updates supported intakes, application turnaround days, processing fees, or notes. Restricted to AGENCY_OWNER and AGENCY_ADMIN.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "partnershipId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                supported_intakes: { type: "array", items: { type: "string" } },
                                application_availability: {
                                    type: "object",
                                    properties: {
                                        is_available: { type: "boolean" },
                                        turnaround_days: { type: "integer" },
                                        processing_fee_usd: { type: "number" },
                                        service_notes: { type: "string" }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Partnership updated successfully." },
                403: { description: "Forbidden; Requires AGENCY_OWNER or AGENCY_ADMIN role." }
            }
        }
    },
    "/api/v1/partnerships/{partnershipId}/documents": {
        post: {
            tags: ["B2B University Partnerships"],
            summary: "Upload partnership authorization proof documents",
            description: "Uploads official university authorization letters, representation contracts, or MOUs for admin review.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "partnershipId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/PartnershipDocumentRequest" } } }
            },
            responses: {
                201: { description: "Proof document uploaded successfully." },
                404: { description: "Partnership not found." }
            }
        }
    },
    "/api/v1/admin/b2b/partnerships/pending": {
        get: {
            tags: ["B2B University Partnerships"],
            summary: "Admin - List partnership claims awaiting verification",
            description: "Admin endpoint to review unverified university representation claims submitted by agencies.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Pending partnerships retrieved successfully." },
                403: { description: "Forbidden; Requires Platform Admin credentials." }
            }
        }
    },
    "/api/v1/admin/b2b/partnerships/{partnershipId}/verify": {
        patch: {
            tags: ["B2B University Partnerships"],
            summary: "Admin - Verify and approve university partnership",
            description: "Admin approves the agency's university partnership after auditing official documentation. Transitions status to verified.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "partnershipId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Partnership verified successfully." },
                403: { description: "Forbidden; Requires Platform Admin credentials." }
            }
        }
    },
    "/api/v1/admin/b2b/partnerships/{partnershipId}/reject": {
        patch: {
            tags: ["B2B University Partnerships"],
            summary: "Admin - Reject fraudulent or unverified partnership claim",
            description: "Admin rejects the partnership claim with a documented reason.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "partnershipId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["reason"],
                            properties: {
                                reason: { type: "string", example: "Authorization letter expired and failed direct university registrar verification" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Partnership rejected." }
            }
        }
    },
    "/api/v1/admin/b2b/partnerships/{partnershipId}/suspend": {
        patch: {
            tags: ["B2B University Partnerships"],
            summary: "Admin - Suspend partnership representation",
            description: "Admin suspends a partnership due to institutional revocation or compliance breach.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "partnershipId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["reason"],
                            properties: {
                                reason: { type: "string", example: "University terminated overseas representation contract" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Partnership suspended." }
            }
        }
    },
    "/api/v1/admin/b2b/partnerships/expire": {
        post: {
            tags: ["B2B University Partnerships"],
            summary: "Admin - Trigger batch partnership expiry evaluation",
            description: "Admin maintenance job that scans all active partnerships and transitions any whose validity_end_date is in the past to expired.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: {
                    description: "Batch expiry evaluation complete.",
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    status: { type: "string", example: "success" },
                                    message: { type: "string" },
                                    expired_count: { type: "integer" }
                                }
                            }
                        }
                    }
                }
            }
        }
    },

    // ==========================================
    // COUNSELLOR MANAGEMENT ENDPOINTS
    // ==========================================
    "/api/v1/agency/counsellors": {
        get: {
            tags: ["Agency Counsellor Management"],
            summary: "List all agency counsellors with caseload",
            description: "Retrieves all counsellors belonging to the agency along with active student caseload numbers.",
            security: [{ bearerAuth: [] }],
            responses: {
                200: { description: "Counsellors list retrieved successfully." }
            }
        },
        post: {
            tags: ["Agency Counsellor Management"],
            summary: "Create a new agency counsellor",
            description: "Adds a new education counsellor to the agency team. Restricted to AGENCY_OWNER and AGENCY_ADMIN.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/CounsellorCreateRequest" } } }
            },
            responses: {
                201: { description: "Counsellor created successfully." },
                400: { description: "Invalid input or missing fields." },
                403: { description: "Forbidden; Requires Owner or Admin role." },
                409: { description: "Email already registered in this agency." }
            }
        }
    },
    "/api/v1/agency/counsellors/reassign": {
        post: {
            tags: ["Agency Counsellor Management"],
            summary: "Reassign student leads between counsellors",
            description: "Transfers active student leads from one counsellor to another in bulk or by specific IDs. Restricted to Owner & Admin.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/CounsellorReassignRequest" } } }
            },
            responses: {
                200: { description: "Students reassigned successfully." },
                404: { description: "Target counsellor not found or inactive." }
            }
        }
    },
    "/api/v1/agency/counsellors/{counsellorId}/performance": {
        get: {
            tags: ["Agency Counsellor Management"],
            summary: "Get counsellor performance & pipeline breakdown",
            description: "Returns student recruitment conversion statistics (in counseling, documents pending, application submitted, admitted).",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "counsellorId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Counsellor performance retrieved." },
                404: { description: "Counsellor not found." }
            }
        }
    },
    "/api/v1/agency/counsellors/{counsellorId}/status": {
        patch: {
            tags: ["Agency Counsellor Management"],
            summary: "Activate or deactivate counsellor account",
            description: "Restricted to Owner & Admin.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "counsellorId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            required: ["is_active"],
                            properties: { is_active: { type: "boolean" } }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Counsellor status updated." }
            }
        }
    },

    // ==========================================
    // STUDENT LEAD MANAGEMENT ENDPOINTS
    // ==========================================
    "/api/v1/agency/students": {
        post: {
            tags: ["Agency Student Lead Management"],
            summary: "Register new student lead",
            description: "Agency Admin or Counsellor registers a new student lead with academic details, NEET score, and preferences.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/StudentLeadRegisterRequest" } } }
            },
            responses: {
                201: { description: "Student lead registered successfully." },
                409: { description: "Student lead already registered in this agency." }
            }
        },
        get: {
            tags: ["Agency Student Lead Management"],
            summary: "List agency student leads",
            description: "Retrieves student leads with role-based isolation (counsellor sees only their assigned leads; owner/admin sees all).",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "lead_status", in: "query", schema: { type: "string" } },
                { name: "search", in: "query", schema: { type: "string" }, description: "Search by name, email, phone, or lead_id" },
                { name: "counsellor_id", in: "query", schema: { type: "string" } },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: { description: "Leads retrieved successfully." }
            }
        }
    },
    "/api/v1/agency/students/{leadId}": {
        get: {
            tags: ["Agency Student Lead Management"],
            summary: "Get student lead details",
            description: "Fetches full profile, NEET score, and target preferences. Counsellors can only access their assigned students.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "leadId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Lead details retrieved successfully." },
                403: { description: "Access denied. Lead not assigned to this counsellor." },
                404: { description: "Lead not found." }
            }
        },
        put: {
            tags: ["Agency Student Lead Management"],
            summary: "Update student lead details or pipeline status",
            description: "Updates contact details, academic profile, or transitions status (e.g. to counseling, documents_pending).",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "leadId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/StudentLeadRegisterRequest" } } }
            },
            responses: {
                200: { description: "Student lead updated successfully." }
            }
        }
    },
    "/api/v1/agency/students/{leadId}/notes": {
        post: {
            tags: ["Agency Student Lead Management"],
            summary: "Add counseling session note",
            description: "Appends internal counseling session notes with author name and timestamp.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "leadId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/StudentLeadNoteRequest" } } }
            },
            responses: {
                201: { description: "Counseling note added successfully." }
            }
        }
    },
    "/api/v1/agency/students/{leadId}/consent/revoke": {
        post: {
            tags: ["Agency Student Lead Management"],
            summary: "Revoke student representation consent",
            description: "Records the formal revocation of a student's representation consent. Halts new collaborations and prevents university application submissions.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "leadId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                content: {
                    "application/json": {
                        schema: {
                            type: "object",
                            properties: {
                                reason: { type: "string", example: "Student requested representation termination in writing" }
                            }
                        }
                    }
                }
            },
            responses: {
                200: { description: "Consent revoked successfully and audit trail updated." },
                403: { description: "Forbidden; counsellor does not own or manage this student lead." },
                404: { description: "Student lead not found in agency." }
            }
        }
    },

    // ==========================================
    // AGENCY COLLABORATION ENDPOINTS
    // ==========================================
    "/api/v1/collaborations": {
        post: {
            tags: ["Agency B2B Collaborations"],
            summary: "Create collaboration request (Agency A -> Agency B)",
            description: "Source agency (Agency A) initiates an application partnership request with a verified university partner (Agency B) specifying commercial split.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/CollaborationCreateRequest" } } }
            },
            responses: {
                201: { description: "Collaboration request submitted successfully." },
                400: { description: "Invalid commercial shares or self-collaboration attempt." },
                403: { description: "Agency verification required." },
                409: { description: "Active collaboration already exists for this student and intake." }
            }
        },
        get: {
            tags: ["Agency B2B Collaborations"],
            summary: "List agency collaborations",
            description: "Lists incoming, outgoing, or all collaboration partnerships for the authenticated agency.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "direction", in: "query", schema: { type: "string", enum: ["all", "incoming", "outgoing"], default: "all" } },
                { name: "status", in: "query", schema: { type: "string", enum: ["requested", "under_review", "negotiation", "agreement_pending", "accepted", "active", "completed", "rejected", "cancelled"] } },
                { name: "university_id", in: "query", schema: { type: "string" } },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: { description: "Collaborations list retrieved successfully." }
            }
        }
    },
    "/api/v1/collaborations/{collaborationId}": {
        get: {
            tags: ["Agency B2B Collaborations"],
            summary: "Get collaboration agreement details & student summary",
            description: "Returns bilateral terms, timeline audit, commercial shares, and student profile. Restricted to the two participating agencies.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "collaborationId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Collaboration details retrieved." },
                403: { description: "Access denied. Cross-agency isolation enforced." },
                404: { description: "Collaboration request not found." }
            }
        }
    },
    "/api/v1/collaborations/{collaborationId}/counter-offer": {
        post: {
            tags: ["Agency B2B Collaborations"],
            summary: "Propose counter commercial terms (Bilateral Negotiation)",
            description: "Either agency can propose revised commission sharing percentages (must sum to 100%). Transitions status to 'negotiation'.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "collaborationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/CollaborationCounterOfferRequest" } } }
            },
            responses: {
                200: { description: "Counter proposal recorded; awaiting partner acceptance." },
                400: { description: "Invalid commercial shares." }
            }
        }
    },
    "/api/v1/collaborations/{collaborationId}/accept": {
        post: {
            tags: ["Agency B2B Collaborations"],
            summary: "Accept collaboration agreement terms",
            description: "Accepts proposed commercial terms. When BOTH agencies have confirmed acceptance, status automatically transitions to 'active'.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "collaborationId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Agreement accepted. Active once both parties confirm." }
            }
        }
    },
    "/api/v1/collaborations/{collaborationId}/reject": {
        post: {
            tags: ["Agency B2B Collaborations"],
            summary: "Reject incoming collaboration request",
            description: "Processing Agency B rejects an incoming collaboration request with an auditable reason.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "collaborationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/CollaborationRejectRequest" } } }
            },
            responses: {
                200: { description: "Collaboration request rejected." },
                403: { description: "Only designated partner agency can reject." }
            }
        }
    },
    "/api/v1/collaborations/{collaborationId}/cancel": {
        post: {
            tags: ["Agency B2B Collaborations"],
            summary: "Cancel collaboration request",
            description: "Source Agency A cancels an initiated collaboration request before completion.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "collaborationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                content: { "application/json": { schema: { $ref: "#/components/schemas/CollaborationCancelRequest" } } }
            },
            responses: {
                200: { description: "Collaboration request cancelled." },
                403: { description: "Only source agency can cancel." }
            }
        }
    },
    "/api/v1/collaborations/{collaborationId}/complete": {
        post: {
            tags: ["Agency B2B Collaborations"],
            summary: "Complete collaboration lifecycle",
            description: "Formally marks the B2B collaboration lifecycle as completed once agreed processing milestones are fulfilled. Independent from application outcome and commission settlement.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "collaborationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                content: { "application/json": { schema: { $ref: "#/components/schemas/CollaborationCompleteRequest" } } }
            },
            responses: {
                200: { description: "Collaboration marked as completed successfully." },
                400: { description: "Collaboration cannot be completed in current status." },
                403: { description: "Only participating agencies can complete the collaboration." }
            }
        }
    },
    "/api/v1/applications": {
        post: {
            tags: ["Agency Application Lifecycle & Checklist"],
            summary: "Create university application for student lead",
            description: "Creates a new application record in status 'draft' with auto-initialized mandatory MBBS document verification checklist. Can be direct agency submission or collaborative processing via collaboration_id.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/ApplicationCreateRequest" } } }
            },
            responses: {
                201: { description: "Application created successfully in draft status with document checklist initialized." },
                400: { description: "Missing required fields or student lead not found." },
                403: { description: "Forbidden; counsellor does not own or manage this student lead." }
            }
        },
        get: {
            tags: ["Agency Application Lifecycle & Checklist"],
            summary: "List applications accessible to authenticated agency member",
            description: "Lists applications. Agency owners/admins see all agency applications (direct + collaborative). Counsellors see only applications for their assigned students. Supports query filters (status, intake, student_lead_id, page, limit).",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "status", in: "query", schema: { type: "string" }, description: "Filter by status" },
                { name: "intake", in: "query", schema: { type: "string" }, description: "Filter by intake" },
                { name: "student_lead_id", in: "query", schema: { type: "string" }, description: "Filter by student lead ID" },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: { description: "Applications retrieved successfully with pagination metadata." }
            }
        }
    },
    "/api/v1/applications/{applicationId}": {
        get: {
            tags: ["Agency Application Lifecycle & Checklist"],
            summary: "Get detailed application by ID",
            description: "Returns full application record including document checklist verification status, timeline history, and collaborative partner details.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Application retrieved successfully." },
                403: { description: "Forbidden; agency or counsellor not authorized for this application." },
                404: { description: "Application not found." }
            }
        }
    },
    "/api/v1/applications/{applicationId}/documents": {
        post: {
            tags: ["Agency Application Lifecycle & Checklist"],
            summary: "Upload document to application checklist",
            description: "Uploads or links a document URL to the application checklist. Automatically transitions item status to 'uploaded' pending verification.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/ApplicationDocumentUploadRequest" } } }
            },
            responses: {
                200: { description: "Document uploaded to checklist successfully." },
                400: { description: "Invalid document type or missing file URL." },
                403: { description: "Unauthorized to upload documents for this application." }
            }
        }
    },
    "/api/v1/applications/{applicationId}/documents/verify": {
        patch: {
            tags: ["Agency Application Lifecycle & Checklist"],
            summary: "Verify or reject an uploaded application document",
            description: "Internal compliance check: verifies or rejects an uploaded document. Requires role AGENCY_OWNER, AGENCY_ADMIN, or PROCESSING partner. If all mandatory items become verified, application readiness is marked complete.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/ApplicationDocumentVerifyRequest" } } }
            },
            responses: {
                200: { description: "Document verification status updated successfully." },
                400: { description: "Document not found or invalid verification status." },
                403: { description: "Forbidden; verification requires administrative or processing privileges." }
            }
        }
    },
    "/api/v1/applications/{applicationId}/submit": {
        post: {
            tags: ["Agency Application Lifecycle & Checklist"],
            summary: "Submit application to university",
            description: "Submits application to target university. Validates that ALL mandatory checklist documents (Passport, 10th/12th marksheets, NEET scorecard) are strictly 'verified'. Transitions application status to 'submitted_to_university'.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                content: { "application/json": { schema: { $ref: "#/components/schemas/ApplicationSubmitRequest" } } }
            },
            responses: {
                200: { description: "Application successfully submitted to university." },
                400: { description: "Checklist incomplete. All mandatory documents must be verified prior to submission." },
                403: { description: "Forbidden." }
            }
        }
    },
    "/api/v1/applications/{applicationId}/status": {
        patch: {
            tags: ["Agency Application Lifecycle & Checklist"],
            summary: "Update application lifecycle status",
            description: "Transitions application through official stages (university_acknowledged, under_university_review, conditional_offer, offer_received, offer_accepted, payment_completed, admission_confirmed, rejected, etc.). Appends to audit timeline.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/ApplicationStatusUpdateRequest" } } }
            },
            responses: {
                200: { description: "Application status updated successfully." },
                400: { description: "Invalid status transition or remarks missing." },
                403: { description: "Forbidden." }
            }
        }
    },
    "/api/v1/applications/{applicationId}/comments": {
        post: {
            tags: ["Application Communications & Comments"],
            summary: "Add threaded comment to application",
            description: "Appends a communication comment to an application with scoped visibility: 'internal' (only source agency sees), 'collaboration' (both source agency and partner agency see), or 'student_visible'.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/ApplicationCommentCreateRequest" } } }
            },
            responses: {
                201: { description: "Comment created successfully." },
                403: { description: "Unauthorized to comment on this application." }
            }
        },
        get: {
            tags: ["Application Communications & Comments"],
            summary: "List threaded comments for application",
            description: "Retrieves comments filtered strictly by caller authorization: partner agencies cannot see 'internal' notes created by source agency.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "applicationId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Comments retrieved successfully according to caller's permission scope." }
            }
        }
    },

    // ==========================================
    // MODULE 8: APPLICATION OFFERS & ADMISSIONS
    // ==========================================
    "/api/v1/offers": {
        post: {
            tags: ["B2B Application Offers & Admissions"],
            summary: "Issue university admission offer",
            description: "Issues a conditional or unconditional admission offer letter for a submitted application. In collaborative applications, only the processing partner agency (Agency B) is authorized to issue offers on behalf of the university.",
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/OfferIssueRequest" } } }
            },
            responses: {
                201: { description: "Offer issued successfully and application status updated." },
                400: { description: "Invalid offer payload or application not in submittable status." },
                403: { description: "Forbidden; caller not authorized to issue university offer for this application." }
            }
        },
        get: {
            tags: ["B2B Application Offers & Admissions"],
            summary: "List application offers",
            description: "Lists offers visible to the authenticated agency (scoped to applications owned or processed).",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "application_id", in: "query", schema: { type: "string" } },
                { name: "offer_status", in: "query", schema: { type: "string", enum: ["issued", "accepted", "rejected", "conditions_pending", "deposit_pending", "enrolled", "expired", "revoked"] } },
                { name: "offer_type", in: "query", schema: { type: "string", enum: ["conditional", "unconditional"] } },
                { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                { name: "limit", in: "query", schema: { type: "integer", default: 20 } }
            ],
            responses: {
                200: { description: "Offers retrieved successfully." }
            }
        }
    },
    "/api/v1/offers/{offerId}": {
        get: {
            tags: ["B2B Application Offers & Admissions"],
            summary: "Get single offer details",
            description: "Retrieves complete offer details including academic conditions, deposit information, and status timeline.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "offerId", in: "path", required: true, schema: { type: "string" } }
            ],
            responses: {
                200: { description: "Offer details retrieved successfully." },
                403: { description: "Forbidden; agency does not have access to this offer." },
                404: { description: "Offer not found." }
            }
        }
    },
    "/api/v1/offers/{offerId}/conditions/{conditionId}": {
        patch: {
            tags: ["B2B Application Offers & Admissions"],
            summary: "Update academic condition status",
            description: "Updates condition fulfillment status (e.g. fulfilled, waived, submitted) with proof URL and notes.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "offerId", in: "path", required: true, schema: { type: "string" } },
                { name: "conditionId", in: "path", required: true, schema: { type: "string" }, description: "Condition ID or code (e.g. CND_1)" }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/OfferConditionUpdateRequest" } } }
            },
            responses: {
                200: { description: "Offer condition updated successfully." },
                404: { description: "Offer or condition not found." }
            }
        }
    },
    "/api/v1/offers/{offerId}/accept": {
        post: {
            tags: ["B2B Application Offers & Admissions"],
            summary: "Record student offer acceptance",
            description: "Records the student's formal acceptance of the offer. Strictly restricted to lead-owning Source Agency A to maintain lead ownership integrity.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "offerId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                content: { "application/json": { schema: { $ref: "#/components/schemas/OfferAcceptRequest" } } }
            },
            responses: {
                200: { description: "Offer accepted successfully and application status updated to 'offer_accepted'." },
                403: { description: "Forbidden; only lead-owning source agency can accept offers on behalf of the student." }
            }
        }
    },
    "/api/v1/offers/{offerId}/reject": {
        post: {
            tags: ["B2B Application Offers & Admissions"],
            summary: "Record student offer rejection",
            description: "Records the student's formal rejection of the offer. Strictly restricted to lead-owning Source Agency A.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "offerId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/OfferRejectRequest" } } }
            },
            responses: {
                200: { description: "Offer rejected successfully." },
                403: { description: "Forbidden; only lead-owning source agency can reject offers." }
            }
        }
    },
    "/api/v1/offers/{offerId}/deposit": {
        post: {
            tags: ["B2B Application Offers & Admissions"],
            summary: "Record tuition deposit payment",
            description: "Records student deposit payment reference, amount paid, payment method, and receipt URL.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "offerId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/OfferDepositPaymentRequest" } } }
            },
            responses: {
                200: { description: "Deposit payment recorded successfully." },
                400: { description: "Invalid deposit payload." },
                403: { description: "Forbidden." }
            }
        }
    },
    "/api/v1/offers/{offerId}/confirm-admission": {
        post: {
            tags: ["B2B Application Offers & Admissions"],
            summary: "Confirm university admission & CAS/visa letter",
            description: "Processing partner agency records formal university enrollment number and issues visa letter. Transitions application to 'admission_confirmed'.",
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: "offerId", in: "path", required: true, schema: { type: "string" } }
            ],
            requestBody: {
                required: true,
                content: { "application/json": { schema: { $ref: "#/components/schemas/OfferAdmissionConfirmRequest" } } }
            },
            responses: {
                200: { description: "Admission confirmed successfully and application updated to 'admission_confirmed'." },
                400: { description: "Missing enrollment number." },
                403: { description: "Forbidden; only processing agency can confirm admission." }
            }
        }
    }
};

module.exports = {
    tags,
    schemas,
    paths
};

