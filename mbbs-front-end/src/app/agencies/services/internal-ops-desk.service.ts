import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  ApplicationOffer,
  AssignApplicationPayload,
  CentralIssueOfferPayload,
  CentralQueueFilterParams,
  CentralQueueResponse,
  CentralVerifyDocumentPayload,
  ChecklistDocument,
  DispatchToUniversityPayload,
  InternalOpsStaff,
  UniversityApplication
} from '../../shared/models/b2b-api.models';

const INTERNAL_OPS_TOKEN_KEY = 'mbbs_internal_ops_token';
const INTERNAL_OPS_REFRESH_KEY = 'mbbs_internal_ops_refresh';
const INTERNAL_OPS_STAFF_KEY = 'mbbs_internal_ops_staff';

@Injectable({
  providedIn: 'root'
})
export class InternalOpsDeskService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl || '/api/v1'}/internal/ops`;

  public readonly currentStaff = signal<InternalOpsStaff | null>(this.getStoredStaff());
  public readonly isAuthenticated = signal<boolean>(Boolean(this.getStoredToken()));

  // ==========================================
  // TOKEN & SESSION MANAGEMENT
  // ==========================================

  getStoredToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(INTERNAL_OPS_TOKEN_KEY);
  }

  getStoredRefreshToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(INTERNAL_OPS_REFRESH_KEY);
  }

  getStoredStaff(): InternalOpsStaff | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const item = localStorage.getItem(INTERNAL_OPS_STAFF_KEY);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  }

  setInternalSession(token: string, refreshToken?: string, staff?: InternalOpsStaff): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(INTERNAL_OPS_TOKEN_KEY, token);
    if (refreshToken) {
      localStorage.setItem(INTERNAL_OPS_REFRESH_KEY, refreshToken);
    }
    if (staff) {
      localStorage.setItem(INTERNAL_OPS_STAFF_KEY, JSON.stringify(staff));
      this.currentStaff.set(staff);
    }
    this.isAuthenticated.set(true);
  }

  clearInternalSession(): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(INTERNAL_OPS_TOKEN_KEY);
    localStorage.removeItem(INTERNAL_OPS_REFRESH_KEY);
    localStorage.removeItem(INTERNAL_OPS_STAFF_KEY);
    this.currentStaff.set(null);
    this.isAuthenticated.set(false);
  }

  // ==========================================
  // 1. AUTHENTICATION ENDPOINTS
  // ==========================================

  /**
   * POST /api/v1/internal/ops/auth/login
   * Authenticate internal admissions officer / ops lead
   */
  login(credentials: { email: string; password: string }): Observable<ApiResponse<{
    staff: InternalOpsStaff;
    token: string;
    refreshToken: string;
  }>> {
    return this.http
      .post<ApiResponse<{
        staff: InternalOpsStaff;
        token: string;
        refreshToken: string;
      }>>(`${this.baseUrl}/auth/login`, credentials, { withCredentials: true })
      .pipe(
        tap((res) => {
          if (res.data?.token) {
            this.setInternalSession(res.data.token, res.data.refreshToken, res.data.staff);
          }
        })
      );
  }

  /**
   * GET /api/v1/internal/ops/auth/me
   * Get authenticated staff profile
   */
  getMe(): Observable<ApiResponse<{ staff: InternalOpsStaff }>> {
    return this.http
      .get<ApiResponse<{ staff: InternalOpsStaff }>>(`${this.baseUrl}/auth/me`, { withCredentials: true })
      .pipe(
        tap((res) => {
          if (res.data?.staff) {
            this.currentStaff.set(res.data.staff);
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(INTERNAL_OPS_STAFF_KEY, JSON.stringify(res.data.staff));
            }
          }
        })
      );
  }

  /**
   * POST /api/v1/internal/ops/auth/refresh-token
   * Refresh internal access token
   */
  refreshToken(): Observable<ApiResponse<{ token: string; refreshToken: string }>> {
    const refreshToken = this.getStoredRefreshToken();
    const body = refreshToken ? { refreshToken } : {};
    return this.http
      .post<ApiResponse<{ token: string; refreshToken: string }>>(`${this.baseUrl}/auth/refresh-token`, body, {
        withCredentials: true
      })
      .pipe(
        tap((res) => {
          if (res.data?.token) {
            this.setInternalSession(res.data.token, res.data.refreshToken);
          }
        })
      );
  }

  /**
   * POST /api/v1/internal/ops/auth/logout
   */
  logout(): Observable<ApiResponse<null>> {
    return this.http
      .post<ApiResponse<null>>(`${this.baseUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => this.clearInternalSession())
      );
  }

  // ==========================================
  // 2. CENTRAL ADMISSIONS FULFILLMENT DESK
  // ==========================================

  /**
   * 1. Central Admissions Queue (Triage & Filtering)
   * GET /api/v1/internal/ops/applications/queue
   */
  getCentralQueue(params?: CentralQueueFilterParams): Observable<ApiResponse<CentralQueueResponse>> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.university_id) httpParams = httpParams.set('university_id', params.university_id);
    if (params?.intake) httpParams = httpParams.set('intake', params.intake);
    if (params?.priority) httpParams = httpParams.set('priority', params.priority);
    if (params?.assigned_officer_id) httpParams = httpParams.set('assigned_officer_id', params.assigned_officer_id);
    if (params?.agency_id) httpParams = httpParams.set('agency_id', params.agency_id);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.http.get<ApiResponse<CentralQueueResponse>>(`${this.baseUrl}/applications/queue`, {
      params: httpParams,
      withCredentials: true
    });
  }

  /**
   * 2. Assign Application to Internal Admissions Officer
   * PATCH /api/v1/internal/ops/applications/:applicationId/assign
   */
  assignApplication(
    applicationId: string,
    payload: AssignApplicationPayload
  ): Observable<ApiResponse<{ application: UniversityApplication }>> {
    return this.http.patch<ApiResponse<{ application: UniversityApplication }>>(
      `${this.baseUrl}/applications/${applicationId}/assign`,
      payload,
      { withCredentials: true }
    );
  }

  /**
   * 3. Verify/Reject Student Checklist Document by Central Desk
   * PATCH /api/v1/internal/ops/applications/:applicationId/documents/verify
   */
  verifyChecklistDocument(
    applicationId: string,
    payload: CentralVerifyDocumentPayload
  ): Observable<ApiResponse<{ document_checklist: ChecklistDocument[]; application_status: string }>> {
    return this.http.patch<ApiResponse<{ document_checklist: ChecklistDocument[]; application_status: string }>>(
      `${this.baseUrl}/applications/${applicationId}/documents/verify`,
      payload,
      { withCredentials: true }
    );
  }

  /**
   * 4. Dispatch Student Application to Partner University
   * POST /api/v1/internal/ops/applications/:applicationId/dispatch
   */
  dispatchToUniversity(
    applicationId: string,
    payload: DispatchToUniversityPayload = {}
  ): Observable<ApiResponse<{ application: UniversityApplication }>> {
    return this.http.post<ApiResponse<{ application: UniversityApplication }>>(
      `${this.baseUrl}/applications/${applicationId}/dispatch`,
      payload,
      { withCredentials: true }
    );
  }

  /**
   * 5. Issue Official University Offer Letter from Central Fulfillment Desk
   * POST /api/v1/internal/ops/applications/:applicationId/offers
   */
  issueUniversityOffer(
    applicationId: string,
    payload: CentralIssueOfferPayload
  ): Observable<ApiResponse<{ offer: ApplicationOffer }>> {
    return this.http.post<ApiResponse<{ offer: ApplicationOffer }>>(
      `${this.baseUrl}/applications/${applicationId}/offers`,
      payload,
      { withCredentials: true }
    );
  }
}

