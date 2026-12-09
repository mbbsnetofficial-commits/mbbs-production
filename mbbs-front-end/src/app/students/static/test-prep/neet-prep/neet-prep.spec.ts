import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CseService } from '../../../../shared/services/cse.service';
import { NeetPrepComponent } from './neet-prep';

describe('NeetPrepComponent', () => {
  let component: NeetPrepComponent;
  let fixture: ComponentFixture<NeetPrepComponent>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(of({ status: 'success' })),
    };

    await TestBed.configureTestingModule({
      imports: [NeetPrepComponent],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NeetPrepComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create NeetPrepComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should render hero title with NEET UG 2026', () => {
    const titleEl = fixture.debugElement.query(By.css('.hero-title'));
    expect(titleEl.nativeElement.textContent).toContain('Master NEET UG 2026');
  });

  it('should render all chapters by default and filter when subject tab is selected', () => {
    expect(component.filteredChapters.length).toBe(component.chapters.length);

    component.setSubject('biology');
    fixture.detectChanges();
    expect(component.filteredChapters.length).toBe(8);
    expect(component.filteredChapters.every((c) => c.subject === 'biology')).toBe(true);

    component.setSubject('chemistry');
    fixture.detectChanges();
    expect(component.filteredChapters.length).toBe(8);
    expect(component.filteredChapters.every((c) => c.subject === 'chemistry')).toBe(true);

    component.setSubject('physics');
    fixture.detectChanges();
    expect(component.filteredChapters.length).toBe(8);
    expect(component.filteredChapters.every((c) => c.subject === 'physics')).toBe(true);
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
    component.mobileNumber.set('123');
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
      expect.stringContaining('neet-prep'),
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
    expect(steps[0].nativeElement.textContent).toContain('NCERT Chapter Drills');
    expect(steps[1].nativeElement.textContent).toContain('Timed PYQ Sprints');
    expect(steps[2].nativeElement.textContent).toContain('Dual Cutoff Gateway');
    expect(steps[3].nativeElement.textContent).toContain('1-on-1 Seat Allotment');
  });

  it('should render 4 strategy pillar cards with badges, benchmarks, and clean executive design', () => {
    const pillarCards = fixture.debugElement.queryAll(By.css('.pillar-card'));
    expect(pillarCards.length).toBe(4);

    const expectedBadges = ['PILLAR 01', 'PILLAR 02', 'PILLAR 03', 'PILLAR 04'];
    const expectedSubjects = ['Biology Focus', 'Speed & Accuracy', 'Risk Control', 'Global Seat Lock'];

    pillarCards.forEach((card, index) => {
      const badge = card.query(By.css('.pillar-number-badge'));
      expect(badge).toBeTruthy();
      expect(badge.nativeElement.textContent).toContain(expectedBadges[index]);

      const subject = card.query(By.css('.pillar-subject-indicator'));
      expect(subject).toBeTruthy();
      expect(subject.nativeElement.textContent).toContain(expectedSubjects[index]);

      const iconBadge = card.query(By.css('.pillar-icon-badge'));
      expect(iconBadge).toBeTruthy();
    });
  });

  it('should render NMC guidelines accreditation certificate image and statutory badges', () => {
    const nmcMedia = fixture.debugElement.query(By.css('.nmc-header-media'));
    expect(nmcMedia).toBeTruthy();

    const certImg = nmcMedia.query(By.css('.nmc-certificate-img'));
    expect(certImg).toBeTruthy();
    expect(certImg.nativeElement.getAttribute('src')).toBe('/images/nmc-guidelines.jpg');

    const sealBadge = nmcMedia.query(By.css('.nmc-media-seal-badge'));
    expect(sealBadge).toBeTruthy();
    expect(sealBadge.nativeElement.textContent).toContain('STATUTORY MANDATE');

    const statutoryBadges = fixture.debugElement.queryAll(By.css('.statutory-pill'));
    expect(statutoryBadges.length).toBe(3);
    expect(statutoryBadges[0].nativeElement.textContent).toContain('Gazette Notification Regulated');
  });

  it('should render syllabus blueprint spotlight banner with study image', () => {
    const spotlightCard = fixture.debugElement.query(By.css('.syllabus-spotlight-card'));
    expect(spotlightCard).toBeTruthy();

    const blueprintImg = spotlightCard.query(By.css('.spotlight-cover-img'));
    expect(blueprintImg).toBeTruthy();
    expect(blueprintImg.nativeElement.getAttribute('src')).toBe('/images/syllabus-blueprint.jpg');

    const headline = spotlightCard.query(By.css('.spotlight-headline'));
    expect(headline.nativeElement.textContent).toContain('Target the 24 High-Yield Chapters');
  });

  it('should not render counselor support banner in FAQ section as requested', () => {
    const counselorBanner = fixture.debugElement.query(By.css('.faq-counselor-banner'));
    expect(counselorBanner).toBeNull();
  });

  it('should dynamically switch curriculum heading, bullets, and video thumbnail on tab selection', () => {
    const tabListItems = fixture.debugElement.queryAll(By.css('.test-prep-curriculum-list li'));
    expect(tabListItems.length).toBe(5);

    // Initial tab 0: NEET UG
    let headline = fixture.debugElement.query(By.css('.curriculum-headline'));
    expect(headline.nativeElement.textContent).toContain('NEET UG 2026 Comprehensive Medical Curriculum');

    // Click Biology tab (index 1)
    tabListItems[1].nativeElement.click();
    fixture.detectChanges();

    headline = fixture.debugElement.query(By.css('.curriculum-headline'));
    expect(headline.nativeElement.textContent).toContain('Biology Mastery');
    expect(component.activeSubject()).toBe('biology');

    const vidImg = fixture.debugElement.query(By.css('.testprep-curriculum-vid'));
    expect(vidImg.nativeElement.getAttribute('src')).toBe('/images/pillar-biology.jpg');

    // Click Mock Tests tab (index 4)
    tabListItems[4].nativeElement.click();
    fixture.detectChanges();

    headline = fixture.debugElement.query(By.css('.curriculum-headline'));
    expect(headline.nativeElement.textContent).toContain('50+ Full-Length NTA Simulation');
  });

  it('should render Lander guide download popup with #e2fe54 lime CTA when in guidebook mode', () => {
    component.openCallbackModal('guidebook');
    fixture.detectChanges();

    // Lander guide dialog should be rendered
    const dialog = fixture.debugElement.query(By.css('.download-modal-dialog'));
    expect(dialog).toBeTruthy();

    const title = dialog.query(By.css('.download-modal-title'));
    expect(title.nativeElement.textContent).toContain('Share your number here');

    const limeBtn = dialog.query(By.css('.btn-download-now'));
    expect(limeBtn).toBeTruthy();
    expect(limeBtn.nativeElement.textContent).toContain('Download now');

    // Submit valid mobile number
    component.mobileNumber.set('9876543210');
    const submitEvent = new SubmitEvent('submit', { cancelable: true });
    component.submitGuideDownload(submitEvent);
    fixture.detectChanges();

    expect(component.isToastVisible()).toBe(true);
    expect(component.toastMessage()).toContain('NEET UG 2026 Preparation Guide is downloading');
    expect(component.callbackModalOpen()).toBe(false);
  });

  it('should not render Success Stories or Tips & Tricks sections in the UI as requested', () => {
    const storiesSec = fixture.debugElement.query(By.css('.success-stories'));
    expect(storiesSec).toBeNull();

    const tipsSec = fixture.debugElement.query(By.css('.tips-video-container'));
    expect(tipsSec).toBeNull();
  });

  it('should render Pricing plans with authentic medical 3D images and tier tags', () => {
    const planImages = fixture.debugElement.queryAll(By.css('.pricing-plan-img'));
    expect(planImages.length).toBe(3);

    expect(planImages[0].nativeElement.getAttribute('src')).toBe('/assets/gostudy/neet-plan-demo.jpg');
    expect(planImages[1].nativeElement.getAttribute('src')).toBe('/assets/gostudy/neet-plan-batch.jpg');
    expect(planImages[2].nativeElement.getAttribute('src')).toBe('/assets/gostudy/neet-plan-mentor.jpg');

    const tierTags = fixture.debugElement.queryAll(By.css('.pricing-tier-tag'));
    expect(tierTags.length).toBe(3);
    expect(tierTags[0].nativeElement.textContent).toContain('Diagnostic Demo');
    expect(tierTags[1].nativeElement.textContent).toContain('Most Popular');
    expect(tierTags[2].nativeElement.textContent).toContain('VIP 1-on-1 Doctor Mentor');
  });
});
