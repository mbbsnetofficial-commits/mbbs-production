import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AgencyAuthResponseData,
  AgencyMember,
  AgencyProfile,
  AgencyRole,
  ApiResponse
} from '../../shared/models/b2b-api.models';
import { AgencyTokenService } from './agency-token.service';

export interface AgencyLoginPayload {
  email: string;
  password: string;
  agency_id?: string;
}

export interface AgencyInvitePayload {
  email: string;
  agency_id?: string;
  role?: AgencyRole;
  full_name: string;
  phone?: string;
  designation?: string;
}

export interface AgencySetPasswordPayload {
  token: string;
  new_password: string;
}

export interface AgencyResetPasswordPayload {
  token: string;
  new_password: string;
}

@Injectable({
  providedIn: 'root'
})
export class AgencyAuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(AgencyTokenService);
  private readonly baseUrl = `${environment.apiBaseUrl || '/api/v1'}/auth/agency`;

  /**
   * 1. Member Login
   * POST /api/v1/auth/agency/login
   */
  login(payload: AgencyLoginPayload): Observable<ApiResponse<AgencyAuthResponseData>> {
    return this.http
      .post<ApiResponse<AgencyAuthResponseData>>(`${this.baseUrl}/login`, payload, {
        withCredentials: true
      })
      .pipe(
        tap((res) => {
          if (res?.data?.token && res?.data?.user) {
            this.tokenService.setAuthSession(
              res.data.token,
              res.data.refreshToken,
              res.data.user as AgencyMember,
              res.data.agency
            );
          }
        })
      );
  }

  /**
   * 2. Refresh Token
   * POST /api/v1/auth/agency/refresh-token
   */
  refreshToken(refreshToken?: string): Observable<ApiResponse<{ token: string; refreshToken: string; user: AgencyMember }>> {
    const body = refreshToken ? { refreshToken } : {};
    return this.http
      .post<ApiResponse<{ token: string; refreshToken: string; user: AgencyMember }>>(
        `${this.baseUrl}/refresh-token`,
        body,
        { withCredentials: true }
      )
      .pipe(
        tap((res) => {
          if (res?.data?.token) {
            this.tokenService.updateAccessToken(res.data.token, res.data.refreshToken);
            if (res.data.user) {
              this.tokenService.updateCurrentUser(res.data.user);
            }
          }
        })
      );
  }

  /**
   * 3. Member Logout
   * POST /api/v1/auth/agency/logout
   */
  logout(): Observable<ApiResponse<void>> {
    return this.http
      .post<ApiResponse<void>>(`${this.baseUrl}/logout`, {}, { withCredentials: true })
      .pipe(
        tap({
          next: () => this.tokenService.clearSession(),
          error: () => this.tokenService.clearSession()
        })
      );
  }

  /**
   * 4. Request Credentials / Invite Member
   * POST /api/v1/auth/agency/request-credentials
   */
  requestCredentials(payload: AgencyInvitePayload): Observable<ApiResponse<{
    member: AgencyMember;
    invitation_token: string;
    invite_link: string;
    expires_at: string;
  }>> {
    return this.http.post<ApiResponse<{
      member: AgencyMember;
      invitation_token: string;
      invite_link: string;
      expires_at: string;
    }>>(`${this.baseUrl}/request-credentials`, payload);
  }

  /**
   * 5. Set Password / Activate Account via token
   * POST /api/v1/auth/agency/set-password
   */
  setPassword(payload: AgencySetPasswordPayload): Observable<ApiResponse<AgencyAuthResponseData>> {
    return this.http
      .post<ApiResponse<AgencyAuthResponseData>>(`${this.baseUrl}/set-password`, payload, {
        withCredentials: true
      })
      .pipe(
        tap((res) => {
          if (res?.data?.token && res?.data?.user) {
            this.tokenService.setAuthSession(
              res.data.token,
              res.data.refreshToken,
              res.data.user as AgencyMember,
              res.data.agency
            );
          }
        })
      );
  }

  /**
   * 6. Forgot Password
   * POST /api/v1/auth/agency/forgot-password
   */
  forgotPassword(email: string): Observable<ApiResponse<{ reset_token?: string; reset_link?: string; expires_at?: string }>> {
    return this.http.post<ApiResponse<{ reset_token?: string; reset_link?: string; expires_at?: string }>>(
      `${this.baseUrl}/forgot-password`,
      { email }
    );
  }

  /**
   * 7. Reset Password
   * POST /api/v1/auth/agency/reset-password
   */
  resetPassword(payload: AgencyResetPasswordPayload): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.baseUrl}/reset-password`, payload);
  }
}
