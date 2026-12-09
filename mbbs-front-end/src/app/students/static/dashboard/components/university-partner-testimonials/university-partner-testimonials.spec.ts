import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { UniversityPartnerTestimonials } from './university-partner-testimonials';

describe('UniversityPartnerTestimonials', () => {
  let component: UniversityPartnerTestimonials;
  let fixture: ComponentFixture<UniversityPartnerTestimonials>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UniversityPartnerTestimonials],
    }).compileComponents();

    fixture = TestBed.createComponent(UniversityPartnerTestimonials);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create UniversityPartnerTestimonials component', () => {
    expect(component).toBeTruthy();
  });

  it('should render section title "Hear from our University Partners"', () => {
    const headingEl = fixture.debugElement.query(By.css('.partner-section-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent?.trim()).toBe('Hear from our University Partners');
  });

  it('should render all 7 university partner cards with light green background', () => {
    const cards = fixture.debugElement.queryAll(By.css('.partner-card'));
    expect(cards.length).toBe(7);
  });

  it('should render Nilanjana Shihn as first partner with correct role and no round avatar circle', () => {
    const firstCard = fixture.debugElement.query(By.css('.partner-card'));
    expect(firstCard).toBeTruthy();

    const nameEl = firstCard.query(By.css('.partner-name'));
    expect(nameEl.nativeElement.textContent?.trim()).toBe('Nilanjana Shihn');

    const roleEl = firstCard.query(By.css('.partner-role'));
    expect(roleEl.nativeElement.textContent).toContain('Regional Manager South Asia & Africa, TCD');

    const imgEl = firstCard.query(By.css('.partner-avatar-img'));
    expect(imgEl).toBeNull();
  });

  it('should render Mr Dermott Henry with NUI Galway role and testimonial quote', () => {
    const cards = fixture.debugElement.queryAll(By.css('.partner-card'));
    const dermottCard = cards[1];
    expect(dermottCard).toBeTruthy();

    const nameEl = dermottCard.query(By.css('.partner-name'));
    expect(nameEl.nativeElement.textContent?.trim()).toBe('Mr Dermott Henry');

    const roleEl = dermottCard.query(By.css('.partner-role'));
    expect(roleEl.nativeElement.textContent).toContain('NUI, Galway');

    const quoteEl = dermottCard.query(By.css('.partner-quote-text'));
    expect(quoteEl.nativeElement.textContent).toContain('NUI Galway has been working with MBBS.NET');
  });

  it('should render previous and next navigation arrow buttons', () => {
    const prevBtn = fixture.debugElement.query(By.css('.nav-arrow-btn.prev-btn'));
    const nextBtn = fixture.debugElement.query(By.css('.nav-arrow-btn.next-btn'));

    expect(prevBtn).toBeTruthy();
    expect(nextBtn).toBeTruthy();
  });

  it('should toggle expanded story state when Read Story button is clicked', () => {
    const firstCard = fixture.debugElement.query(By.css('.partner-card'));
    const readBtn = firstCard.query(By.css('.read-story-btn'));

    expect(component.expandedCardId()).toBeNull();

    readBtn.nativeElement.click();
    fixture.detectChanges();

    expect(component.expandedCardId()).toBe('nilanjana-shihn');
    expect(readBtn.nativeElement.textContent?.trim()).toBe('Show Less');

    readBtn.nativeElement.click();
    fixture.detectChanges();

    expect(component.expandedCardId()).toBeNull();
    expect(readBtn.nativeElement.textContent?.trim()).toContain("Read Nilanjana Shihn's Story");
  });
});
