import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { TrustMasterclassBanner } from './trust-masterclass-banner';
import { CseService } from '../../../../../shared/services/cse.service';

describe('TrustMasterclassBanner Component', () => {
  let component: TrustMasterclassBanner;
  let fixture: ComponentFixture<TrustMasterclassBanner>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(
        of({ status: 'success', message: 'Masterclass lead stored successfully' })
      ),
    };

    await TestBed.configureTestingModule({
      imports: [TrustMasterclassBanner],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TrustMasterclassBanner);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create TrustMasterclassBanner component', () => {
    expect(component).toBeTruthy();
  });

  it('should render exact headline "Trust us on helping you with what you need!"', () => {
    const titleEl = fixture.debugElement.query(By.css('.trust-masterclass-title'));
    expect(titleEl).toBeTruthy();
    expect(titleEl.nativeElement.textContent?.trim()).toBe(
      'Trust us on helping you with what you need!'
    );
  });

  it('should render "Join free Masterclass" button', () => {
    const btnEl = fixture.debugElement.query(By.css('.btn-masterclass'));
    expect(btnEl).toBeTruthy();
    expect(btnEl.nativeElement.textContent?.trim()).toContain('Join free Masterclass');
  });

  it('should render the medical faculty doctors image', () => {
    const imgEl = fixture.debugElement.query(By.css('.trust-faculty-img'));
    expect(imgEl).toBeTruthy();
    expect(imgEl.nativeElement.getAttribute('src')).toBe('/images/medical-mentors-team.png');
  });

  it('should open modal when Join free Masterclass button is clicked', () => {
    expect(component.isModalOpen()).toBe(false);

    const btnEl = fixture.debugElement.query(By.css('.btn-masterclass'));
    btnEl.nativeElement.click();
    fixture.detectChanges();

    expect(component.isModalOpen()).toBe(true);
    const modalEl = fixture.debugElement.query(By.css('.masterclass-modal-card'));
    expect(modalEl).toBeTruthy();
  });

  it('should validate phone and submit masterclass lead to database', () => {
    component.openModal();
    fixture.detectChanges();

    // Submit with empty
    component.onSubmit();
    fixture.detectChanges();
    expect(component.isSubmitted()).toBe(false);
    expect(component.errorMessage()).toContain('Please enter a valid 10-digit mobile number');

    // Submit with valid phone and name
    component.fullName.set('Dr. Preeti');
    component.onMobileInput('9876543210');
    component.onSubmit();
    fixture.detectChanges();

    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'landing-trust-masterclass',
      'Masterclass Registration - Name: Dr. Preeti'
    );
    expect(component.isSubmitted()).toBe(true);
    expect(component.submittedPhone()).toBe('9876543210');
  });

  it('should render two-column festive graduation cap layout inside modal matching reference design', () => {
    component.openModal();
    fixture.detectChanges();

    // Left Column elements
    const bannerTitleEl = fixture.debugElement.query(By.css('.modal-banner-title'));
    expect(bannerTitleEl).toBeTruthy();
    expect(bannerTitleEl.nativeElement.textContent?.replace(/\s+/g, ' ').trim()).toContain('Save big on your application fees!');

    const gradCapEl = fixture.debugElement.query(By.css('.grad-cap-3d-img'));
    expect(gradCapEl).toBeTruthy();
    expect(gradCapEl.nativeElement.getAttribute('src')).toBe('/images/grad-cap-3d-clean.png');

    // Right Column elements
    const headingEl = fixture.debugElement.query(By.css('.modal-lead-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent?.replace(/\s+/g, ' ').trim()).toContain(
      'We are just a call away from making your dreams into reality!!'
    );

    const prefixEl = fixture.debugElement.query(By.css('.country-prefix-pill'));
    expect(prefixEl).toBeTruthy();
    expect(prefixEl.nativeElement.textContent?.trim()).toBe('+91');

    const submitBtnEl = fixture.debugElement.query(By.css('.callback-submit-btn'));
    expect(submitBtnEl).toBeTruthy();
    expect(submitBtnEl.nativeElement.textContent?.trim()).toContain('Request Callback');

    const qrEl = fixture.debugElement.query(By.css('.qr-code-link'));
    expect(qrEl).toBeTruthy();
    expect(qrEl.nativeElement.getAttribute('href')).toContain('wa.me/917810028959');

    const reachNumberEl = fixture.debugElement.query(By.css('.reach-number'));
    expect(reachNumberEl).toBeTruthy();
    expect(reachNumberEl.nativeElement.textContent?.trim()).toBe('+91 78100 28959');
  });
});
