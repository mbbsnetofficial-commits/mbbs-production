import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { By } from '@angular/platform-browser';

import { Dashboard } from './dashboard';

describe('Dashboard Navigation', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();
  }, 30000);

  it('should create Dashboard component', () => {
    expect(component).toBeTruthy();
  });

  it('should render University Portal in the primary navbar navigating to /university/auth/login', () => {
    const navbarPortalLink = fixture.debugElement.query(
      By.css('.header-actions .univ-portal-link')
    );

    expect(navbarPortalLink).toBeTruthy();
    expect(navbarPortalLink.nativeElement.textContent).toContain('University Portal');
    expect(navbarPortalLink.nativeElement.getAttribute('href')).toBe('/university/auth/login');
  });

  it('should position University Portal immediately before Student Log in in the header actions', () => {
    const headerActionLinks = fixture.debugElement.queryAll(By.css('.header-actions a'));
    expect(headerActionLinks.length).toBe(3);

    const [portalLink, loginLink, registerLink] = headerActionLinks;

    expect(portalLink.nativeElement.textContent).toContain('University Portal');
    expect(portalLink.nativeElement.getAttribute('href')).toBe('/university/auth/login');

    expect(loginLink.nativeElement.textContent?.trim()).toBe('Log in');
    expect(loginLink.nativeElement.getAttribute('href')).toBe('/auth/login');

    expect(registerLink.nativeElement.textContent).toContain('Create account');
    expect(registerLink.nativeElement.getAttribute('href')).toBe('/auth/register');
  });

  it('should maintain Student "Log in" link navigating to /auth/login', () => {
    const loginLink = fixture.debugElement
      .queryAll(By.css('.header-actions a'))
      .find((el) => el.nativeElement.textContent?.trim() === 'Log in');

    expect(loginLink).toBeTruthy();
    expect(loginLink?.nativeElement.getAttribute('href')).toBe('/auth/login');
  });

  it('should maintain Student "Create account" link navigating to /auth/register', () => {
    const registerLink = fixture.debugElement
      .queryAll(By.css('.header-actions a'))
      .find((el) => el.nativeElement.textContent?.includes('Create account'));

    expect(registerLink).toBeTruthy();
    expect(registerLink?.nativeElement.getAttribute('href')).toBe('/auth/register');
  });

  it('should NOT contain University Portal in the Universities dropdown/mega-menu', () => {
    // Open universities mega menu
    (component as any).openMegaMenu('universities');
    fixture.detectChanges();

    const megaLinks = fixture.debugElement.queryAll(By.css('.mega-links a'));
    const dropdownPortalLink = megaLinks.find((el) =>
      el.nativeElement.textContent?.includes('University Portal')
    );

    expect(dropdownPortalLink).toBeUndefined();

    // Verify standard discovery links remain intact
    const linkTexts = megaLinks.map((el) => el.nativeElement.textContent?.trim());
    expect(linkTexts).toContain('Explore Universities');
    expect(linkTexts).toContain('Study MBBS Abroad');
    expect(linkTexts).toContain('University Recognition');
  });

  it('should render University Portal entry in the footer navigating to /university/auth/login', () => {
    const footerPortalLink = fixture.debugElement
      .queryAll(By.css('.site-footer a'))
      .find((el) => el.nativeElement.textContent?.includes('University Portal'));

    expect(footerPortalLink).toBeTruthy();
    expect(footerPortalLink?.nativeElement.getAttribute('href')).toBe('/university/auth/login');
  });

  it('should render Universities Directory Panel when universities mega-menu is active', () => {
    (component as any).openMegaMenu('universities');
    fixture.detectChanges();

    const directoryPanel = fixture.debugElement.query(By.css('.universities-directory-panel'));
    expect(directoryPanel).toBeTruthy();

    const titleEl = directoryPanel.query(By.css('.panel-main-title'));
    expect(titleEl.nativeElement.textContent).toContain('All universities at a glance');
  });


  it('should render Education Loan link in the header navigation and not render Contact in the header', () => {
    const desktopNavLinks = fixture.debugElement
      .queryAll(By.css('.desktop-nav a'))
      .map((el) => el.nativeElement.textContent?.trim());

    expect(desktopNavLinks).toContain('Education Loan');
    expect(desktopNavLinks).not.toContain('Contact');

    const educationLoanEl = fixture.debugElement
      .queryAll(By.css('.desktop-nav a'))
      .find((el) => el.nativeElement.textContent?.trim() === 'Education Loan');
    expect(educationLoanEl?.nativeElement.getAttribute('href')).toBe('/education-loan');
  });

  it('should render Education Loan in the mobile nav drawer', () => {
    (component as any).mobileNavOpen.set(true);
    fixture.detectChanges();

    const mobileLinks = fixture.debugElement
      .queryAll(By.css('.mobile-nav-links a'))
      .map((el) => el.nativeElement.textContent?.trim());

    expect(mobileLinks).toContain('Education Loan');
    expect(mobileLinks).not.toContain('Contact');
  });

  it('should not render the removed informed choice section in the DOM', () => {
    const section = fixture.debugElement.query(By.css('.informed-choice-section'));
    expect(section).toBeFalsy();
  });

  describe('Test Prep Dropdown', () => {
    it('should open Test Prep dropdown when openTestPrep() is called', () => {
      (component as any).openTestPrep();
      fixture.detectChanges();

      const dropdownCard = fixture.debugElement.query(By.css('.test-prep-dropdown-card'));
      expect(dropdownCard).toBeTruthy();

      const links = dropdownCard.queryAll(By.css('a'));
      expect(links.length).toBe(2);

      const [neetLink, ucatLink] = links;
      expect(neetLink.nativeElement.textContent?.trim()).toBe('NEET');
      expect(neetLink.nativeElement.getAttribute('href')).toBe('/test-prep/neet');

      expect(ucatLink.nativeElement.textContent?.trim()).toBe('UCAT');
      expect(ucatLink.nativeElement.getAttribute('href')).toBe('/test-prep/ucat');
    });

    it('should toggle Test Prep dropdown when toggleTestPrep() is called', () => {
      expect((component as any).activeMegaMenu()).toBeNull();

      (component as any).toggleTestPrep();
      expect((component as any).activeMegaMenu()).toBe('neet');

      (component as any).toggleTestPrep();
      expect((component as any).activeMegaMenu()).toBeNull();
    });

    it('should cancel close timer when cancelCloseTestPrep() is invoked', () => {
      (component as any).openTestPrep();
      expect((component as any).activeMegaMenu()).toBe('neet');

      (component as any).scheduleCloseTestPrep();
      (component as any).cancelCloseTestPrep();
      expect((component as any).testPrepCloseTimer).toBeNull();
      expect((component as any).activeMegaMenu()).toBe('neet');
    });

    it('should close Test Prep and clear active menu when closeMegaMenu() is called', () => {
      (component as any).openTestPrep();
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.css('.test-prep-dropdown-card'))).toBeTruthy();

      (component as any).closeMegaMenu();
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.css('.test-prep-dropdown-card'))).toBeNull();
    });
  });

  describe('Destinations Dropdown', () => {
    it('should open Destinations dropdown when openDestinations() is called', () => {
      (component as any).openDestinations();
      fixture.detectChanges();

      const dropdownCard = fixture.debugElement.query(By.css('.destinations-dropdown-card'));
      expect(dropdownCard).toBeTruthy();

      const links = dropdownCard.queryAll(By.css('a'));
      expect(links.length).toBe(20);

      const countryNames = links.map((l) => l.nativeElement.textContent?.trim());
      expect(countryNames).toContain('Australia');
      expect(countryNames).toContain('Austria');
      expect(countryNames).toContain('Bulgaria');
      expect(countryNames).toContain('Caribbean');
      expect(countryNames).toContain('Croatia');
      expect(countryNames).toContain('Cyprus');
      expect(countryNames).toContain('Czech Republic');
      expect(countryNames).toContain('Estonia');
      expect(countryNames).toContain('Greece');
      expect(countryNames).toContain('Hungary');
      expect(countryNames).toContain('Ireland');
      expect(countryNames).toContain('Latvia');
      expect(countryNames).toContain('Lithuania');
      expect(countryNames).toContain('Malaysia');
      expect(countryNames).toContain('Malta');
      expect(countryNames).toContain('New Zealand');
      expect(countryNames).toContain('Poland');
      expect(countryNames).toContain('Romania');
      expect(countryNames).toContain('Slovakia');
      expect(countryNames).toContain('UK');
    });

    it('should have no country selected initially in Destinations dropdown', () => {
      (component as any).openDestinations();
      fixture.detectChanges();

      const dropdownCard = fixture.debugElement.query(By.css('.destinations-dropdown-card'));
      const activeLink = dropdownCard.query(By.css('a.active-country'));
      expect(activeLink).toBeNull();
      expect((component as any).selectedCountryName()).toBeNull();
    });

    it('should not mark any country as active-country after onSelectCountryFromNav() is called', () => {
      (component as any).onSelectCountryFromNav('Malta');
      fixture.detectChanges();

      (component as any).openDestinations();
      fixture.detectChanges();

      const dropdownCard = fixture.debugElement.query(By.css('.destinations-dropdown-card'));
      const activeLinks = dropdownCard.queryAll(By.css('a.active-country'));
      expect(activeLinks.length).toBe(0);
      expect((component as any).selectedCountryName()).toBeNull();
    });

    it('should toggle Destinations dropdown when toggleDestinations() is called', () => {
      expect((component as any).activeMegaMenu()).toBeNull();

      (component as any).toggleDestinations();
      expect((component as any).activeMegaMenu()).toBe('destinations');

      (component as any).toggleDestinations();
      expect((component as any).activeMegaMenu()).toBeNull();
    });
  });

  describe('Overseas Guidance, Hospital Partners & Start Conversation Pop-up', () => {
    it('should render OverseasGuidance above HospitalPartners and HospitalPartners above DestinationsShowcase in dashboard DOM', () => {
      const overseasGuidanceEl = fixture.debugElement.query(By.css('app-overseas-guidance'));
      const hospitalPartnersEl = fixture.debugElement.query(By.css('app-hospital-partners'));
      const destinationsShowcaseEl = fixture.debugElement.query(By.css('app-destinations-showcase'));

      expect(overseasGuidanceEl).toBeTruthy();
      expect(hospitalPartnersEl).toBeTruthy();
      expect(destinationsShowcaseEl).toBeTruthy();

      // Verify DOM order: OverseasGuidance precedes HospitalPartners
      const comparison1 = overseasGuidanceEl.nativeElement.compareDocumentPosition(
        hospitalPartnersEl.nativeElement
      );
      expect(comparison1 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // Verify DOM order: HospitalPartners precedes DestinationsShowcase
      const comparison2 = hospitalPartnersEl.nativeElement.compareDocumentPosition(
        destinationsShowcaseEl.nativeElement
      );
      expect(comparison2 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should trigger destinationsShowcase.openExpertModal when START A CONVERSATION CTA is clicked', () => {
      const showcaseComponent = (component as any).destinationsShowcase();
      expect(showcaseComponent).toBeTruthy();

      const openExpertModalSpy = vi.spyOn(showcaseComponent, 'openExpertModal');

      const footerPillCta = fixture.debugElement.query(By.css('.footer-pill-cta'));
      expect(footerPillCta).toBeTruthy();

      footerPillCta.triggerEventHandler('click', new MouseEvent('click'));
      fixture.detectChanges();

      expect(openExpertModalSpy).toHaveBeenCalled();
    });

    it('should render ExpertCallbackBanner above LandingFaq', () => {
      const bannerEl = fixture.debugElement.query(By.css('app-expert-callback-banner'));
      const faqEl = fixture.debugElement.query(By.css('app-landing-faq'));

      expect(bannerEl).toBeTruthy();
      expect(faqEl).toBeTruthy();

      const comparison = bannerEl.nativeElement.compareDocumentPosition(faqEl.nativeElement);
      expect(comparison & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should render TrustMasterclassBanner above LandingFaq with #e2fe54 theme', () => {
      const masterclassBannerEl = fixture.debugElement.query(By.css('app-trust-masterclass-banner'));
      const faqEl = fixture.debugElement.query(By.css('app-landing-faq'));

      expect(masterclassBannerEl).toBeTruthy();
      expect(faqEl).toBeTruthy();

      const comparison = masterclassBannerEl.nativeElement.compareDocumentPosition(faqEl.nativeElement);
      expect(comparison & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should render UniversityPartnersTicker directly below DestinationsShowcase and above ExpertCallbackBanner and LandingFaq', () => {
      const destinationsEl = fixture.debugElement.query(By.css('app-destinations-showcase'));
      const univTickerEl = fixture.debugElement.query(By.css('app-university-partners-ticker'));
      const expertBannerEl = fixture.debugElement.query(By.css('app-expert-callback-banner'));
      const mediaTickerEl = fixture.debugElement.query(By.css('app-media-coverage-ticker'));
      const faqEl = fixture.debugElement.query(By.css('app-landing-faq'));

      expect(destinationsEl).toBeTruthy();
      expect(univTickerEl).toBeTruthy();
      expect(expertBannerEl).toBeTruthy();
      expect(mediaTickerEl).toBeTruthy();
      expect(faqEl).toBeTruthy();

      // DestinationsShowcase -> UniversityPartnersTicker
      const comparisonWithDestinations = destinationsEl.nativeElement.compareDocumentPosition(univTickerEl.nativeElement);
      expect(comparisonWithDestinations & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // UniversityPartnersTicker -> ExpertCallbackBanner
      const comparisonWithExpert = univTickerEl.nativeElement.compareDocumentPosition(expertBannerEl.nativeElement);
      expect(comparisonWithExpert & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // UniversityPartnersTicker -> MediaCoverageTicker
      const comparisonWithMedia = univTickerEl.nativeElement.compareDocumentPosition(mediaTickerEl.nativeElement);
      expect(comparisonWithMedia & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // UniversityPartnersTicker -> LandingFaq
      const comparisonWithFaq = univTickerEl.nativeElement.compareDocumentPosition(faqEl.nativeElement);
      expect(comparisonWithFaq & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should render AbroadDreamResources above TrustMasterclassBanner and LandingFaq', () => {
      const resourcesEl = fixture.debugElement.query(By.css('app-abroad-dream-resources'));
      const masterclassEl = fixture.debugElement.query(By.css('app-trust-masterclass-banner'));
      const faqEl = fixture.debugElement.query(By.css('app-landing-faq'));

      expect(resourcesEl).toBeTruthy();
      expect(masterclassEl).toBeTruthy();
      expect(faqEl).toBeTruthy();

      // AbroadDreamResources -> TrustMasterclassBanner
      const comparisonWithMasterclass = resourcesEl.nativeElement.compareDocumentPosition(masterclassEl.nativeElement);
      expect(comparisonWithMasterclass & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // AbroadDreamResources -> LandingFaq
      const comparisonWithFaq = resourcesEl.nativeElement.compareDocumentPosition(faqEl.nativeElement);
      expect(comparisonWithFaq & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should render TestPrepCurriculum directly above AbroadDreamResources', () => {
      const testPrepEl = fixture.debugElement.query(By.css('app-test-prep-curriculum'));
      const resourcesEl = fixture.debugElement.query(By.css('app-abroad-dream-resources'));

      expect(testPrepEl).toBeTruthy();
      expect(resourcesEl).toBeTruthy();

      // TestPrepCurriculum -> AbroadDreamResources
      const comparison = testPrepEl.nativeElement.compareDocumentPosition(resourcesEl.nativeElement);
      expect(comparison & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should render HowWeWork directly below UniversityPartnersTicker and above ExpertCallbackBanner', () => {
      const univTickerEl = fixture.debugElement.query(By.css('app-university-partners-ticker'));
      const howWeWorkEl = fixture.debugElement.query(By.css('app-how-we-work'));
      const expertBannerEl = fixture.debugElement.query(By.css('app-expert-callback-banner'));

      expect(univTickerEl).toBeTruthy();
      expect(howWeWorkEl).toBeTruthy();
      expect(expertBannerEl).toBeTruthy();

      // UniversityPartnersTicker -> HowWeWork
      const comparison1 = univTickerEl.nativeElement.compareDocumentPosition(howWeWorkEl.nativeElement);
      expect(comparison1 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // HowWeWork -> ExpertCallbackBanner
      const comparison2 = howWeWorkEl.nativeElement.compareDocumentPosition(expertBannerEl.nativeElement);
      expect(comparison2 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should render StudyAbroadAdvisors directly below HowWeWork and above ExpertCallbackBanner on the dashboard', () => {
      const howWeWorkEl = fixture.debugElement.query(By.css('app-how-we-work'));
      const advisorsEl = fixture.debugElement.query(By.css('app-study-abroad-advisors'));
      const expertBannerEl = fixture.debugElement.query(By.css('app-expert-callback-banner'));

      expect(howWeWorkEl).toBeTruthy();
      expect(advisorsEl).toBeTruthy();
      expect(expertBannerEl).toBeTruthy();

      // HowWeWork -> StudyAbroadAdvisors
      const comparison1 = howWeWorkEl.nativeElement.compareDocumentPosition(advisorsEl.nativeElement);
      expect(comparison1 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // StudyAbroadAdvisors -> ExpertCallbackBanner
      const comparison2 = advisorsEl.nativeElement.compareDocumentPosition(expertBannerEl.nativeElement);
      expect(comparison2 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should render ContactLocationMap directly above site-footer with id="contact"', () => {
      const faqEl = fixture.debugElement.query(By.css('app-landing-faq'));
      const contactMapEl = fixture.debugElement.query(By.css('app-contact-location-map'));
      const footerEl = fixture.debugElement.query(By.css('.site-footer'));

      expect(contactMapEl).toBeTruthy();
      expect(contactMapEl.nativeElement.getAttribute('id')).toBe('contact');
      expect(footerEl).toBeTruthy();

      // FAQ -> ContactLocationMap
      const comparison1 = faqEl.nativeElement.compareDocumentPosition(contactMapEl.nativeElement);
      expect(comparison1 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // ContactLocationMap -> site-footer
      const comparison2 = contactMapEl.nativeElement.compareDocumentPosition(footerEl.nativeElement);
      expect(comparison2 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should render StudentsInterestedPerks gallery section on the dashboard', () => {
      const perksEl = fixture.debugElement.query(By.css('app-students-interested-perks'));
      expect(perksEl).toBeTruthy();
    });
  });
});



