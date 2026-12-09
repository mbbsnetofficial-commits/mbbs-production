import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { Otp } from './otp';
import { AuthService } from '../../services/auth.service';
import { TokenService } from '../../services/token.service';
import { CseService } from '../../../../shared/services/cse.service';

describe('Otp', () => {
  let component: Otp;
  let fixture: ComponentFixture<Otp>;
  let authService: AuthService;
  let tokenService: TokenService;
  let cseService: CseService;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.setItem('pendingVerificationPhone', '+919444308959');
    sessionStorage.setItem('pendingFormattedPhone', '+91 94443 08959');
    sessionStorage.setItem('pendingFullName', 'Sanjay Kumar');
    sessionStorage.setItem('pendingAuthPurpose', 'login');

    await TestBed.configureTestingModule({
      imports: [Otp],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Otp);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService);
    tokenService = TestBed.inject(TokenService);
    cseService = TestBed.inject(CseService);
    router = TestBed.inject(Router);
    await fixture.whenStable();
  }, 30000);

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should verify login OTP and store tokens on success', () => {
    const verifySpy = vi.spyOn(authService, 'verifyLoginOtp').mockReturnValue(
      of({
        status: 'success',
        message: 'Login successful.',
        data: {
          accessToken: 'test_access_jwt',
          refreshToken: 'test_refresh_jwt',
          student_id: 'student_123',
          user: {
            id: 'u123',
            student_id: 'student_123',
            fullName: 'Sanjay Kumar',
            email: 'sanjay@example.com'
          }
        }
      })
    );
    const saveTokensSpy = vi.spyOn(tokenService, 'saveTokens');
    const saveUserSpy = vi.spyOn(tokenService, 'saveUser');
    const onboardingSpy = vi.spyOn(cseService, 'submitPortalOnboardingEnquiry');
    const routerSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component['verificationForm'].controls.otp.setValue('4827');
    component['verifyOtp']();

    expect(verifySpy).toHaveBeenCalledWith({
      phoneNumber: '+919444308959',
      otp: '4827'
    });
    expect(onboardingSpy).not.toHaveBeenCalled();
    expect(saveTokensSpy).toHaveBeenCalledWith('test_access_jwt', 'test_refresh_jwt', 'student_123', true);
    expect(saveUserSpy).toHaveBeenCalled();
    expect(routerSpy).toHaveBeenCalledWith(['/dynamic/neet']);
  });

  it('should verify registration OTP and create Portal Onboarding lead in PeopleIndex on success', () => {
    component['authPurpose'].set('register');
    sessionStorage.setItem('pendingCountryCode', '+91');
    sessionStorage.setItem('pendingPhoneDigits', '9444308959');

    const verifyRegSpy = vi.spyOn(authService, 'verifyRegisterOtp').mockReturnValue(
      of({
        status: 'success',
        message: 'Account created successfully.',
        data: {
          accessToken: 'reg_access_jwt',
          refreshToken: 'reg_refresh_jwt',
          student_id: 'student_456',
          user: {
            id: 'u456',
            student_id: 'student_456',
            fullName: 'Sanjay Kumar',
            email: 'sanjay@example.com'
          }
        }
      })
    );
    const onboardingSpy = vi
      .spyOn(cseService, 'submitPortalOnboardingEnquiry')
      .mockReturnValue(of({ lead_id: 'PI-L-signup-1', result: 'created' }));
    const routerSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component['verificationForm'].controls.otp.setValue('1234');
    component['verifyOtp']();

    expect(verifyRegSpy).toHaveBeenCalledWith({
      phoneNumber: '+919444308959',
      otp: '1234'
    });
    expect(onboardingSpy).toHaveBeenCalledWith('Sanjay Kumar', '9444308959', '+91', {
      email: 'sanjay@example.com',
      notes: 'Student Account Created via Sign Up (WhatsApp OTP Verified) | Student ID: student_456'
    });
    expect(sessionStorage.getItem('pendingCountryCode')).toBeNull();
    expect(sessionStorage.getItem('pendingPhoneDigits')).toBeNull();
    expect(routerSpy).toHaveBeenCalledWith(['/dynamic/neet']);
  });

  it('should still complete sign-up navigation cleanly if PeopleIndex onboarding webhook errors', () => {
    component['authPurpose'].set('register');
    sessionStorage.setItem('pendingCountryCode', '+91');
    sessionStorage.setItem('pendingPhoneDigits', '9444308959');

    vi.spyOn(authService, 'verifyRegisterOtp').mockReturnValue(
      of({
        status: 'success',
        message: 'Account created successfully.',
        data: {
          accessToken: 'reg_access_jwt',
          refreshToken: 'reg_refresh_jwt',
          student_id: 'student_456'
        }
      })
    );
    vi.spyOn(cseService, 'submitPortalOnboardingEnquiry').mockReturnValue(
      throwError(() => new Error('PeopleIndex temporary error'))
    );
    const routerSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component['verificationForm'].controls.otp.setValue('1234');
    component['verifyOtp']();

    expect(routerSpy).toHaveBeenCalledWith(['/dynamic/neet']);
  });

  it('should handle verification error message and not dispatch webhook on invalid OTP', () => {
    component['authPurpose'].set('register');
    vi.spyOn(authService, 'verifyRegisterOtp').mockReturnValue(
      throwError(() => ({
        error: { message: 'Incorrect verification code. Please try again.' }
      }))
    );
    const onboardingSpy = vi.spyOn(cseService, 'submitPortalOnboardingEnquiry');

    component['verificationForm'].controls.otp.setValue('0000');
    component['verifyOtp']();

    expect(onboardingSpy).not.toHaveBeenCalled();
    expect(component['errorMessage']()).toBe('Incorrect verification code. Please try again.');
  });

  it('should initialize resend timer to 60 seconds (1 minute) and format as 01:00', () => {
    expect(component['timerSeconds']()).toBe(60);
    expect(component['formattedTimer']()).toBe('01:00');
  });

  it('should not inflate resend timer to 5 minutes even if pendingOtpExpiresIn is 5', () => {
    sessionStorage.setItem('pendingOtpExpiresIn', '5');
    component.ngOnInit();
    expect(component['timerSeconds']()).toBe(60);
    expect(component['formattedTimer']()).toBe('01:00');
  });

  it('should resend OTP when requested and reset timer to 60 seconds', () => {
    component['timerSeconds'].set(0);
    const resendSpy = vi.spyOn(authService, 'resendOtp').mockReturnValue(
      of({
        status: 'success',
        message: "We've resent a verification code to your WhatsApp.",
        data: { phoneNumber: '+919444308959', expiresInMinutes: 5 }
      })
    );

    component['resendCode']();

    expect(resendSpy).toHaveBeenCalledWith({
      phoneNumber: '+919444308959',
      purpose: 'login'
    });
    expect(component['successMessage']()).toBe("We've resent a verification code to your WhatsApp.");
    expect(component['timerSeconds']()).toBe(60);
  });

  it('should set timer to retry_after_seconds when resend is rate-limited', () => {
    component['timerSeconds'].set(0);
    vi.spyOn(authService, 'resendOtp').mockReturnValue(
      throwError(() => ({
        error: {
          message: 'Please wait 15 seconds before requesting another code.',
          retry_after_seconds: 15
        }
      }))
    );

    component['resendCode']();

    expect(component['timerSeconds']()).toBe(15);
    expect(component['formattedTimer']()).toBe('00:15');
    expect(component['errorMessage']()).toContain('15 seconds');
  });
});
