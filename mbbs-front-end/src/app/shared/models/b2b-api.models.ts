/**
 * B2B Agency Domain Models & API Types
 * Aligned with backend Mongoose models:
 * - Agency.js
 * - AgencyMember.js
 * - AgencyStudentLead.js
 * - Application.js
 * - ApplicationComment.js
 * - ApplicationOffer.js
 * - AgencyCollaboration.js
 * - AgencyUniversityPartnership.js
 */

// ==========================================
// 1. COMMON API ENVELOPES
// ==========================================

export interface ApiResponse<T = any> {
  status: 'success' | 'fail' | 'error';
  message?: string;
  data?: T;
  code?: string;
  count?: number;
}

export interface PaginatedResult<T> {
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
  leads?: T[];
  applications?: T[];
  offers?: T[];
  collaborations?: T[];
  partnerships?: T[];
}

// ==========================================
// 2. AGENCY & MEMBER MODELS
// ==========================================

export type AgencyRole =
  | 'AGENCY_OWNER'
  | 'AGENCY_ADMIN'
  | 'AGENCY_COUNSELOR'
  | 'AGENCY_PROCESSOR';

export type MemberStatus =
  | 'PENDING_INVITE'
  | 'ACTIVE'
  | 'SUSPENDED';

export type AgencyVerificationStatus =
  | 'pending_verification'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'suspended';

export type AgencyStatus =
  | 'active'
  | 'suspended'
  | 'inactive';

export type KycDocumentType =
  | 'BUSINESS_LICENSE'
  | 'CERTIFICATE_OF_INCORPORATION'
  | 'TAX_REGISTRATION'
  | 'DIRECTOR_ID'
  | 'ACCREDITATION_CERTIFICATE'
  | 'OTHER';

export interface KycDocument {
  _id?: string;
  document_type: KycDocumentType;
  title: string;
  file_url: string;
  file_name?: string;
  file_size_bytes?: number;
  mime_type?: string;
  uploaded_at?: string;
  verified_at?: string | null;
  verified_by?: string | null;
}

export interface AgencyPrimaryContact {
  name: string;
  email: string;
  phone: string;
  designation?: string;
}

export interface AgencyProfile {
  _id?: string;
  agency_id: string;
  legal_business_name: string;
  brand_name: string;
  registration_number?: string;
  tax_id?: string;
  country: string;
  city: string;
  address?: string;
  website?: string;
  logo_url?: string;
  primary_contact: AgencyPrimaryContact;
  verification_status: AgencyVerificationStatus;
  kyc_documents: KycDocument[];
  status: AgencyStatus;
  rejection_reason?: string | null;
  suspension_reason?: string | null;
  verified_at?: string | null;
  verified_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AgencyMember {
  _id?: string;
  id?: string;
  agency_id: string;
  email: string;
  full_name: string;
  phone?: string;
  designation?: string;
  role: AgencyRole;
  status: MemberStatus;
  permissions?: string[];
  is_active: boolean;
  token_version?: number;
  last_login_at?: string | null;
  created_at?: string;
  updated_at?: string;
  workload?: {
    total_leads: number;
    active_leads: number;
  };
}

export interface AgencyDashboardSummary {
  agency_id: string;
  brand_name: string;
  legal_business_name: string;
  verification_status: AgencyVerificationStatus;
  status: AgencyStatus;
  kyc_documents_count: number;
  team_members_count: number;
  can_collaborate: boolean;
  created_at?: string;
}

export interface AgencyAuthResponseData {
  token: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: AgencyRole;
    agency_id: string;
    full_name: string;
    phone?: string;
    designation?: string;
    status: MemberStatus;
  };
  agency: {
    agency_id: string;
    legal_business_name: string;
    brand_name: string;
    verification_status: AgencyVerificationStatus;
    status: AgencyStatus;
  } | null;
}

// ==========================================
// 3. STUDENT LEAD MODELS
// ==========================================

export type LeadStatus =
  | 'new_lead'
  | 'counseling'
  | 'documents_pending'
  | 'shortlisted'
  | 'application_submitted'
  | 'admitted'
  | 'inactive';

export type NeetStatus =
  | 'QUALIFIED'
  | 'NOT_QUALIFIED'
  | 'APPEARING'
  | 'NOT_APPEARED';

export interface AcademicProfile {
  tenth_percentage: number | null;
  twelfth_pcb_percentage: number | null;
  neet_status: NeetStatus;
  neet_score: number | null;
  neet_year: number | null;
  english_test?: {
    test_type: string | null;
    score: number | null;
  };
}

