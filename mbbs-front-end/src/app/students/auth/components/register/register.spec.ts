import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { Register } from './register';
import { AuthService } from '../../services/auth.service';
import { CseService } from '../../../../shared/services/cse.service';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let authService: AuthService;
  let cseService: CseService;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService);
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

  it('should validate full name and phone number', () => {
    component['registerForm'].controls.fullName.setValue('Sanjay Kumar');
    component['registerForm'].controls.whatsappNumber.setValue('9876543210');
    component['registerForm'].controls.termsAccepted.setValue(true);
    expect(component['registerForm'].valid).toBe(true);

    component['registerForm'].controls.whatsappNumber.setValue('12');
    expect(component['registerForm'].invalid).toBe(true);
  });

  it('should call register API, store pending onboarding details, and navigate to OTP without firing webhook early', () => {
    const registerSpy = vi.spyOn(authService, 'register').mockReturnValue(
      of({
        status: 'success',
        message: "We've sent a verification code to your WhatsApp.",
        data: { phoneNumber: '+919876543210', expiresInMinutes: 5 }
      })
    );
    const onboardingSpy = vi.spyOn(cseService, 'submitPortalOnboardingEnquiry');
    const routerSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component['registerForm'].controls.fullName.setValue('Sanjay Kumar');
    component['registerForm'].controls.countryCode.setValue('+91');
    component['registerForm'].controls.whatsappNumber.setValue('9876543210');
    component['registerForm'].controls.termsAccepted.setValue(true);

    component['register']();

    expect(registerSpy).toHaveBeenCalledWith({
      fullName: 'Sanjay Kumar',
      phoneNumber: '+919876543210'
    });
    expect(onboardingSpy).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('pendingVerificationPhone')).toBe('+919876543210');
    expect(sessionStorage.getItem('pendingFullName')).toBe('Sanjay Kumar');
    expect(sessionStorage.getItem('pendingCountryCode')).toBe('+91');
    expect(sessionStorage.getItem('pendingPhoneDigits')).toBe('9876543210');
    expect(sessionStorage.getItem('pendingAuthPurpose')).toBe('register');
    expect(sessionStorage.getItem('pendingResendCooldown')).toBe('60');
    expect(sessionStorage.getItem('pendingOtpExpiresIn')).toBe('1');
    expect(routerSpy).toHaveBeenCalledWith(['/auth/otp']);
  });

  it('should display error message and not dispatch webhook on registration failure', () => {
    vi.spyOn(authService, 'register').mockReturnValue(
      throwError(() => ({
        error: { message: 'This mobile number is already registered. Please log in.' }
      }))
    );
    const onboardingSpy = vi.spyOn(cseService, 'submitPortalOnboardingEnquiry');

    component['registerForm'].controls.fullName.setValue('Sanjay Kumar');
    component['registerForm'].controls.countryCode.setValue('+91');
    component['registerForm'].controls.whatsappNumber.setValue('9876543210');
    component['registerForm'].controls.termsAccepted.setValue(true);

    component['register']();

    expect(onboardingSpy).not.toHaveBeenCalled();
    expect(component['errorMessage']()).toBe('This mobile number is already registered. Please log in.');
  });
});
