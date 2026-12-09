import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Register } from '../components/register/register';
import { Otp } from '../components/otp/otp';
import { API } from '../constants/api.constants';
import { environment } from '../../../../environments/environment';
import { hmacSha256Hex } from '../../../shared/utils/hmac.utils';

describe('Sign-Up to PeopleIndex Portal Onboarding Integration Flow', () => {
  let httpMock: HttpTestingController;
  let router: Router;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();

    fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      text: async () =>
        JSON.stringify({
          ok: true,
          lead_id: 'PI-L-onboarding-flow-1',
          result: 'created',
          branch: 'Chennai',
          source: 'Portal Onboarding',
          status: 'New',
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    TestBed.configureTestingModule({
      imports: [Register, Otp],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    sessionStorage.clear();
    localStorage.clear();
  });

  it('should create a signed PeopleIndex Portal Onboarding lead only after sign-up OTP succeeds and user is created', async () => {
    const routerSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    // Step 1: User submits Create Account form (/auth/register)
    const regFixture = TestBed.createComponent(Register);
    const registerComponent = regFixture.componentInstance;
    regFixture.detectChanges();

    registerComponent['registerForm'].controls.fullName.setValue('Priya Sharma');
    registerComponent['registerForm'].controls.countryCode.setValue('+91');
    registerComponent['registerForm'].controls.whatsappNumber.setValue('9876543210');
    registerComponent['registerForm'].controls.termsAccepted.setValue(true);

    registerComponent['register']();

    const signUpReq = httpMock.expectOne(environment.apiBaseUrl + API.AUTH.SIGN_UP);
    expect(signUpReq.request.method).toBe('POST');
    expect(signUpReq.request.body).toEqual({
      fullName: 'Priya Sharma',
      phoneNumber: '+919876543210',
    });

    signUpReq.flush({
      status: 'success',
      message: "We've sent a verification code to your WhatsApp.",
      data: { phoneNumber: '+919876543210', expiresInMinutes: 5 },
    });

    // Before OTP is verified, user is NOT created yet -> PeopleIndex must not be called
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(routerSpy).toHaveBeenCalledWith(['/auth/otp']);

    // Step 2: User enters WhatsApp OTP (/auth/otp) and creates account
    const otpFixture = TestBed.createComponent(Otp);
    const otpComponent = otpFixture.componentInstance;
    otpFixture.detectChanges();

    otpComponent['verificationForm'].controls.otp.setValue('4827');
    otpComponent['verifyOtp']();

    const verifyReq = httpMock.expectOne(environment.apiBaseUrl + API.AUTH.VERIFY_SIGN_UP_OTP);
    expect(verifyReq.request.method).toBe('POST');
    expect(verifyReq.request.body).toEqual({
      phoneNumber: '+919876543210',
      otp: '4827',
    });

    verifyReq.flush({
      status: 'success',
      message: 'Account created successfully.',
      data: {
        accessToken: 'jwt_access_123',
        refreshToken: 'jwt_refresh_123',
        student_id: 'stu_999',
        user: {
          id: 'u_999',
          student_id: 'stu_999',
          fullName: 'Priya Sharma',
          email: 'priya@example.com',
        },
      },
    });

    // Wait for async fetch promise inside switchMap to flush
    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    const [webhookUrl, options] = fetchSpy.mock.calls[0];
    expect(webhookUrl).toBe((environment as any).peopleIndexPortalOnboardingWebhookUrl);
    expect(options.method).toBe('POST');
    expect(options.credentials).toBe('omit');
    expect(options.keepalive).toBe(true);
    expect(options.headers['X-Intake-Key']).toBe(
      (environment as any).peopleIndexPortalOnboardingIntakeKey
    );

    const expectedSignature = hmacSha256Hex(
      (environment as any).peopleIndexPortalOnboardingSigningSecret,
      `${options.body}\n${options.headers['X-Intake-Timestamp']}`
    );
    expect(options.headers['X-Intake-Signature']).toBe(expectedSignature);

    const payload = JSON.parse(options.body);
    expect(payload.external_id).toMatch(/^mbbs-portal-onboarding-create-account-\d+-[a-z0-9]+$/);
    expect(payload.name).toBe('Priya Sharma');
    expect(payload.email).toBe('priya@example.com');
    expect(payload.phone).toEqual({ country_code: '91', number: '9876543210' });
    expect(payload.comments).toContain('Form: Portal Onboarding - Create Account');
    expect(payload.comments).toContain('Student ID: stu_999');

    await vi.waitFor(() => {
      expect(routerSpy).toHaveBeenCalledWith(['/dynamic/neet']);
    });
  });
});
