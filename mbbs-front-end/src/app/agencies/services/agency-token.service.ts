import { Injectable, computed, signal } from '@angular/core';
import { AgencyMember, AgencyProfile, AgencyRole } from '../../shared/models/b2b-api.models';

const ACCESS_TOKEN_KEY = 'mbbs_agency_access_token';
const REFRESH_TOKEN_KEY = 'mbbs_agency_refresh_token';
const USER_KEY = 'mbbs_agency_user';
const AGENCY_KEY = 'mbbs_agency_profile';

@Injectable({
  providedIn: 'root'
})
export class AgencyTokenService {
  readonly currentUser = signal<AgencyMember | null>(this.loadUserFromStorage());
  readonly currentAgency = signal<Partial<AgencyProfile> | null>(this.loadAgencyFromStorage());
  readonly accessToken = signal<string | null>(this.loadTokenFromStorage(ACCESS_TOKEN_KEY));
  readonly refreshToken = signal<string | null>(this.loadTokenFromStorage(REFRESH_TOKEN_KEY));

  readonly isAuthenticated = computed(() => !!this.accessToken());
  readonly userRole = computed<AgencyRole | null>(() => this.currentUser()?.role ?? null);
  readonly isOwnerOrAdmin = computed(() => {
    const role = this.userRole();
    return role === 'AGENCY_OWNER' || role === 'AGENCY_ADMIN';
  });

  setAuthSession(
    token: string,
    refreshToken: string,
    user: AgencyMember,
    agency: Partial<AgencyProfile> | null
  ): void {
    this.accessToken.set(token);
    this.refreshToken.set(refreshToken);
    this.currentUser.set(user);
    this.currentAgency.set(agency);

    if (this.isBrowser()) {
      localStorage.setItem(ACCESS_TOKEN_KEY, token);
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      if (agency) {
        localStorage.setItem(AGENCY_KEY, JSON.stringify(agency));
      } else {
        localStorage.removeItem(AGENCY_KEY);
      }
    }
  }

  updateAccessToken(token: string, refreshToken?: string): void {
    this.accessToken.set(token);
    if (this.isBrowser()) {
      localStorage.setItem(ACCESS_TOKEN_KEY, token);
    }
    if (refreshToken) {
      this.refreshToken.set(refreshToken);
      if (this.isBrowser()) {
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      }
    }
  }

  updateCurrentUser(user: AgencyMember): void {
    this.currentUser.set(user);
    if (this.isBrowser()) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  }

  updateCurrentAgency(agency: Partial<AgencyProfile>): void {
    this.currentAgency.set(agency);
    if (this.isBrowser()) {
      localStorage.setItem(AGENCY_KEY, JSON.stringify(agency));
    }
  }

  clearSession(): void {
    this.accessToken.set(null);
    this.refreshToken.set(null);
    this.currentUser.set(null);
    this.currentAgency.set(null);

    if (this.isBrowser()) {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(AGENCY_KEY);
    }
  }

  getAccessToken(): string | null {
    return this.accessToken();
  }

  getRefreshToken(): string | null {
    return this.refreshToken();
  }

  private loadTokenFromStorage(key: string): string | null {
    if (!this.isBrowser()) return null;
    return localStorage.getItem(key);
  }

  private loadUserFromStorage(): AgencyMember | null {
    if (!this.isBrowser()) return null;
    try {
      const data = localStorage.getItem(USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  private loadAgencyFromStorage(): Partial<AgencyProfile> | null {
    if (!this.isBrowser()) return null;
    try {
      const data = localStorage.getItem(AGENCY_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  private isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }
}
