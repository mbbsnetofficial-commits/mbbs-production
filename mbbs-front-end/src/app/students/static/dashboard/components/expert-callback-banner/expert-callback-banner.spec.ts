import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ExpertCallbackBanner } from './expert-callback-banner';
import { CseService } from '../../../../../shared/services/cse.service';

describe('ExpertCallbackBanner Component', () => {
  let component: ExpertCallbackBanner;
  let fixture: ComponentFixture<ExpertCallbackBanner>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(
        of({ status: 'success', message: 'Callback request received successfully' })
      ),
    };

    await TestBed.configureTestingModule({
      imports: [ExpertCallbackBanner],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpertCallbackBanner);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create ExpertCallbackBanner component', () => {
    expect(component).toBeTruthy();
  });

  it('should render the exact headline from reference image', () => {
    const headlineEl = fixture.debugElement.query(By.css('.expert-banner-headline'));
    expect(headlineEl).toBeTruthy();
    expect(headlineEl.nativeElement.textContent?.trim()).toContain(
      "Any country, any course - we've got you covered.",
    );
    expect(headlineEl.nativeElement.textContent?.trim()).toContain(
      'Let our country experts guide you to your perfect match. Call now!',
    );
  });

  it('should render the 3 floating university crest badges', () => {
    const badges = fixture.debugElement.queryAll(By.css('.floating-badge'));
    expect(badges.length).toBe(3);

    const leftBadge = fixture.debugElement.query(By.css('.badge-left'));
    const topBadge = fixture.debugElement.query(By.css('.badge-top'));
    const bottomBadge = fixture.debugElement.query(By.css('.badge-bottom'));

    expect(leftBadge).toBeTruthy();
    expect(topBadge).toBeTruthy();
    expect(bottomBadge).toBeTruthy();
  });

  it('should validate 10-digit mobile number before submitting', () => {
    // Attempt submit with empty input
    component.onSubmit();
    fixture.detectChanges();
    expect(component.isSubmitted()).toBe(false);
    expect(component.errorMessage()).toContain('Please enter a valid 10-digit mobile number');

    // Attempt submit with short number
    component.onMobileInput('98765');
    component.onSubmit();
    fixture.detectChanges();
    expect(component.isSubmitted()).toBe(false);
    expect(component.errorMessage()).toContain('Please enter a valid 10-digit mobile number');

    // Submit with full 10-digit number
    component.onMobileInput('9876543210');
    component.onSubmit();
    fixture.detectChanges();
    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith('9876543210', '+91');
    expect(component.isSubmitted()).toBe(true);
    expect(component.submittedNumber()).toBe('9876543210');

    // Verify form remains in the DOM and button shows Request Received!
    const btn = fixture.debugElement.query(By.css('.expert-submit-btn'));
    expect(btn.nativeElement.textContent).toContain('Request Received!');
    expect(btn.nativeElement.classList).toContain('is-success');

    // Verify inline status badge
    const successBadge = fixture.debugElement.query(By.css('.expert-success-inline'));
    expect(successBadge).toBeTruthy();
    expect(successBadge.nativeElement.textContent).toContain('9876543210');
  });

  it('should reset form state when onReset is invoked', () => {
    component.onMobileInput('9876543210');
    component.onSubmit();
    fixture.detectChanges();
    expect(component.isSubmitted()).toBe(true);

    component.onReset();
    fixture.detectChanges();
    expect(component.isSubmitted()).toBe(false);
    expect(component.mobileNumber()).toBe('');
    expect(component.errorMessage()).toBe('');
  });
});
