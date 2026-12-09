import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CseService } from '../../../shared/services/cse.service';
import { FreePremiumServices, FREE_PREMIUM_SERVICES } from './free-premium-services';

describe('FreePremiumServices Component', () => {
  let component: FreePremiumServices;
  let fixture: ComponentFixture<FreePremiumServices>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(of({ status: 'success' })),
    };

    await TestBed.configureTestingModule({
      imports: [FreePremiumServices],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FreePremiumServices);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the FreePremiumServices component', () => {
    expect(component).toBeTruthy();
  });

  it('should not render breadcrumb navigation in the UI', () => {
    const breadcrumb = fixture.debugElement.query(By.css('.breadcrumb-container'));
    expect(breadcrumb).toBeNull();
  });

  it('should render 12 service section cards with video banners matching Image 2', () => {
    expect(FREE_PREMIUM_SERVICES.length).toBe(12);
    expect(component.services.length).toBe(12);

    const cards = fixture.debugElement.queryAll(By.css('.service-section-card'));
    expect(cards.length).toBe(12);

    const videoBanners = fixture.debugElement.queryAll(By.css('.service-video-banner'));
    expect(videoBanners.length).toBe(12);

    const quickNavBar = fixture.debugElement.query(By.css('.quick-nav-bar'));
    expect(quickNavBar).toBeNull();
  });

  it('should render hero title and 3D team illustration matching Image 1', () => {
    const headingEl = fixture.debugElement.query(By.css('.hero-main-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent).toContain('Our wide');
    expect(headingEl.nativeElement.textContent).toContain('range of services');

    const teamImg = fixture.debugElement.query(By.css('.hero-team-image'));
    expect(teamImg).toBeTruthy();
    expect(teamImg.nativeElement.getAttribute('src')).toBe('/images/trial-banner.png');
  });

  it('should toggle Read More and display the FAQ section matching Image 3', () => {
    // Initially, FAQs should not be rendered
    let faqContainers = fixture.debugElement.queryAll(By.css('.trial-faq-container'));
    expect(faqContainers.length).toBe(0);

    const readMoreBtns = fixture.debugElement.queryAll(By.css('.article-read-more-btn'));
    expect(readMoreBtns.length).toBe(12);
    expect(readMoreBtns[0].nativeElement.textContent).toContain('Read More');

    // Click Read More on the first service (Profile Evaluation)
    readMoreBtns[0].nativeElement.click();
    fixture.detectChanges();

    expect(component.isServiceExpanded(1)).toBe(true);
    expect(readMoreBtns[0].nativeElement.textContent).toContain('Read Less');

    // FAQ container should now be visible
    faqContainers = fixture.debugElement.queryAll(By.css('.trial-faq-container'));
    expect(faqContainers.length).toBe(1);

    const faqHeading = faqContainers[0].query(By.css('.gs-faq-h2'));
    expect(faqHeading).toBeTruthy();
    expect(faqHeading.nativeElement.textContent).toBe('FAQ');

    // Verify FAQ items are rendered
    const faqRows = faqContainers[0].queryAll(By.css('.faq-question-row'));
    expect(faqRows.length).toBe(5);
    expect(faqRows[0].nativeElement.textContent).toContain(
      'I have 10+ backlogs in my undergrad, will I be able to apply abroad?'
    );

    // Click to toggle FAQ question accordion
    expect(component.isFaqOpen(1, 0)).toBe(false);
    faqRows[0].nativeElement.click();
    fixture.detectChanges();

    expect(component.isFaqOpen(1, 0)).toBe(true);
    const answerEl = faqContainers[0].query(By.css('.faq-answer-text'));
    expect(answerEl).toBeTruthy();
    expect(answerEl.nativeElement.textContent).toContain('Backlogs are just one of the many aspects');

    // Click again to close accordion
    faqRows[0].nativeElement.click();
    fixture.detectChanges();
    expect(component.isFaqOpen(1, 0)).toBe(false);

    // Click Read Less to hide FAQs again
    readMoreBtns[0].nativeElement.click();
    fixture.detectChanges();
    expect(component.isServiceExpanded(1)).toBe(false);
    expect(fixture.debugElement.queryAll(By.css('.trial-faq-container')).length).toBe(0);
  });

  it('should open expert modal when Request Callback button in hero or cards is clicked', () => {
    expect(component.isExpertModalOpen()).toBe(false);

    const cardCtas = fixture.debugElement.queryAll(By.css('.card-request-callback-btn'));
    expect(cardCtas.length).toBe(12);

    cardCtas[0].nativeElement.click();
    fixture.detectChanges();

    expect(component.isExpertModalOpen()).toBe(true);
    expect(component.selectedService()?.title).toBe('Profile Evaluation');
    expect(fixture.debugElement.query(By.css('.expert-modal-backdrop'))).toBeTruthy();
  });

  it('should close expert modal on close button click and Escape key', () => {
    component.openExpertModal();
    fixture.detectChanges();
    expect(component.isExpertModalOpen()).toBe(true);

    const closeBtn = fixture.debugElement.query(By.css('.modal-close-btn'));
    expect(closeBtn).toBeTruthy();
    closeBtn.nativeElement.click();
    fixture.detectChanges();

    expect(component.isExpertModalOpen()).toBe(false);

    component.openExpertModal();
    fixture.detectChanges();
    expect(component.isExpertModalOpen()).toBe(true);

    component.handleEscape();
    fixture.detectChanges();
    expect(component.isExpertModalOpen()).toBe(false);
  });

  it('should validate and handle callback request submission in modal', () => {
    component.openExpertModal();
    fixture.detectChanges();

    // Invalid phone number
    component.mobileNumber.set('123');
    const fakeEvent = { preventDefault: vi.fn() } as unknown as SubmitEvent;
    component.submitCallbackRequest(fakeEvent);

    expect(fakeEvent.preventDefault).toHaveBeenCalled();
    expect(component.callbackError()).toBe('Please enter a valid 10-digit mobile number');
    expect(component.callbackSubmitted()).toBe(false);

    // Valid phone number
    component.mobileNumber.set('9876543210');
    component.submitCallbackRequest(fakeEvent);

    expect(component.callbackError()).toBe('');
    expect(component.callbackSubmitted()).toBe(true);
    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      expect.stringContaining('free-premium-services'),
      expect.any(String)
    );
  });

  it('should not render StudyAbroadAdvisors section on free-premium-services URL', () => {
    const advisorsEl = fixture.debugElement.query(By.css('app-study-abroad-advisors'));
    expect(advisorsEl).toBeNull();
  });
});