export interface TargetPreferences {
  preferred_countries: string[];
  preferred_intake: string;
  max_budget_usd: number;
}

export interface StudentConsent {
  is_consented: boolean;
  consent_type: string;
  consented_at?: string;
  ip_address?: string;
  revoked_at?: string | null;
  revocation_reason?: string | null;
}

export interface CounsellorNote {
  _id?: string;
  note: string;
  author_id: string;
  author_name: string;
  created_at: string;
}

export interface AgencyStudentLead {
  _id?: string;
  lead_id: string;
  student_id?: string | null;
  agency_id: string;
  assigned_counsellor_id?: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  country_code: string;
  date_of_birth?: string | null;
  gender: 'male' | 'female' | 'other';
  nationality: string;
  passport_number?: string | null;
  academic_profile: AcademicProfile;
  target_preferences: TargetPreferences;
  student_consent: StudentConsent;
  lead_status: LeadStatus;
  counsellor_notes: CounsellorNote[];
  created_at?: string;
  updated_at?: string;
}

// ==========================================
// 4. UNIVERSITY APPLICATION MODELS
// ==========================================

export type ApplicationStatus =
  | 'draft'
  | 'profile_incomplete'
  | 'documents_pending'
  | 'under_internal_review'
  | 'ready_to_submit'
  | 'submitted'
  | 'university_acknowledged'
  | 'under_university_review'
  | 'additional_information_required'
  | 'conditional_offer'
  | 'offer_received'
  | 'offer_accepted'
  | 'payment_pending'
  | 'payment_completed'
  | 'admission_confirmed'
  | 'rejected'
  | 'withdrawn'
  | 'cancelled';

export type ChecklistDocumentType =
  | 'PASSPORT'
  | '10TH_MARKSHEET'
  | '12TH_PCB_MARKSHEET'
  | 'NEET_SCORECARD'
  | 'BIRTH_CERTIFICATE'
  | 'MEDICAL_FITNESS_CERTIFICATE'
  | 'PASSPORT_SIZE_PHOTO'
  | 'POLICE_CLEARANCE'
  | 'BANK_STATEMENT'
  | 'OTHER';

export interface ChecklistDocument {
  _id?: string;
  document_type: ChecklistDocumentType;
  title: string;
  is_required: boolean;
  is_uploaded: boolean;
  file_url: string | null;
  file_name: string | null;
  verification_status: 'pending' | 'verified' | 'rejected';
  rejection_reason?: string | null;
  verified_by?: string | null;
  verified_at?: string | null;
  uploaded_at?: string | null;
}

export interface StatusHistoryItem {
  _id?: string;
  previous_status: string | null;
  new_status: string;
  changed_by_member_id: string;
  changed_by_agency_id: string;
  changed_by_name: string;
  timestamp: string;
  remarks: string;
}

export interface ApplicationFinancials {
  annual_tuition_fee_usd: number;
  application_fee_usd: number;
  deposit_paid_usd: number;
}

export interface UniversityApplication {
  _id?: string;
  application_id: string;
  student_lead_id: string;
  agency_id: string;
  source_agency_id?: string;
  processing_desk?: string;
  processing_agency_id?: string;
  collaboration_id?: string | null;
  counsellor_id?: string | null;
  university_id: string;
  university_name: string;
  country: string;
  course_id?: string | null;
  course_name: string;
  degree_type: string;
  intake: string;
  status: ApplicationStatus;
  submission_details?: {
    submitted_at: string | null;
    submitted_by_member_id: string | null;
    submitted_by_name: string | null;
    submission_reference: string | null;
    university_acknowledgement_date: string | null;
  };
  internal_assignment?: {
    assigned_officer_id: string | null;
    assigned_officer_name: string | null;
    assigned_at: string | null;
    priority: 'standard' | 'urgent' | 'critical';
  };
  dispatch_details?: {
    dispatched_to_university_at: string | null;
    dispatched_by_officer_id: string | null;
    university_submission_reference: string | null;
    university_portal_url: string | null;
    notes: string;
  };
  document_checklist: ChecklistDocument[];
  status_history: StatusHistoryItem[];
  financials: ApplicationFinancials;
  created_at?: string;
  updated_at?: string;
  student_lead?: AgencyStudentLead;
}

export type CommentVisibility =
  | 'internal'
  | 'collaboration'
  | 'student_visible'
  | 'admin_only';

