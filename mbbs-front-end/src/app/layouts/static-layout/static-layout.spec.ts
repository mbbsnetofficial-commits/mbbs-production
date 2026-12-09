import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { By } from '@angular/platform-browser';
import { StaticLayout } from './static-layout';
import { MBBS_DESTINATION_COUNTRIES } from '../../shared/constants/destinations.constant';

describe('StaticLayout', () => {
  let component: StaticLayout;
  let fixture: ComponentFixture<StaticLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaticLayout],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(StaticLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render all 20 destination countries matching mbbs.net landing page in Destinations dropdown', () => {
    expect(component.destinationCountries.length).toBe(20);
    expect(component.destinationCountries).toEqual(MBBS_DESTINATION_COUNTRIES);

    component.openDestinations();
    fixture.detectChanges();

    const dropdownCard = fixture.debugElement.query(By.css('.destinations-dropdown-card'));
    expect(dropdownCard).toBeTruthy();

    const countryLinks = dropdownCard.queryAll(By.css('a'));
    expect(countryLinks.length).toBe(20);

    const countryNames = countryLinks.map((l) => l.nativeElement.textContent?.trim());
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

  it('should render Our Services link at the last position in header desktop nav and not render Guidance', () => {
    const desktopNavLinks = fixture.debugElement.queryAll(By.css('.desktop-nav > a'));
    const linkTexts = desktopNavLinks.map((l) => l.nativeElement.textContent?.trim());
    expect(linkTexts).toContain('Our Services');
    expect(linkTexts).not.toContain('Guidance');
    expect(linkTexts[linkTexts.length - 1]).toBe('Our Services');

    const servicesLink = desktopNavLinks.find(
      (l) => l.nativeElement.textContent?.trim() === 'Our Services'
    );
    expect(servicesLink?.attributes['routerLink']).toBe('/free-premium-services');
  });

  it('should render Our Services link in mobile nav drawer when opened', () => {
    component.toggleMobileNav();
    fixture.detectChanges();

    const mobileNavLinks = fixture.debugElement.queryAll(By.css('.mobile-nav-links a'));
    const linkTexts = mobileNavLinks.map((l) => l.nativeElement.textContent?.trim());
    expect(linkTexts).toContain('Our Services');
    expect(linkTexts).not.toContain('Guidance');
  });
});
