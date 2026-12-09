import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CseService } from '../../../../../shared/services/cse.service';
import { HowWeWork, HOW_WE_WORK_STEPS } from './how-we-work';

describe('HowWeWork Component', () => {
  let component: HowWeWork;
  let fixture: ComponentFixture<HowWeWork>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(of({ status: 'success' })),
    };

    await TestBed.configureTestingModule({
      imports: [HowWeWork],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HowWeWork);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the HowWeWork component', () => {
    expect(component).toBeTruthy();
  });

  it('should render the Cinema Video Card with "How we work?" heading, play button, and video element', () => {
    const headingEl = fixture.debugElement.query(By.css('.cinema-video-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent).toContain('How we');
    expect(headingEl.nativeElement.textContent).toContain('work?');

    const playBtnEl = fixture.debugElement.query(By.css('.cinema-play-triangle'));
    expect(playBtnEl).toBeTruthy();
    expect(playBtnEl.nativeElement.getAttribute('src')).toBe('/images/gs-play-button.webp');

    const videoEl = fixture.debugElement.query(By.css('.background-cinema-video'));
    expect(videoEl).toBeTruthy();
    expect(videoEl.nativeElement.getAttribute('src')).toBe(
      'https://www.go.study/assets/our-free-services.mp4'
    );
    expect(videoEl.nativeElement.getAttribute('poster')).toBe(
      '/images/how-it-works-thumbnail.webp'
    );
  });

  it('should have 12 steps grouped into 4 sets matching GoStudy model', () => {
    expect(HOW_WE_WORK_STEPS.length).toBe(12);
    expect(component.steps.length).toBe(12);
    expect(component.stepSets.length).toBe(4);

    const set0Titles = component.stepSets[0].steps.map((s) => s.title);
    expect(set0Titles).toEqual([
      'Profile Evaluation',
      'Course Selection',
      'University Shortlisting',
    ]);

    const set1Titles = component.stepSets[1].steps.map((s) => s.title);
    expect(set1Titles).toEqual([
      'SOP, LOR Crafting',
      'Application Filing',
      'Admission Interview',
    ]);

    const set2Titles = component.stepSets[2].steps.map((s) => s.title);
    expect(set2Titles).toEqual([
      'Application Follow up',
      'Scholarship Guidance',
      'Education Loan',
    ]);

    const set3Titles = component.stepSets[3].steps.map((s) => s.title);
    expect(set3Titles).toEqual([
      'Visa Guidance',
      'Visa Interview',
      'Travel & Accommodation',
    ]);
  });

  it('should render all 4 sets with 12 total milestone cards in the horizontal track', () => {
    const setEls = fixture.debugElement.queryAll(By.css('.card-sets'));
    expect(setEls.length).toBe(4);

    const allCards = fixture.debugElement.queryAll(By.css('.milestone-step-card'));
    expect(allCards.length).toBe(12);

    // Card 1 has active highlight class (matching Image 1)
    expect(allCards[0].nativeElement.classList).toContain('active-highlight');
  });

  it('should render left and right scroll navigation arrows', () => {
    const leftArrow = fixture.debugElement.query(By.css('.carousel-arrow.arrow-left'));
    const rightArrow = fixture.debugElement.query(By.css('.carousel-arrow.arrow-right'));

    expect(leftArrow).toBeTruthy();
    expect(rightArrow).toBeTruthy();

    const scrollLeftSpy = vi.spyOn(component, 'scrollLeft');
    const scrollRightSpy = vi.spyOn(component, 'scrollRight');

    leftArrow.nativeElement.click();
    expect(scrollLeftSpy).toHaveBeenCalled();

    rightArrow.nativeElement.click();
    expect(scrollRightSpy).toHaveBeenCalled();
  });

  it('should render 4 indicator dots and scroll to respective set on click', () => {
    const dots = fixture.debugElement.queryAll(By.css('.indicator-dot'));
    expect(dots.length).toBe(4);

    const scrollToSetSpy = vi.spyOn(component, 'scrollToSet');

    dots[2].nativeElement.click();
    fixture.detectChanges();

    expect(scrollToSetSpy).toHaveBeenCalledWith(2);
  });

  it('should render View all 12 steps link navigating to /free-premium-services in our domain', () => {
    const viewAllLink = fixture.debugElement.query(By.css('.view-all-link-btn'));
    expect(viewAllLink).toBeTruthy();
    expect(viewAllLink.nativeElement.textContent).toContain('View all 12 steps');
    const routerLinkAttr =
      viewAllLink.nativeElement.getAttribute('routerLink') ||
      viewAllLink.nativeElement.getAttribute('href') ||
      viewAllLink.nativeElement.getAttribute('ng-reflect-router-link');
    expect(routerLinkAttr).toBe('/free-premium-services');
  });

  it('should NOT render expert modal by default', () => {
    expect(fixture.debugElement.query(By.css('.expert-modal-backdrop'))).toBeNull();
  });

  it('should open expert modal when Talk to expert button is clicked and display Image 2 elements', () => {
    const talkSpy = vi.spyOn(component, 'openExpertModal');

    const firstCardCta = fixture.debugElement.query(
      By.css('.milestone-step-card .talk-expert-cta-btn')
    );
    expect(firstCardCta).toBeTruthy();

    firstCardCta.nativeElement.click();
    fixture.detectChanges();

    expect(talkSpy).toHaveBeenCalledWith(component.steps[0]);
    expect(component.isExpertModalOpen()).toBe(true);

    const modalBackdrop = fixture.debugElement.query(By.css('.expert-modal-backdrop'));
    expect(modalBackdrop).toBeTruthy();

    const bannerTitle = modalBackdrop.query(By.css('.modal-banner-title'));
    expect(bannerTitle).toBeTruthy();
    expect(bannerTitle.nativeElement.textContent).toContain('Save');
    expect(bannerTitle.nativeElement.textContent).toContain('big on your');
    expect(bannerTitle.nativeElement.textContent).toContain('application');
    expect(bannerTitle.nativeElement.textContent).toContain('fees!');

    const gradCap = modalBackdrop.query(By.css('.grad-cap-3d-img'));
    expect(gradCap).toBeTruthy();
    expect(gradCap.nativeElement.getAttribute('src')).toBe('/images/grad-cap-3d-clean.png');

    const leadHeading = modalBackdrop.query(By.css('.modal-lead-heading'));
    expect(leadHeading).toBeTruthy();
    expect(leadHeading.nativeElement.textContent).toContain('We are just a call away');

    const hotline = modalBackdrop.query(By.css('.reach-number'));
    expect(hotline).toBeTruthy();
    expect(hotline.nativeElement.textContent?.trim()).toBe('+91 78100 28959');

    const qrLink = modalBackdrop.query(By.css('.qr-code-link'));
    expect(qrLink).toBeTruthy();
    expect(qrLink.nativeElement.getAttribute('href')).toContain('https://wa.me/917810028959');
  });

  it('should close expert modal when close button is clicked', () => {
    component.openExpertModal(component.steps[0]);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('.expert-modal-backdrop'))).toBeTruthy();

    const closeBtn = fixture.debugElement.query(By.css('.modal-close-btn'));
    expect(closeBtn).toBeTruthy();
    closeBtn.nativeElement.click();
    fixture.detectChanges();

    expect(component.isExpertModalOpen()).toBe(false);
    expect(fixture.debugElement.query(By.css('.expert-modal-backdrop'))).toBeNull();
  });

  it('should close expert modal on document Escape key', () => {
    component.openExpertModal(component.steps[0]);
    fixture.detectChanges();

    expect(component.isExpertModalOpen()).toBe(true);

    component.handleEscape();
    fixture.detectChanges();

    expect(component.isExpertModalOpen()).toBe(false);
  });

  it('should validate and handle callback request submission in expert modal', () => {
    component.openExpertModal(component.steps[0]);
    fixture.detectChanges();

    // Invalid phone number (< 10 digits)
    component.mobileNumber.set('12345');
    const fakeEvent = { preventDefault: vi.fn() } as unknown as SubmitEvent;
    component.submitCallbackRequest(fakeEvent);

    expect(fakeEvent.preventDefault).toHaveBeenCalled();
    expect(component.callbackError()).toBe('Please enter a valid 10-digit mobile number');
    expect(component.callbackSubmitted()).toBe(false);

    // Valid 10-digit phone number
    component.mobileNumber.set('9876543210');
    component.submitCallbackRequest(fakeEvent);

    expect(component.callbackError()).toBe('');
    expect(component.callbackSubmitted()).toBe(true);
    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      expect.stringContaining('how-we-work'),
      expect.any(String)
    );
  });

  it('should toggle video playback when clicking play button or frame', () => {
    const toggleSpy = vi.spyOn(component, 'toggleVideo');
    const banner = fixture.debugElement.query(By.css('.how-we-work-cinema-banner'));
    expect(banner).toBeTruthy();

    banner.nativeElement.click();
    expect(toggleSpy).toHaveBeenCalled();
  });

  it('should set isVideoPlaying to false on video pause or ended', () => {
    component.isVideoPlaying.set(true);
    expect(component.isVideoPlaying()).toBe(true);

    component.onVideoPause();
    expect(component.isVideoPlaying()).toBe(false);

    component.isVideoPlaying.set(true);
    expect(component.isVideoPlaying()).toBe(true);

    component.onVideoEnded();
    expect(component.isVideoPlaying()).toBe(false);
  });
});