export interface ApplicationComment {
  _id?: string;
  comment_id: string;
  application_id: string;
  author_agency_id: string;
  author_member_id: string;
  author_name: string;
  author_role: string;
  visibility: CommentVisibility;
  content: string;
  attachments?: Array<{
    file_url: string;
    file_name: string;
  }>;
  created_at?: string;
  updated_at?: string;
}

// ==========================================
// 5. APPLICATION OFFER MODELS
// ==========================================

export type OfferType =
  | 'conditional'
  | 'unconditional';

export type OfferStatus =
  | 'issued'
  | 'accepted'
  | 'rejected'
  | 'expired'
  | 'confirmed'
  | 'withdrawn';

export interface OfferCondition {
  condition_id: string;
  condition_text: string;
  is_met: boolean;
  met_at: string | null;
  verified_by: string | null;
  proof_url: string | null;
}

export interface OfferFinancials {
  tuition_fee_currency: string;
  annual_tuition_fee: number;
  total_course_fee: number;
  deposit_required: boolean;
  deposit_amount: number;
  deposit_currency: string;
  deposit_deadline: string | null;
  deposit_paid: boolean;
  deposit_paid_at: string | null;
  deposit_payment_reference: string | null;
  scholarship_granted: boolean;
  scholarship_amount: number;
  scholarship_notes?: string;
}

export interface OfferLetter {
  file_url: string;
  file_name: string;
  issued_date: string;
  expiry_date: string;
}

export interface StudentAcceptance {
  status: 'pending' | 'accepted' | 'rejected';
  accepted_at: string | null;
  signed_offer_url: string | null;
  rejection_reason?: string | null;
  actioned_by_name?: string | null;
}

export interface ApplicationOffer {
  _id?: string;
  offer_id: string;
  application_id: string;
  student_lead_id: string;
  agency_id: string;
  source_agency_id?: string;
  processing_agency_id?: string;
  issued_by_type?: 'INTERNAL_DESK' | 'AGENCY_DESK';
  issued_by_officer_id?: string | null;
  issued_by_officer_name?: string | null;
  collaboration_id?: string | null;
  university_id: string;
  university_name: string;
  course_name: string;
  degree_type: string;
  intake: string;
  offer_type: OfferType;
  conditions: OfferCondition[];
  financials: OfferFinancials;
  offer_letter: OfferLetter;
  student_acceptance: StudentAcceptance;
  status: OfferStatus;
  status_history: Array<{
    previous_status: string | null;
    new_status: string;
    changed_by_member_id: string;
    changed_by_agency_id: string;
    changed_by_name: string;
    timestamp: string;
    remarks: string;
  }>;
  created_at?: string;
  updated_at?: string;
  application?: UniversityApplication;
  student_lead?: AgencyStudentLead;
}

// ==========================================
// 6. BILATERAL COLLABORATION MODELS
// ==========================================

export type CollaborationStatus =
  | 'draft'
  | 'requested'
  | 'under_review'
  | 'negotiation'
  | 'agreement_pending'
  | 'accepted'
  | 'active'
  | 'completed'
  | 'rejected'
  | 'cancelled'
  | 'disputed';

export type PaymentMilestone =
  | 'ON_OFFER'
  | 'ON_VISA'
  | 'ON_ENROLMENT'
  | 'ON_COMMISSION_RECEIVED';

export interface CounterProposal {
  _id?: string;
  proposed_by_agency_id: string;
  source_agency_share_percentage: number;
  processing_agency_share_percentage: number;
  service_fee_usd: number;
  notes: string;
  proposed_at: string;
}

export interface CollaborationTimelineEvent {
  _id?: string;
  action: string;
  performed_by_agency_id: string;
  performed_by_member_id: string;
  performed_by_name: string;
  timestamp: string;
  notes: string;
}

export interface AgencyCollaboration {
  _id?: string;
  collaboration_id: string;
  source_agency_id: string;
  processing_agency_id: string;
  student_lead_id: string;
  partnership_id: string;
  university_id: string;
  university_name: string;
  course_id?: string | null;
  course_name: string;
  intake: string;
  application_scope: {
    responsibilities_source_agency: string[];
    responsibilities_processing_agency: string[];
    special_instructions?: string;
  };
  commercial_terms: {
    total_expected_commission_usd: number;
    source_agency_share_percentage: number;
    processing_agency_share_percentage: number;
    service_fee_usd: number;
    payment_milestone: PaymentMilestone;
  };
  status: CollaborationStatus;
  rejection_reason?: string | null;
  cancellation_reason?: string | null;
  counter_proposals: CounterProposal[];
  agreement_acceptance: {
    source_agency_accepted: boolean;
    source_agency_accepted_at: string | null;
    source_agency_accepted_by: string | null;
    processing_agency_accepted: boolean;
    processing_agency_accepted_at: string | null;
    processing_agency_accepted_by: string | null;
  };
  student_consent_verified: boolean;
  timeline: CollaborationTimelineEvent[];
  created_at?: string;
  updated_at?: string;
  student_lead?: AgencyStudentLead;
}

