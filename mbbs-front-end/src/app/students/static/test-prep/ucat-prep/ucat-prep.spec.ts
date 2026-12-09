import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CseService } from '../../../../shared/services/cse.service';
import { UcatPrepComponent } from './ucat-prep';

describe('UcatPrepComponent', () => {
  let component: UcatPrepComponent;
  let fixture: ComponentFixture<UcatPrepComponent>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(of({ status: 'success' })),
    };

    await TestBed.configureTestingModule({
      imports: [UcatPrepComponent],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UcatPrepComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create UcatPrepComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should render hero title with UCAT UK & ANZ 2026', () => {
    const titleEl = fixture.debugElement.query(By.css('.hero-title'));
    expect(titleEl.nativeElement.textContent).toContain('Excel in the UCAT 2026');
  });

  it('should default to Verbal Reasoning and allow switching subtests', () => {
    expect(component.selectedSubtestId()).toBe('vr');
    expect(component.currentSubtest.title).toBe('Verbal Reasoning');

    component.selectSubtest('dm');
    fixture.detectChanges();
    expect(component.selectedSubtestId()).toBe('dm');
    expect(component.currentSubtest.title).toBe('Decision Making');

    component.selectSubtest('qr');
    fixture.detectChanges();
    expect(component.selectedSubtestId()).toBe('qr');
    expect(component.currentSubtest.title).toBe('Quantitative Reasoning');

    component.selectSubtest('ar');
    fixture.detectChanges();
    expect(component.selectedSubtestId()).toBe('ar');
    expect(component.currentSubtest.title).toBe('Abstract Reasoning');

    component.selectSubtest('sjt');
    fixture.detectChanges();
    expect(component.selectedSubtestId()).toBe('sjt');
    expect(component.currentSubtest.title).toBe('Situational Judgement');
  });

  it('should render white card box FAQ and toggle accordion items', () => {
    const cardBox = fixture.debugElement.query(By.css('.faq-card-box'));
    expect(cardBox).toBeTruthy();

    const faqItems = fixture.debugElement.queryAll(By.css('.faq-item'));
    expect(faqItems.length).toBe(5);

    const toggleIcon = fixture.debugElement.query(By.css('.faq-toggle-icon'));
    expect(toggleIcon).toBeTruthy();

    expect(component.openFaqIndex()).toBeNull();

    // Toggle index 0 to open
    component.toggleFaq(0);
    fixture.detectChanges();
    expect(component.openFaqIndex()).toBe(0);

    // Toggle same index to close
    component.toggleFaq(0);
    fixture.detectChanges();
    expect(component.openFaqIndex()).toBeNull();

    // Toggle index 1 to open
    component.toggleFaq(1);
    fixture.detectChanges();
    expect(component.openFaqIndex()).toBe(1);

    const openBody = fixture.debugElement.query(By.css('.faq-body'));
    expect(openBody).toBeTruthy();
    expect(openBody.nativeElement.textContent).toContain(component.faqs[1].answer);
  });

  it('should open callback modal, validate phone number, and show confirmation', () => {
    expect(fixture.debugElement.query(By.css('.modal-backdrop'))).toBeNull();

    component.openCallbackModal();
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('.modal-backdrop'))).toBeTruthy();

    // Submit invalid number
    component.mobileNumber.set('000');
    const submitEvent = new SubmitEvent('submit', { cancelable: true });
    component.submitCallbackRequest(submitEvent);
    fixture.detectChanges();

    expect(component.callbackSubmitted()).toBe(false);
    expect(component.callbackError()).toBe('Please enter a valid 10-digit mobile number');

    // Submit valid number
    component.mobileNumber.set('9876543210');
    component.submitCallbackRequest(submitEvent);
    fixture.detectChanges();

    expect(component.callbackSubmitted()).toBe(true);
    expect(component.callbackError()).toBe('');
    expect(component.mobileNumber()).toBe(''); // hidden/cleared
    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      expect.stringContaining('ucat-prep'),
      expect.any(String)
    );

    const successBox = fixture.debugElement.query(By.css('.modal-success-box'));
    expect(successBox).toBeTruthy();
    expect(successBox.nativeElement.textContent).toContain('Callback Requested!');

    // Close modal
    component.closeCallbackModal();
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('.modal-backdrop'))).toBeNull();
  });

  it('should render masterclass CTA section above FAQ and trigger popup on button click', () => {
    const bannerEl = fixture.debugElement.query(By.css('.masterclass-cta-section'));
    expect(bannerEl).toBeTruthy();

    const titleEl = bannerEl.query(By.css('.masterclass-title'));
    expect(titleEl.nativeElement.textContent).toContain('Trust us on helping you with what you need!');

    const btnEl = bannerEl.query(By.css('.btn-masterclass'));
    expect(btnEl).toBeTruthy();
    expect(btnEl.nativeElement.textContent).toContain('Join free Masterclass');

    // Clicking button should open modal in masterclass mode
    btnEl.nativeElement.click();
    fixture.detectChanges();

    expect(component.callbackModalOpen()).toBe(true);
    expect(component.modalMode()).toBe('masterclass');

    const modalBanner = fixture.debugElement.query(By.css('.modal-banner-title'));
    expect(modalBanner.nativeElement.textContent).toContain('Join');
    expect(modalBanner.nativeElement.textContent).toContain('Masterclass');
  });

  it('should render Image 2 layout with +91 prefix, divider, Request Callback button, and filter non-digits', () => {
    component.openCallbackModal('masterclass');
    fixture.detectChanges();

    // Verify Image 2 phone input structure
    const phoneGroup = fixture.debugElement.query(By.css('.phone-input-group'));
    expect(phoneGroup).toBeTruthy();

    const prefix = phoneGroup.query(By.css('.prefix-number'));
    expect(prefix.nativeElement.textContent.trim()).toBe('+91');

    const divider = phoneGroup.query(By.css('.prefix-divider'));
    expect(divider).toBeTruthy();

    const inputEl = phoneGroup.query(By.css('.mobile-input-field')).nativeElement as HTMLInputElement;
    expect(inputEl.getAttribute('placeholder')).toBe('Mobile Number');

    // Verify Image 2 Request Callback button
    const submitBtn = fixture.debugElement.query(By.css('.callback-submit-btn'));
    expect(submitBtn).toBeTruthy();
    expect(submitBtn.nativeElement.textContent).toContain('Request Callback');

    // Verify compact assistance link
    const contactLine = fixture.debugElement.query(By.css('.modal-compact-contact'));
    expect(contactLine).toBeTruthy();
    expect(contactLine.nativeElement.textContent).toContain('+91 78100 28959');

    // Test onMobileInput digit sanitization
    inputEl.value = '987abc654xyz3210extra';
    component.onMobileInput({ target: inputEl } as unknown as Event);
    expect(inputEl.value).toBe('9876543210');
    expect(component.mobileNumber()).toBe('9876543210');
  });

  it('should render 4-step hero preparation to admission roadmap pipeline', () => {
    const pipeline = fixture.debugElement.query(By.css('.hero-process-pipeline'));
    expect(pipeline).toBeTruthy();

    const steps = pipeline.queryAll(By.css('.pipeline-step-item'));
    expect(steps.length).toBe(4);
    expect(steps[0].nativeElement.textContent).toContain('5 Cognitive Subtests');
    expect(steps[1].nativeElement.textContent).toContain('Rapid Speed Drills');
    expect(steps[2].nativeElement.textContent).toContain('Top Decile Benchmark');
    expect(steps[3].nativeElement.textContent).toContain('UCAS & MMI Strategy');
  });
});
