import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';

import { of } from 'rxjs';
import { vi } from 'vitest';
import { CseService } from '../../../../../shared/services/cse.service';
import {
  DestinationsShowcase,
  DESTINATION_COUNTRIES,
} from './destinations-showcase';

describe('DestinationsShowcase Component', () => {
  let component: DestinationsShowcase;
  let fixture: ComponentFixture<DestinationsShowcase>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(of({ status: 'success' })),
    };

    await TestBed.configureTestingModule({
      imports: [DestinationsShowcase],
      providers: [
        provideRouter([]),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DestinationsShowcase);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create DestinationsShowcase component', () => {
    expect(component).toBeTruthy();
  });

  it('should render all 20 destination countries in the selector rail', () => {
    const pills = fixture.debugElement.queryAll(By.css('.country-pill'));
    expect(pills.length).toBe(20);

    const countryNames = pills.map((p) => p.query(By.css('.pill-name')).nativeElement.textContent?.trim());
    expect(countryNames).toContain('UK');
    expect(countryNames).toContain('Ireland');
    expect(countryNames).toContain('Australia');
    expect(countryNames).toContain('New Zealand');
    expect(countryNames).toContain('Czech Republic');
  });

  it('should default to Caribbean with correct title, benefits, and Talk to a Caribbean expert button', () => {
    const titleGraphic = fixture.debugElement.query(By.css('.country-title-graphic'));
    expect(titleGraphic).toBeTruthy();
    expect(titleGraphic.nativeElement.getAttribute('src')).toBe('assets/destinations/caribbean-title.png');
    expect(titleGraphic.nativeElement.getAttribute('alt')).toBe('CARIBBEAN');

    const subtitleEl = fixture.debugElement.query(By.css('.benefits-subtitle'));
    expect(subtitleEl.nativeElement.textContent).toContain('Benefits of Studying in the Caribbean');

    const benefitItems = fixture.debugElement.queryAll(By.css('.benefit-item'));
    expect(benefitItems.length).toBe(5);
    expect(benefitItems[0].nativeElement.textContent).toContain('Direct USMLE-aligned curriculum');

    const expertBtn = fixture.debugElement.query(By.css('.talk-expert-btn'));
    expect(expertBtn.nativeElement.textContent?.trim()).toBe('Talk to a Caribbean expert');
    expect(expertBtn.nativeElement.classList.contains('btn-dark')).toBe(true);

    const showcaseCard = fixture.debugElement.query(By.css('.showcase-card'));
    expect(showcaseCard.nativeElement.classList.contains('theme-caribbean')).toBe(true);

    const landmarkImg = fixture.debugElement.query(By.css('.landmark-img-asset'));
    expect(landmarkImg).toBeTruthy();
    expect(landmarkImg.nativeElement.getAttribute('src')).toBe('assets/destinations/caribbean-landmark.png');
  });

  it('should update showcase card when UK is selected with brush title and landmark asset', () => {
    const ukCountry = DESTINATION_COUNTRIES.find((c) => c.shortName === 'UK')!;
    component.selectCountry(ukCountry);
    fixture.detectChanges();

    const titleGraphic = fixture.debugElement.query(By.css('.country-title-graphic'));
    expect(titleGraphic).toBeTruthy();
    expect(titleGraphic.nativeElement.getAttribute('src')).toBe('assets/destinations/uk-title.png');
    expect(titleGraphic.nativeElement.getAttribute('alt')).toBe('UNITED KINGDOM');

    const subtitleEl = fixture.debugElement.query(By.css('.benefits-subtitle'));
    expect(subtitleEl.nativeElement.textContent).toContain('Benefits of Studying in the UK');

    const benefitItems = fixture.debugElement.queryAll(By.css('.benefit-item'));
    expect(benefitItems[0].nativeElement.textContent).toContain('50 out of the 100 top Universities');

    const expertBtn = fixture.debugElement.query(By.css('.talk-expert-btn'));
    expect(expertBtn.nativeElement.textContent?.trim()).toBe('Talk to an UK expert');
    expect(expertBtn.nativeElement.classList.contains('btn-red')).toBe(true);

    const showcaseCard = fixture.debugElement.query(By.css('.showcase-card'));
    expect(showcaseCard.nativeElement.classList.contains('theme-uk')).toBe(true);

    const landmarkImg = fixture.debugElement.query(By.css('.landmark-img-asset'));
    expect(landmarkImg).toBeTruthy();
    expect(landmarkImg.nativeElement.getAttribute('src')).toBe('assets/destinations/uk-landmark.png');
  });

  it('should update showcase card when Ireland is selected', () => {
    const irelandCountry = DESTINATION_COUNTRIES.find((c) => c.shortName === 'Ireland')!;
    component.selectCountry(irelandCountry);
    fixture.detectChanges();

    const titleGraphic = fixture.debugElement.query(By.css('.country-title-graphic'));
    expect(titleGraphic).toBeTruthy();
    expect(titleGraphic.nativeElement.getAttribute('src')).toBe('assets/destinations/ireland-title.png');
    expect(titleGraphic.nativeElement.getAttribute('alt')).toBe('IRELAND');

    const subtitleEl = fixture.debugElement.query(By.css('.benefits-subtitle'));
    expect(subtitleEl.nativeElement.textContent).toContain('Benefits of Studying in Ireland');

    const benefitItems = fixture.debugElement.queryAll(By.css('.benefit-item'));
    expect(benefitItems[0].nativeElement.textContent).toContain('All Irish universities are ranked in the top 3%');

    const expertBtn = fixture.debugElement.query(By.css('.talk-expert-btn'));
    expect(expertBtn.nativeElement.textContent?.trim()).toBe('Talk to an Ireland expert');
    expect(expertBtn.nativeElement.classList.contains('btn-dark')).toBe(true);

    const showcaseCard = fixture.debugElement.query(By.css('.showcase-card'));
    expect(showcaseCard.nativeElement.classList.contains('theme-ireland')).toBe(true);
  });

  it('should select country by name and render landmark image and title graphic for all countries with cutouts', () => {
    const countriesWithCutouts = [
      { name: 'UK', img: 'assets/destinations/uk-landmark.png', titleImg: 'assets/destinations/uk-title.png', theme: 'theme-uk' },
      { name: 'Australia', img: 'assets/destinations/australia-landmark.png', titleImg: 'assets/destinations/australia-title.png', theme: 'theme-australia' },
      { name: 'Austria', img: 'assets/destinations/austria-landmark.png', titleImg: 'assets/destinations/austria-title.png', theme: 'theme-austria' },
      { name: 'Bulgaria', img: 'assets/destinations/bulgaria-landmark.png', titleImg: 'assets/destinations/bulgaria-title.png', theme: 'theme-bulgaria' },
      { name: 'Caribbean', img: 'assets/destinations/caribbean-landmark.png', titleImg: 'assets/destinations/caribbean-title.png', theme: 'theme-caribbean' },
      { name: 'Croatia', img: 'assets/destinations/croatia-landmark.png', titleImg: 'assets/destinations/croatia-title.png', theme: 'theme-croatia' },
      { name: 'Cyprus', img: 'assets/destinations/cyprus-landmark.png', titleImg: 'assets/destinations/cyprus-title.png', theme: 'theme-cyprus' },
      { name: 'Czech Republic', img: 'assets/destinations/czech-landmark.png', titleImg: 'assets/destinations/czech-title.png', theme: 'theme-czech' },
      { name: 'Estonia', img: 'assets/destinations/estonia-landmark.png', titleImg: 'assets/destinations/estonia-title.png', theme: 'theme-estonia' },
      { name: 'Greece', img: 'assets/destinations/greece-landmark.png', titleImg: 'assets/destinations/greece-title.png', theme: 'theme-greece' },
      { name: 'Hungary', img: 'assets/destinations/hungary-landmark.png', titleImg: 'assets/destinations/hungary-title.png', theme: 'theme-hungary' },
      { name: 'Latvia', img: 'assets/destinations/latvia-landmark.png', titleImg: 'assets/destinations/latvia-title.png', theme: 'theme-latvia' },
      { name: 'Lithuania', img: 'assets/destinations/lithuania-landmark.png', titleImg: 'assets/destinations/lithuania-title.png', theme: 'theme-lithuania' },
      { name: 'Malaysia', img: 'assets/destinations/malaysia-landmark.png', titleImg: 'assets/destinations/malaysia-title.png', theme: 'theme-malaysia' },
      { name: 'Malta', img: 'assets/destinations/malta-landmark.png', titleImg: 'assets/destinations/malta-title.png', theme: 'theme-malta' },
      { name: 'New Zealand', img: 'assets/destinations/newzealand-landmark.png', titleImg: 'assets/destinations/newzealand-title.png', theme: 'theme-newzealand' },
      { name: 'Poland', img: 'assets/destinations/poland-landmark.png', titleImg: 'assets/destinations/poland-title.png', theme: 'theme-poland' },
      { name: 'Romania', img: 'assets/destinations/romania-landmark.png', titleImg: 'assets/destinations/romania-title.png', theme: 'theme-romania' },
      { name: 'Slovakia', img: 'assets/destinations/slovakia-landmark.png', titleImg: 'assets/destinations/slovakia-title.png', theme: 'theme-slovakia' },
    ];

    for (const item of countriesWithCutouts) {
      component.selectCountryByName(item.name);
      fixture.detectChanges();

      expect(component.selectedCountry().shortName).toBe(item.name);
      expect(component.selectedCountry().landmarkImg).toBe(item.img);
      expect(component.selectedCountry().titleImg).toBe(item.titleImg);

      const showcaseCard = fixture.debugElement.query(By.css('.showcase-card'));
      expect(showcaseCard.nativeElement.classList.contains(item.theme)).toBe(true);

      const landmarkImg = fixture.debugElement.query(By.css('.landmark-img-asset'));
      expect(landmarkImg).toBeTruthy();
      expect(landmarkImg.nativeElement.getAttribute('src')).toBe(item.img);

      const titleGraphic = fixture.debugElement.query(By.css('.country-title-graphic'));
      expect(titleGraphic).toBeTruthy();
      expect(titleGraphic.nativeElement.getAttribute('src')).toBe(item.titleImg);
    }
  });

  describe('Pop-up Modal (Image 3)', () => {
    it('should NOT render expert modal by default', () => {
      expect(fixture.debugElement.query(By.css('.expert-modal-backdrop'))).toBeNull();
    });

    it('should open expert modal when Talk to expert button is clicked', () => {
      const expertBtn = fixture.debugElement.query(By.css('.talk-expert-btn'));
      expertBtn.triggerEventHandler('click', null);
      fixture.detectChanges();

      const modalBackdrop = fixture.debugElement.query(By.css('.expert-modal-backdrop'));
      expect(modalBackdrop).toBeTruthy();

      const bannerTitle = modalBackdrop.query(By.css('.modal-banner-title'));
      expect(bannerTitle.nativeElement.textContent).toContain('Save');
      expect(bannerTitle.nativeElement.textContent).toContain('big on your');
      expect(bannerTitle.nativeElement.textContent).toContain('application');
      expect(bannerTitle.nativeElement.textContent).toContain('fees!');

      const leadHeading = modalBackdrop.query(By.css('.modal-lead-heading'));
      expect(leadHeading.nativeElement.textContent).toContain('We are just a call away from making your');
      expect(leadHeading.nativeElement.textContent).toContain('dreams into reality!!');

      const hotline = modalBackdrop.query(By.css('.reach-number'));
      expect(hotline.nativeElement.textContent?.trim()).toBe('+91 78100 28959');
      expect(hotline.nativeElement.getAttribute('href')).toBe('tel:+917810028959');

      const qrLink = modalBackdrop.query(By.css('.qr-code-link'));
      expect(qrLink).toBeTruthy();
      expect(qrLink.nativeElement.getAttribute('href')).toContain('https://wa.me/917810028959');

      const logoImg = modalBackdrop.query(By.css('.modal-brand-logo-img'));
      expect(logoImg).toBeTruthy();
      expect(logoImg.nativeElement.getAttribute('src')).toBe('/images/app-logo.png');

      const capImg = modalBackdrop.query(By.css('.grad-cap-3d-img'));
      expect(capImg).toBeTruthy();
      expect(capImg.nativeElement.getAttribute('src')).toBe('/images/grad-cap-3d-clean.png');
    });

    it('should close expert modal when close button is clicked', () => {
      component.openExpertModal();
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.css('.expert-modal-backdrop'))).toBeTruthy();

      const closeBtn = fixture.debugElement.query(By.css('.modal-close-btn'));
      closeBtn.triggerEventHandler('click', null);
      fixture.detectChanges();

      expect(fixture.debugElement.query(By.css('.expert-modal-backdrop'))).toBeNull();
    });

    it('should close expert modal on document Escape key', () => {
      component.openExpertModal();
      fixture.detectChanges();
      expect(component.isExpertModalOpen()).toBe(true);

      component.handleEscape();
      fixture.detectChanges();

      expect(component.isExpertModalOpen()).toBe(false);
    });

    it('should validate 10-digit mobile number and display callback confirmation', () => {
      component.openExpertModal();
      fixture.detectChanges();

      // Submit invalid phone number
      component.mobileNumber.set('1234');
      const submitEvent = new SubmitEvent('submit', { cancelable: true });
      component.submitCallbackRequest(submitEvent);
      fixture.detectChanges();

      expect(component.callbackSubmitted()).toBe(false);
      expect(component.callbackError()).toBe('Please enter a valid 10-digit mobile number');

      // Submit valid phone number
      component.mobileNumber.set('9876543210');
      component.submitCallbackRequest(submitEvent);
      fixture.detectChanges();

      expect(component.callbackSubmitted()).toBe(true);
      expect(component.callbackError()).toBe('');
      expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
        '9876543210',
        '+91',
        expect.stringContaining('destination'),
        expect.any(String)
      );

      const successCard = fixture.debugElement.query(By.css('.callback-success-card'));
      expect(successCard).toBeTruthy();
      expect(successCard.nativeElement.textContent).toContain('Callback Requested!');
      expect(successCard.nativeElement.textContent).toContain('specialist will call you shortly');
      expect(successCard.nativeElement.textContent).not.toContain('9876543210');
      expect(component.mobileNumber()).toBe('');
    });
  });
});