// ==========================================
// 7. UNIVERSITY PARTNERSHIP MODELS
// ==========================================

export type PartnershipStatus = 'active' | 'suspended' | 'inactive';

export type PartnershipVerificationStatus =
  | 'pending_verification'
  | 'verified'
  | 'rejected'
  | 'expired'
  | 'suspended';

export type PartnershipType =
  | 'DIRECT_REPRESENTATIVE'
  | 'REGIONAL_OFFICE'
  | 'SUPER_AGENT'
  | 'AUTHORIZED_PARTNER';

export interface ProofDocument {
  _id?: string;
  title: string;
  document_type:
    | 'AUTHORIZATION_LETTER'
    | 'REPRESENTATION_AGREEMENT'
    | 'MOU'
    | 'CERTIFICATE_OF_APPOINTMENT'
    | 'OTHER';
  file_url: string;
  file_name?: string;
  uploaded_at?: string;
}

export interface AgencyUniversityPartnership {
  _id?: string;
  partnership_id: string;
  agency_id: string;
  university_id: string;
  university_name: string;
  university_slug?: string;
  country: string;
  campus?: string;
  course_id?: string | null;
  course_name: string;
  degree_type: string;
  partnership_type: PartnershipType;
  verification_status: PartnershipVerificationStatus;
  status: PartnershipStatus;
  validity_start_date: string;
  validity_end_date: string;
  supported_intakes: string[];
  application_availability: {
    is_available: boolean;
    turnaround_days: number;
    processing_fee_usd: number;
    service_notes?: string;
  };
  proof_documents: ProofDocument[];
  rejection_reason?: string | null;
  suspension_reason?: string | null;
  verified_by?: string | null;
  verified_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

// ==========================================
// 8. COUNSELLOR PERFORMANCE MODELS
// ==========================================

export interface CounsellorPerformanceMetrics {
  total_students: number;
  new_leads: number;
  in_counseling: number;
  documents_pending: number;
  shortlisted: number;
  application_submitted: number;
  admitted: number;
}

export interface CounsellorWorkloadItem extends AgencyMember {
  workload: {
    total_leads: number;
    active_leads: number;
  };
}

// ==========================================
// 9. CENTRAL ADMISSIONS DESK MODELS
// ==========================================

export type InternalOpsRole =
  | 'SUPER_ADMIN'
  | 'OPS_LEAD'
  | 'ADMISSIONS_OFFICER'
  | 'COMPLIANCE_VERIFIER';

export interface InternalOpsStaff {
  _id?: string;
  staff_id: string;
  email: string;
  full_name: string;
  role: InternalOpsRole;
  is_active: boolean;
  last_login_at?: string | null;
}

export interface CentralQueueItem extends UniversityApplication {
  days_in_queue: number;
  readiness: {
    mandatory_docs_count: number;
    uploaded_docs_count: number;
    verified_docs_count: number;
    is_ready_for_dispatch: boolean;
  };
  student?: {
    lead_id: string;
    full_name: string;
    email: string;
    phone: string;
    nationality: string;
    neet_status: string | null;
    neet_score: number | null;
  } | null;
}

export interface CentralQueueResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  queue: CentralQueueItem[];
}

export interface CentralQueueFilterParams {
  status?: string;
  university_id?: string;
  intake?: string;
  priority?: 'standard' | 'urgent' | 'critical';
  assigned_officer_id?: string;
  agency_id?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AssignApplicationPayload {
  assigned_officer_id?: string;
  priority?: 'standard' | 'urgent' | 'critical';
}

export interface CentralVerifyDocumentPayload {
  document_type: string;
  status: 'verified' | 'rejected';
  rejection_reason?: string;
}

export interface DispatchToUniversityPayload {
  university_submission_reference?: string;
  university_portal_url?: string;
  notes?: string;
}

export interface CentralIssueOfferPayload {
  offer_type: OfferType;
  conditions?: Array<{
    condition_id?: string;
    condition_text: string;
    is_met?: boolean;
  }>;
  financials: Partial<OfferFinancials>;
  offer_letter: OfferLetter;
  remarks?: string;
}

