import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AgencyMember,
  ApiResponse,
  CounsellorPerformanceMetrics,
  CounsellorWorkloadItem
} from '../../shared/models/b2b-api.models';

export interface CreateCounsellorPayload {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  designation?: string;
}

export interface ReassignStudentsPayload {
  fromCounsellorId?: string;
  toCounsellorId: string;
  leadIds: string[];
}

export interface ReassignResult {
  from_counsellor_id: string | null;
  to_counsellor_id: string;
  reassigned_count: number;
}

@Injectable({
  providedIn: 'root'
})
export class AgencyCounsellorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl || '/api/v1'}/agency/counsellors`;

  /**
   * 1. List counsellors with caseload
   * GET /api/v1/agency/counsellors
   */
  listCounsellors(): Observable<ApiResponse<{ total: number; counsellors: CounsellorWorkloadItem[] }>> {
    return this.http.get<ApiResponse<{ total: number; counsellors: CounsellorWorkloadItem[] }>>(this.baseUrl);
  }

  /**
   * 2. Create counsellor
   * POST /api/v1/agency/counsellors
   */
  createCounsellor(payload: CreateCounsellorPayload): Observable<ApiResponse<{ counsellor: AgencyMember }>> {
    return this.http.post<ApiResponse<{ counsellor: AgencyMember }>>(this.baseUrl, payload);
  }

  /**
   * 3. Reassign students between counsellors
   * POST /api/v1/agency/counsellors/reassign
   */
  reassignStudents(payload: ReassignStudentsPayload): Observable<ApiResponse<ReassignResult>> {
    return this.http.post<ApiResponse<ReassignResult>>(`${this.baseUrl}/reassign`, payload);
  }

  /**
   * 4. Counsellor performance
   * GET /api/v1/agency/counsellors/:counsellorId/performance
   */
  getCounsellorPerformance(counsellorId: string): Observable<ApiResponse<{
    counsellor: AgencyMember;
    performance: CounsellorPerformanceMetrics;
  }>> {
    return this.http.get<ApiResponse<{
      counsellor: AgencyMember;
      performance: CounsellorPerformanceMetrics;
    }>>(`${this.baseUrl}/${counsellorId}/performance`);
  }

  /**
   * 5. Toggle status
   * PATCH /api/v1/agency/counsellors/:counsellorId/status
   */
  updateCounsellorStatus(counsellorId: string, isActive: boolean): Observable<ApiResponse<{ counsellor: AgencyMember }>> {
    return this.http.patch<ApiResponse<{ counsellor: AgencyMember }>>(
      `${this.baseUrl}/${counsellorId}/status`,
      { is_active: isActive }
    );
  }
}
