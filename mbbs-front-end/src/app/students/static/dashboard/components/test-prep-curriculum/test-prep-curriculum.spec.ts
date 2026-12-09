import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import {
  TestPrepCurriculum,
  TEST_PREP_COURSES,
} from './test-prep-curriculum';
import { CseService } from '../../../../../shared/services/cse.service';

describe('TestPrepCurriculum Component', () => {
  let component: TestPrepCurriculum;
  let fixture: ComponentFixture<TestPrepCurriculum>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(
        of({ status: 'success', message: 'Demo lead submitted successfully' })
      ),
    };

    await TestBed.configureTestingModule({
      imports: [TestPrepCurriculum],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestPrepCurriculum);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the TestPrepCurriculum component', () => {
    expect(component).toBeTruthy();
  });

  it('should render section heading "Test Prep Curriculum"', () => {
    const headingEl = fixture.debugElement.query(By.css('.test-prep-title'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent.trim()).toBe('Test Prep Curriculum');
  });

  it('should render only the 3 requested courses: NEET, UCAT, MCAT in tab bar', () => {
    const tabBtns = fixture.debugElement.queryAll(By.css('.tab-course-btn'));
    expect(tabBtns.length).toBe(3);

    const codes = tabBtns.map((btn) => btn.nativeElement.textContent.trim());
    expect(codes).toEqual(['NEET', 'UCAT', 'MCAT']);
  });

  it('should display single-word title (only NEET, not NEET|neet) and update details on tab click', () => {
    expect(component.activeCourseId()).toBe('neet');

    const wordmarkEl = fixture.debugElement.query(By.css('.course-single-wordmark'));
    expect(wordmarkEl.nativeElement.textContent.trim()).toBe('NEET');

    // Click UCAT tab
    const tabBtns = fixture.debugElement.queryAll(By.css('.tab-course-btn'));
    tabBtns[1].nativeElement.click();
    fixture.detectChanges();

    expect(component.activeCourseId()).toBe('ucat');
    expect(fixture.debugElement.query(By.css('.course-single-wordmark')).nativeElement.textContent.trim()).toBe('UCAT');

    // Click MCAT tab
    tabBtns[2].nativeElement.click();
    fixture.detectChanges();

    expect(component.activeCourseId()).toBe('mcat');
    expect(fixture.debugElement.query(By.css('.course-single-wordmark')).nativeElement.textContent.trim()).toBe('MCAT');
  });

  it('should render black Start Test button linking to /auth/login', () => {
    const startTestBtn = fixture.debugElement.query(By.css('.btn-start-test-pill'));
    expect(startTestBtn).toBeTruthy();
    expect(startTestBtn.nativeElement.textContent.trim()).toBe('Start Test');
    expect(startTestBtn.nativeElement.getAttribute('href')).toBe('/auth/login');
  });

  it('should render video placeholder frame with poster image and play button', () => {
    const videoContainer = fixture.debugElement.query(By.css('.video-card-container'));
    expect(videoContainer).toBeTruthy();

    const posterImg = fixture.debugElement.query(By.css('.video-poster-img'));
    expect(posterImg).toBeTruthy();
    expect(posterImg.nativeElement.getAttribute('src')).toBe('/images/test-prep-video-placeholder.png');

    const playDisc = fixture.debugElement.query(By.css('.play-glass-disc'));
    expect(playDisc).toBeTruthy();
  });

  it('should open reference callback modal when clicking Book a FREE Demo button', () => {
    expect(component.isDemoModalOpen()).toBe(false);

    const demoBtn = fixture.debugElement.query(By.css('.btn-demo-pill'));
    expect(demoBtn).toBeTruthy();
    expect(demoBtn.nativeElement.textContent.trim()).toBe('Book a FREE Demo');

    demoBtn.nativeElement.click();
    fixture.detectChanges();

    expect(component.isDemoModalOpen()).toBe(true);

    const bannerTitleEl = fixture.debugElement.query(By.css('.modal-banner-title'));
    expect(bannerTitleEl).toBeTruthy();
    expect(bannerTitleEl.nativeElement.textContent).toContain('Save');
    expect(bannerTitleEl.nativeElement.textContent).toContain('big on your');

    const headingEl = fixture.debugElement.query(By.css('.modal-lead-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent).toContain('We are just a call away');

    // Verify WhatsApp hotline reach block
    const hotlineEl = fixture.debugElement.query(By.css('.reach-number'));
    expect(hotlineEl).toBeTruthy();
    expect(hotlineEl.nativeElement.textContent.trim()).toBe('+91 78100 28959');
  });

  it('should validate phone and submit lead via cseService when booking a demo', () => {
    component.openDemoModal();
    fixture.detectChanges();

    // Invalid phone submission
    component.onDemoSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Please enter a valid 10-digit mobile number.');
    expect(mockCseService.submitExpertLead).not.toHaveBeenCalled();

    // Valid phone submission
    component.onMobileInput('9876543210');
    component.onDemoSubmit();
    fixture.detectChanges();

    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'test prep demo',
      'Free Demo Class Callback Request: NEET UG (NEET)'
    );

    // Modal switches to success state
    expect(component.isSubmitted()).toBe(true);
    const successCard = fixture.debugElement.query(By.css('.callback-success-card'));
    expect(successCard).toBeTruthy();

    // Toast is displayed
    expect(component.isToastVisible()).toBe(true);
    expect(component.toastMessage()).toContain('Callback Requested for NEET');
  });

  it('should close demo modal with close button or Escape key', () => {
    component.openDemoModal();
    fixture.detectChanges();
    expect(component.isDemoModalOpen()).toBe(true);

    const closeBtn = fixture.debugElement.query(By.css('.modal-close-btn'));
    closeBtn.nativeElement.click();
    fixture.detectChanges();
    expect(component.isDemoModalOpen()).toBe(false);

    component.openDemoModal();
    fixture.detectChanges();
    component.handleEscape();
    fixture.detectChanges();
    expect(component.isDemoModalOpen()).toBe(false);
  });
});
