import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AcademicProfile,
  AgencyStudentLead,
  ApiResponse,
  CounsellorNote,
  LeadStatus,
  PaginatedResult,
  StudentConsent,
  TargetPreferences
} from '../../shared/models/b2b-api.models';

export interface RegisterLeadPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  country_code?: string;
  date_of_birth?: string | null;
  gender?: 'male' | 'female' | 'other';
  nationality?: string;
  passport_number?: string | null;
  academic_profile?: Partial<AcademicProfile>;
  target_preferences?: Partial<TargetPreferences>;
  student_consent?: Partial<StudentConsent>;
  assigned_counsellor_id?: string | null;
}

export interface UpdateLeadPayload extends Partial<RegisterLeadPayload> {
  lead_status?: LeadStatus;
}

export interface LeadFilterParams {
  lead_status?: string;
  search?: string;
  counsellor_id?: string;
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AgencyLeadService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl || '/api/v1'}/agency/students`;

  /**
   * 1. List student leads
   * GET /api/v1/agency/students
   */
  listLeads(params?: LeadFilterParams): Observable<ApiResponse<PaginatedResult<AgencyStudentLead>>> {
    let httpParams = new HttpParams();
    if (params?.lead_status) httpParams = httpParams.set('lead_status', params.lead_status);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.counsellor_id) httpParams = httpParams.set('counsellor_id', params.counsellor_id);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.http.get<ApiResponse<PaginatedResult<AgencyStudentLead>>>(this.baseUrl, {
      params: httpParams
    });
  }

  /**
   * 2. Get lead by ID
   * GET /api/v1/agency/students/:leadId
   */
  getLeadById(leadId: string): Observable<ApiResponse<{ lead: AgencyStudentLead }>> {
    return this.http.get<ApiResponse<{ lead: AgencyStudentLead }>>(`${this.baseUrl}/${leadId}`);
  }

  /**
   * 3. Register a new student lead
   * POST /api/v1/agency/students
   */
  registerLead(payload: RegisterLeadPayload): Observable<ApiResponse<{ lead: AgencyStudentLead }>> {
    return this.http.post<ApiResponse<{ lead: AgencyStudentLead }>>(this.baseUrl, payload);
  }

  /**
   * 4. Update student lead
   * PUT /api/v1/agency/students/:leadId
   */
  updateLead(leadId: string, payload: UpdateLeadPayload): Observable<ApiResponse<{ lead: AgencyStudentLead }>> {
    return this.http.put<ApiResponse<{ lead: AgencyStudentLead }>>(`${this.baseUrl}/${leadId}`, payload);
  }

  /**
   * 5. Add counseling session note
   * POST /api/v1/agency/students/:leadId/notes
   */
  addCounsellorNote(leadId: string, note: string): Observable<ApiResponse<{ notes: CounsellorNote[] }>> {
    return this.http.post<ApiResponse<{ notes: CounsellorNote[] }>>(`${this.baseUrl}/${leadId}/notes`, { note });
  }

  /**
   * 6. Revoke student representation consent
   * POST /api/v1/agency/students/:leadId/consent/revoke
   */
  revokeConsent(leadId: string, payload?: { reason?: string; ip_address?: string }): Observable<ApiResponse<{ lead: AgencyStudentLead }>> {
    return this.http.post<ApiResponse<{ lead: AgencyStudentLead }>>(
      `${this.baseUrl}/${leadId}/consent/revoke`,
      payload || {}
    );
  }
}
