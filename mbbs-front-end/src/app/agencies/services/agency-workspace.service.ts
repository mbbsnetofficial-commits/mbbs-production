import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AgencyDashboardSummary,
  AgencyMember,
  AgencyProfile,
  ApiResponse,
  KycDocument
} from '../../shared/models/b2b-api.models';
import { AgencyTokenService } from './agency-token.service';

export interface UploadKycPayload {
  document_type: string;
  title: string;
  file_url: string;
  file_name?: string;
  file_size_bytes?: number;
  mime_type?: string;
}

export interface AddTeamMemberPayload {
  email: string;
  password?: string;
  full_name: string;
  phone?: string;
  designation?: string;
  role?: string;
  permissions?: string[];
}

export interface UpdateTeamMemberPayload {
  role?: string;
  designation?: string;
  phone?: string;
  is_active?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AgencyWorkspaceService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(AgencyTokenService);
  private readonly baseUrl = `${environment.apiBaseUrl || '/api/v1'}/agencies`;

  /**
   * 1. Get Agency Profile
   * GET /api/v1/agencies/profile
   */
  getProfile(): Observable<ApiResponse<{ agency: AgencyProfile }>> {
    return this.http.get<ApiResponse<{ agency: AgencyProfile }>>(`${this.baseUrl}/profile`).pipe(
      tap((res) => {
        if (res?.data?.agency) {
          this.tokenService.updateCurrentAgency(res.data.agency);
        }
      })
    );
  }

  /**
   * 2. Update Agency Profile
   * PUT /api/v1/agencies/profile
   */
  updateProfile(updates: Partial<AgencyProfile>): Observable<ApiResponse<{ agency: AgencyProfile }>> {
    return this.http.put<ApiResponse<{ agency: AgencyProfile }>>(`${this.baseUrl}/profile`, updates).pipe(
      tap((res) => {
        if (res?.data?.agency) {
          this.tokenService.updateCurrentAgency(res.data.agency);
        }
      })
    );
  }

  /**
   * 3. Upload KYC Document
   * POST /api/v1/agencies/documents
   */
  uploadKycDocument(payload: UploadKycPayload): Observable<ApiResponse<{ agency: AgencyProfile }>> {
    return this.http.post<ApiResponse<{ agency: AgencyProfile }>>(`${this.baseUrl}/documents`, payload).pipe(
      tap((res) => {
        if (res?.data?.agency) {
          this.tokenService.updateCurrentAgency(res.data.agency);
        }
      })
    );
  }

  /**
   * 4. Get Team Members
   * GET /api/v1/agencies/team
   */
  getTeamMembers(): Observable<ApiResponse<{ members: AgencyMember[] }>> {
    return this.http.get<ApiResponse<{ members: AgencyMember[] }>>(`${this.baseUrl}/team`);
  }

  /**
   * 5. Add Team Member Directly
   * POST /api/v1/agencies/team
   */
  addTeamMember(payload: AddTeamMemberPayload): Observable<ApiResponse<{ member: AgencyMember }>> {
    return this.http.post<ApiResponse<{ member: AgencyMember }>>(`${this.baseUrl}/team`, payload);
  }

  /**
   * 6. Update Team Member
   * PATCH /api/v1/agencies/team/:memberId
   */
  updateTeamMember(memberId: string, updates: UpdateTeamMemberPayload): Observable<ApiResponse<{ member: AgencyMember }>> {
    return this.http.patch<ApiResponse<{ member: AgencyMember }>>(`${this.baseUrl}/team/${memberId}`, updates);
  }

  /**
   * 7. Get Dashboard Summary
   * GET /api/v1/agencies/dashboard
   */
  getDashboard(): Observable<ApiResponse<{ dashboard: AgencyDashboardSummary }>> {
    return this.http.get<ApiResponse<{ dashboard: AgencyDashboardSummary }>>(`${this.baseUrl}/dashboard`);
  }
}
