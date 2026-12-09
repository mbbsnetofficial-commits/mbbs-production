export interface ExpertLead {
  _id?: string;
  phone: string;
  country_code?: string;
  full_phone?: string;
  source?: string;
  status?: 'pending' | 'contacted' | 'in_discussion' | 'converted' | 'closed' | string;
  notes?: string;
  ip_address?: string;
  user_agent?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ExpertLeadResponse {
  status: string;
  message: string;
  data?: ExpertLead;
}

export interface AdminExpertLeadsResponse {
  status: string;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: ExpertLead[];
}

/**
 * Phone object expected by the PeopleIndex website-enquiries webhook.
 */
export interface PeopleIndexEnquiryPhone {
  country_code: string;
  number: string;
}

/**
 * Optional metadata passed from enquiry forms (such as agency partnership or masterclass forms)
 * to enrich both the primary CSE lead payload and the PeopleIndex webhook payload.
 */
export interface PeopleIndexEnquiryOptions {
  name?: string;
  email?: string;
  formLabel?: string;
}

/**
 * Exact JSON payload schema expected by POST /api/integrations/website-enquiries.
 */
export interface PeopleIndexEnquiryPayload {
  external_id: string;
  name: string;
  phone: PeopleIndexEnquiryPhone;
  email?: string;
  comments: string;
}

export interface PeopleIndexWebhookResponse {
  lead_id?: string;
  result?: string;
  branch?: string;
  request_id?: string;
  ok?: boolean;
  dry_run?: boolean;
  error?: string;
}
