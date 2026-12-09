import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AgencyAuthService } from './agency-auth.service';
import { AgencyTokenService } from './agency-token.service';
import { environment } from '../../../environments/environment';
import { AgencyAuthResponseData, AgencyMember, ApiResponse } from '../../shared/models/b2b-api.models';

describe('AgencyAuthService', () => {
  let service: AgencyAuthService;
  let httpTestingController: HttpTestingController;
  let tokenService: AgencyTokenService;

  const baseUrl = `${environment.apiBaseUrl || '/api/v1'}/auth/agency`;

  const mockUser = {
    id: 'user_123',
    _id: 'user_123',
    agency_id: 'agency_456',
    email: 'test@agency.com',
    full_name: 'Test Counsellor',
    role: 'AGENCY_COUNSELOR' as const,
    status: 'ACTIVE' as const,
    is_active: true,
    created_at: new Date().toISOString()
  };

  const mockAuthResponse: ApiResponse<AgencyAuthResponseData> = {
    status: 'success',
    message: 'Login successful',
    data: {
      token: 'mock_jwt_access',
      refreshToken: 'mock_jwt_refresh',
      user: mockUser,
      agency: {
        agency_id: 'agency_456',
        brand_name: 'Test Agency',
        legal_business_name: 'TA Pvt Ltd',
        verification_status: 'verified',
        status: 'active'
      }
    }
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        AgencyAuthService,
        AgencyTokenService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AgencyAuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
    tokenService = TestBed.inject(AgencyTokenService);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.clear();
  });

  it('should authenticate user and set session in token service', () => {
    service.login({ email: 'test@agency.com', password: 'Password@123' }).subscribe(response => {
      expect(response.status).toBe('success');
      expect(response.data?.token).toBe('mock_jwt_access');
      expect(tokenService.isAuthenticated()).toBe(true);
      expect(tokenService.currentUser()?.email).toBe('test@agency.com');
    });

    const req = httpTestingController.expectOne(`${baseUrl}/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'test@agency.com', password: 'Password@123' });

    req.flush(mockAuthResponse);
  });

  it('should call refreshToken endpoint and update token', () => {
    tokenService.setAuthSession('old_token', 'mock_jwt_refresh', mockUser, null);

    const refreshResponse: ApiResponse<{ token: string; refreshToken: string; user: AgencyMember }> = {
      status: 'success',
      message: 'Token refreshed',
      data: {
        token: 'new_jwt_access',
        refreshToken: 'new_jwt_refresh',
        user: mockUser
      }
    };

    service.refreshToken('mock_jwt_refresh').subscribe(res => {
      expect(res.data?.token).toBe('new_jwt_access');
      expect(tokenService.accessToken()).toBe('new_jwt_access');
    });

    const req = httpTestingController.expectOne(`${baseUrl}/refresh-token`);
    expect(req.request.method).toBe('POST');
    req.flush(refreshResponse);
  });

  it('should handle requestPasswordReset', () => {
    service.forgotPassword('test@agency.com').subscribe(res => {
      expect(res.status).toBe('success');
    });

    const req = httpTestingController.expectOne(`${baseUrl}/forgot-password`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'test@agency.com' });
    req.flush({ status: 'success', message: 'Reset email dispatched' });
  });
});
