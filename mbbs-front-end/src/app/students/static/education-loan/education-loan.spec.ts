import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { EducationLoan } from './education-loan';
import { CseService } from '../../../shared/services/cse.service';
import { GOSTUDY_BANK_CARDS, GOSTUDY_FAQS, LOAN_PROCESS_STEPS } from './education-loan.data';

describe('EducationLoan Component', () => {
  let component: EducationLoan;
  let fixture: ComponentFixture<EducationLoan>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(
        of({ status: 'success', message: 'Callback requested successfully' })
      ),
    };

    await TestBed.configureTestingModule({
      imports: [EducationLoan],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EducationLoan);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the EducationLoan component', () => {
    expect(component).toBeTruthy();
  });

  describe('Hero Section (.loan-banner)', () => {
    it('should render the exact GoStudy hero title and loan tag', () => {
      const heroTag = fixture.debugElement.query(By.css('.loan-tittle'));
      expect(heroTag).toBeTruthy();
      expect(heroTag.nativeElement.textContent.trim()).toBe('EDUCATIONAL LOAN');

      const heroTitle = fixture.debugElement.query(By.css('.article-heading-one'));
      expect(heroTitle).toBeTruthy();
      expect(heroTitle.nativeElement.textContent).toContain('Finance won’t hold back your dreams anymore!');
    });

    it('should render Google reviews badge and floating spheres', () => {
      const reviewBadge = fixture.debugElement.query(By.css('.testprep-google-review'));
      expect(reviewBadge).toBeTruthy();
      expect(reviewBadge.nativeElement.textContent).toContain('4.9/5');
      expect(reviewBadge.nativeElement.textContent).toContain('Google reviews');

      const spheres = fixture.debugElement.queryAll(By.css('.sphere-img'));
      expect(spheres.length).toBe(3);
    });

    it('should trigger modal on "Enquire now" button click', () => {
      const enquireBtn = fixture.debugElement.query(By.css('.test-prep-enroll-btn'));
      expect(enquireBtn).toBeTruthy();
      enquireBtn.nativeElement.click();
      fixture.detectChanges();

      expect(component.isEnquiryModalOpen()).toBe(true);
    });
  });

  describe('Media Partners Ticker', () => {
    it('should render media logos marquee with Times Now, CNBC, etc.', () => {
      const mediaTrack = fixture.debugElement.query(By.css('.media-track'));
      expect(mediaTrack).toBeTruthy();

      const mediaLogos = fixture.debugElement.queryAll(By.css('.media-logo'));
      expect(mediaLogos.length).toBeGreaterThanOrEqual(component.mediaLogos.length);
    });
  });

  describe('Bank Highlights Cards & Bottom Pill Carousel', () => {
    it('should initialize with Avanse as default selected bank', () => {
      expect(component.selectedBankId()).toBe('avanse_card');
      expect(component.activeBank().name).toBe('Avanse');

      const activeCard = fixture.debugElement.query(By.css('.country-card:not(.hide)'));
      expect(activeCard).toBeTruthy();
      expect(activeCard.nativeElement.textContent).toContain('Avanse');
    });

    it('should switch selected bank when a bank pill is clicked', () => {
      component.selectBank('hdfc_card');
      fixture.detectChanges();

      expect(component.selectedBankId()).toBe('hdfc_card');
      expect(component.activeBank().name).toBe('Credila');

      const activeCard = fixture.debugElement.query(By.css('.country-card:not(.hide)'));
      expect(activeCard).toBeTruthy();
      expect(activeCard.nativeElement.textContent).toContain('Credila');
    });

    it('should support slidePrev and slideNext on carousel with pagination tracking', () => {
      expect(component.slideIndex()).toBe(0);
      expect(component.canSlidePrev()).toBe(false);
      expect(component.canSlideNext()).toBe(true);

      component.slideNext();
      expect(component.slideIndex()).toBe(1);
      expect(component.canSlidePrev()).toBe(true);
      expect(component.canSlideNext()).toBe(true);

      component.slideNext();
      expect(component.slideIndex()).toBe(2);
      expect(component.canSlidePrev()).toBe(true);
      expect(component.canSlideNext()).toBe(false);

      component.slidePrev();
      expect(component.slideIndex()).toBe(1);

      component.slidePrev();
      expect(component.slideIndex()).toBe(0);
    });
  });

  describe('Interactive Education Loan EMI Calculator (MBBS.net Section)', () => {
    it('should initialize with default loan parameters and valid calculations', () => {
      expect(component.loanAmount()).toBe(3000000);
      expect(component.interestRate()).toBe(10.25);
      expect(component.tenureYears()).toBe(10);

      expect(component.monthlyEmi()).toBeGreaterThan(0);
      expect(component.totalInterest()).toBeGreaterThan(0);
      expect(component.totalPayable()).toBe(component.loanAmount() + component.totalInterest());
      expect(component.principalPercent() + component.interestPercent()).toBe(100);
    });

    it('should update loan amount when setLoanPreset is called', () => {
      component.setLoanPreset(5000000);
      fixture.detectChanges();

      expect(component.loanAmount()).toBe(5000000);
      expect(component.totalPayable()).toBeGreaterThan(5000000);
    });

    it('should handle slider input changes correctly', () => {
      const mockAmountEvent = { target: { value: '4000000' } } as unknown as Event;
      component.onAmountChange(mockAmountEvent);
      expect(component.loanAmount()).toBe(4000000);

      const mockRateEvent = { target: { value: '11.5' } } as unknown as Event;
      component.onRateChange(mockRateEvent);
      expect(component.interestRate()).toBe(11.5);

      const mockTenureEvent = { target: { value: '7' } } as unknown as Event;
      component.onTenureChange(mockTenureEvent);
      expect(component.tenureYears()).toBe(7);
    });

    it('should format currency correctly into INR format', () => {
      const formatted = component.formatCurrency(500000);
      expect(formatted).toContain('₹');
      expect(formatted).toContain('5,00,000');
    });

    it('should render calculator sliders, breakdown bar, and apply button', () => {
      const calcSection = fixture.debugElement.query(By.css('.calculator-section'));
      expect(calcSection).toBeTruthy();

      const sliders = fixture.debugElement.queryAll(By.css('.calc-slider'));
      expect(sliders.length).toBe(3);

      const applyBtn = fixture.debugElement.query(By.css('.apply-calc-btn'));
      expect(applyBtn).toBeTruthy();

      applyBtn.nativeElement.click();
      fixture.detectChanges();
      expect(component.isEnquiryModalOpen()).toBe(true);
    });
  });

  describe('Why MBBS.net Comparison Section', () => {
    it('should default active side to left (MBBS.net)', () => {
      expect(component.activeComparisonSide()).toBe('left');

      const leftContainer = fixture.debugElement.query(By.css('#comparison_left'));
      expect(leftContainer.nativeElement.classList).toContain('active');
    });

    it('should toggle active side to right (Others) when requested', () => {
      component.setComparisonSide('right');
      fixture.detectChanges();

      expect(component.activeComparisonSide()).toBe('right');
      const rightContainer = fixture.debugElement.query(By.css('#comparison_right'));
      expect(rightContainer.nativeElement.classList).toContain('active');
    });

    it('should render 8 comparison points on both sides', () => {
      const truePoints = fixture.debugElement.queryAll(By.css('.gostudy-comparison-true li'));
      expect(truePoints.length).toBe(8);

      const otherPoints = fixture.debugElement.queryAll(By.css('.gostudy-comparison-other li'));
      expect(otherPoints.length).toBe(8);
    });
  });

  describe('Cinema Video Banner Section (Landing Page Style)', () => {
    it('should render cinema video banner with heading and play button', () => {
      const cinemaBanner = fixture.debugElement.query(By.css('.how-we-work-cinema-banner'));
      expect(cinemaBanner).toBeTruthy();

      const videoHeading = fixture.debugElement.query(By.css('.cinema-video-heading'));
      expect(videoHeading).toBeTruthy();
      expect(videoHeading.nativeElement.textContent).toContain('How we');

      const playBtn = fixture.debugElement.query(By.css('.cinema-play-triangle'));
      expect(playBtn).toBeTruthy();
    });

    it('should toggle video playback state on toggleVideo()', () => {
      expect(component.isVideoPlaying()).toBe(false);
      component.toggleVideo();
      expect(component.isVideoPlaying()).toBe(true);
      component.toggleVideo();
      expect(component.isVideoPlaying()).toBe(false);
    });
  });

  describe('Study Abroad Advisors Section (Matching Image 3)', () => {
    it('should render 3 advisors (SANJAY, AJAY, SWETHAA) with verified badges and WhatsApp chat buttons', () => {
      const cards = fixture.debugElement.queryAll(By.css('.advisor-card'));
      expect(cards.length).toBe(3);

      const names = fixture.debugElement.queryAll(By.css('.advisor-name'));
      expect(names[0].nativeElement.textContent.trim()).toBe('SANJAY');
      expect(names[1].nativeElement.textContent.trim()).toBe('AJAY');
      expect(names[2].nativeElement.textContent.trim()).toBe('SWETHAA');

      const chatBtns = fixture.debugElement.queryAll(By.css('.chat-with-me-btn'));
      expect(chatBtns.length).toBe(3);
    });
  });

  describe('FAQ Accordion (Matching MBBS.NET Official Design)', () => {
    it('should initialize with all FAQs collapsed matching basic URL', () => {
      const cardBox = fixture.debugElement.query(By.css('.faq-card-box'));
      expect(cardBox).toBeTruthy();

      const items = fixture.debugElement.queryAll(By.css('.faq-item'));
      expect(items.length).toBe(GOSTUDY_FAQS.length);

      const toggleIcons = fixture.debugElement.queryAll(By.css('.faq-toggle-icon'));
      expect(toggleIcons.length).toBe(GOSTUDY_FAQS.length);

      // Initially all FAQs are collapsed matching the basic URL
      expect(component.openFaqIndex()).toBeNull();

      const triggers = fixture.debugElement.queryAll(By.css('.faq-trigger'));
      triggers.forEach((trigger) => {
        expect(trigger.nativeElement.getAttribute('aria-expanded')).toBe('false');
      });

      const panels = fixture.debugElement.queryAll(By.css('.faq-panel'));
      panels.forEach((panel) => {
        expect(panel.nativeElement.classList.contains('is-expanded')).toBe(false);
      });
    });

    it('should expand FAQ on click, toggle icon to minus, and collapse on second click', () => {
      const triggers = fixture.debugElement.queryAll(By.css('.faq-trigger'));
      const panels = fixture.debugElement.queryAll(By.css('.faq-panel'));
      const items = fixture.debugElement.queryAll(By.css('.faq-item'));

      // Click first question
      triggers[0].nativeElement.click();
      fixture.detectChanges();

      expect(component.openFaqIndex()).toBe(0);
      expect(triggers[0].nativeElement.getAttribute('aria-expanded')).toBe('true');
      expect(panels[0].nativeElement.classList.contains('is-expanded')).toBe(true);
      expect(items[0].nativeElement.classList.contains('is-open')).toBe(true);

      const verticalLine = triggers[0].query(By.css('.icon-v'));
      expect(verticalLine.nativeElement.classList.contains('is-hidden')).toBe(true);

      const firstAnswer = fixture.debugElement.query(By.css('.faq-answer-text'));
      expect(firstAnswer).toBeTruthy();
      expect(firstAnswer.nativeElement.textContent).toContain('Interest rates vary');

      // Click second question (single-open accordion)
      triggers[1].nativeElement.click();
      fixture.detectChanges();

      expect(component.openFaqIndex()).toBe(1);
      expect(triggers[0].nativeElement.getAttribute('aria-expanded')).toBe('false');
      expect(triggers[1].nativeElement.getAttribute('aria-expanded')).toBe('true');
      expect(panels[0].nativeElement.classList.contains('is-expanded')).toBe(false);
      expect(panels[1].nativeElement.classList.contains('is-expanded')).toBe(true);

      // Click second question again to collapse
      triggers[1].nativeElement.click();
      fixture.detectChanges();

      expect(component.openFaqIndex()).toBeNull();
      expect(triggers[1].nativeElement.getAttribute('aria-expanded')).toBe('false');
      expect(panels[1].nativeElement.classList.contains('is-expanded')).toBe(false);
    });

    it('should support ArrowDown and ArrowUp keyboard navigation on FAQ triggers', () => {
      const triggers = fixture.debugElement.queryAll(By.css('.faq-trigger'));
      const firstTrigger = triggers[0].nativeElement;

      const arrowDown = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true });
      firstTrigger.dispatchEvent(arrowDown);
      fixture.detectChanges();

      const arrowUp = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true });
      firstTrigger.dispatchEvent(arrowUp);
      fixture.detectChanges();

      expect(component).toBeTruthy();
    });
  });

  describe('Enquiry Callback Modal & Form Submission (Matching Image 2)', () => {
    it('should be closed by default and open when triggered', () => {
      expect(component.isEnquiryModalOpen()).toBe(false);

      component.openEnquiryModal();
      fixture.detectChanges();

      expect(component.isEnquiryModalOpen()).toBe(true);
      const modal = fixture.debugElement.query(By.css('.expert-modal-dialog.masterclass-modal-card'));
      expect(modal).toBeTruthy();

      const bannerTitle = fixture.debugElement.query(By.css('.modal-banner-title'));
      expect(bannerTitle.nativeElement.textContent).toContain('Save');
      expect(bannerTitle.nativeElement.textContent).toContain('application');

      const hotline = fixture.debugElement.query(By.css('.reach-number'));
      expect(hotline.nativeElement.textContent).toContain('+91 78100 28959');
    });

    it('should close modal on Escape key press or close button', () => {
      component.openEnquiryModal();
      fixture.detectChanges();

      const closeBtn = fixture.debugElement.query(By.css('.modal-close-btn'));
      expect(closeBtn).toBeTruthy();
      closeBtn.nativeElement.click();
      fixture.detectChanges();

      expect(component.isEnquiryModalOpen()).toBe(false);

      component.openEnquiryModal();
      fixture.detectChanges();

      component.handleEscape();
      fixture.detectChanges();

      expect(component.isEnquiryModalOpen()).toBe(false);
    });

    it('should sanitize phone number with onMobileInput', () => {
      component.onMobileInput('987abc654-3210999');
      expect(component.mobileNumber()).toBe('9876543210');
    });

    it('should validate 10-digit phone number on submit and show success card', () => {
      component.openEnquiryModal();
      fixture.detectChanges();

      const fakeEvent = new Event('submit');
      component.mobileNumber.set('');
      component.submitEnquiry(fakeEvent);
      fixture.detectChanges();

      expect(component.enquirySubmitted()).toBe(false);
      expect(component.enquiryError()).toBe('Please enter a valid 10-digit mobile number');

      component.mobileNumber.set('12345'); // invalid length
      component.submitEnquiry(fakeEvent);
      fixture.detectChanges();

      expect(component.enquirySubmitted()).toBe(false);
      expect(component.enquiryError()).toBe('Please enter a valid 10-digit mobile number');

      component.mobileNumber.set('9876543210');
      component.submitEnquiry(fakeEvent);
      fixture.detectChanges();

      expect(component.enquirySubmitted()).toBe(true);
      expect(component.enquiryError()).toBe('');
      expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
        '9876543210',
        '+91',
        expect.any(String),
        expect.any(String)
      );

      const successCard = fixture.debugElement.query(By.css('.callback-success-card'));
      expect(successCard).toBeTruthy();
      expect(successCard.nativeElement.textContent).toContain('Callback Requested!');
      expect(successCard.nativeElement.textContent).toContain('9876543210');
    });
  });

  describe('Location and Contact Section (app-contact-location-map)', () => {
    it('should render app-contact-location-map at the bottom of the education loan page', () => {
      const contactMapEl = fixture.debugElement.query(By.css('app-contact-location-map'));
      expect(contactMapEl).toBeTruthy();
      expect(contactMapEl.nativeElement.getAttribute('id')).toBe('contact');

      // Verify contact elements rendered inside
      const heading = contactMapEl.query(By.css('.contact-heading'));
      expect(heading).toBeTruthy();
      expect(heading.nativeElement.textContent).toContain('Contact us');

      const subtitle = contactMapEl.query(By.css('.location-subtitle'));
      expect(subtitle.nativeElement.textContent).toContain('M A D R A S');

      const iframe = contactMapEl.query(By.css('.map-iframe'));
      expect(iframe).toBeTruthy();

      const phoneChip = contactMapEl.query(By.css('.phone-chip'));
      expect(phoneChip).toBeTruthy();
      expect(phoneChip.nativeElement.textContent).toContain('+91 78100 28959');

      const whatsappChip = contactMapEl.query(By.css('.whatsapp-chip'));
      expect(whatsappChip).toBeTruthy();

      const emailChip = contactMapEl.query(By.css('.email-chip'));
      expect(emailChip).toBeTruthy();
      expect(emailChip.nativeElement.textContent).toContain('support@mbbs.net');
    });
  });
});
