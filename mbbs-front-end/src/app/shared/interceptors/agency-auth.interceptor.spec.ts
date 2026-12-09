import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { agencyAuthInterceptor, isAgencyApiRequest, isPublicAgencyEndpoint } from './agency-auth.interceptor';
import { AgencyTokenService } from '../../agencies/services/agency-token.service';

describe('agencyAuthInterceptor', () => {
  let httpClient: HttpClient;
  let httpTestingController: HttpTestingController;
  let tokenService: AgencyTokenService;
  let routerNavigateSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    routerNavigateSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        AgencyTokenService,
        {
          provide: Router,
          useValue: { navigate: routerNavigateSpy }
        },
        provideHttpClient(withInterceptors([agencyAuthInterceptor])),
        provideHttpClientTesting()
      ]
    });

    httpClient = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
    tokenService = TestBed.inject(AgencyTokenService);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.clear();
  });

  it('should identify agency API endpoints and public auth routes correctly', () => {
    expect(isAgencyApiRequest('/api/v1/agency/students')).toBe(true);
    expect(isAgencyApiRequest('/api/v1/applications/app_123')).toBe(true);
    expect(isAgencyApiRequest('/api/v1/student-prep/tests')).toBe(false);

    expect(isPublicAgencyEndpoint('/auth/agency/login')).toBe(true);
    expect(isPublicAgencyEndpoint('/auth/agency/refresh-token')).toBe(true);
    expect(isPublicAgencyEndpoint('/api/v1/agency/students')).toBe(false);
  });

  it('should attach Bearer token and withCredentials to protected agency requests', () => {
    tokenService.updateAccessToken('test_jwt_bearer_token');

    httpClient.get('/api/v1/agency/students').subscribe();

    const req = httpTestingController.expectOne('/api/v1/agency/students');
    expect(req.request.headers.get('Authorization')).toBe('Bearer test_jwt_bearer_token');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ status: 'success', data: [] });
  });

  it('should not attach Bearer token to public login endpoint', () => {
    tokenService.updateAccessToken('test_jwt_bearer_token');

    httpClient.post('/api/v1/auth/agency/login', { email: 'a@b.com' }).subscribe();

    const req = httpTestingController.expectOne('/api/v1/auth/agency/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.withCredentials).toBe(true);
    req.flush({ status: 'success' });
  });

  it('should pass non-agency requests through untouched', () => {
    tokenService.updateAccessToken('test_jwt_bearer_token');

    httpClient.get('/api/v1/public/home').subscribe();

    const req = httpTestingController.expectOne('/api/v1/public/home');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.withCredentials).toBe(false);
    req.flush({ ok: true });
  });
});
