import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  UniversityPartnersTicker,
  ALL_PARTNER_UNIVERSITIES,
  ROW_1_UNIVERSITIES,
  ROW_2_UNIVERSITIES,
  ROW_3_UNIVERSITIES,
  ROW_4_UNIVERSITIES,
} from './university-partners-ticker';

describe('UniversityPartnersTicker Component', () => {
  let component: UniversityPartnersTicker;
  let fixture: ComponentFixture<UniversityPartnersTicker>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UniversityPartnersTicker],
    }).compileComponents();

    fixture = TestBed.createComponent(UniversityPartnersTicker);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create UniversityPartnersTicker component', () => {
    expect(component).toBeTruthy();
  });

  it('should render the exact section heading matching reference image', () => {
    const headingEl = fixture.debugElement.query(By.css('.univ-partners-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent.trim()).toBe('Our University Partners');
  });

  it('should have all key partner universities in the dataset', () => {
    expect(ALL_PARTNER_UNIVERSITIES.length).toBe(184);

    const names = ALL_PARTNER_UNIVERSITIES.map((u) => u.name);

    // Verify key partner universities from user prompt and Image 1 reference are present
    expect(names).toContain('Curtin University');
    expect(names).toContain('Griffith University');
    expect(names).toContain('Monash University');
    expect(names).toContain('University of Sydney');
    expect(names).toContain('Semmelweis University');
    expect(names).toContain('Trinity College Dublin');
    expect(names).toContain('King’s College London');
    expect(names).toContain('University of Edinburgh');
    expect(names).toContain('Charles University – Faculty (Hradec Králové)');
    expect(names).toContain('University of Malaya');
    expect(names).toContain('Jagiellonian University');
    expect(names).toContain('Carol Davila University of Medicine');

    // Verify Image 1 visible GoStudy anchor partners
    expect(names).toContain('CCT College Dublin');
    expect(names).toContain('Coast Mountain College');
    expect(names).toContain('Coventry University');
    expect(names).toContain('EIDM Fashion & Luxury Business School');
    expect(names).toContain('Istituto Marangoni');
    expect(names).toContain('Lancaster University');
    expect(names).toContain('NCAD Dublin');
    expect(names).toContain('Newcastle University');
  });

  it('should partition universities into 4 balanced rows matching Image 1 reference sequence', () => {
    expect(ROW_1_UNIVERSITIES.length).toBe(46);
    expect(ROW_2_UNIVERSITIES.length).toBe(46);
    expect(ROW_3_UNIVERSITIES.length).toBe(46);
    expect(ROW_4_UNIVERSITIES.length).toBe(46);

    // Verify Image 1 initial sequence in rows
    expect(ROW_1_UNIVERSITIES[0].name).toBe('CCT College Dublin');
    expect(ROW_1_UNIVERSITIES[1].name).toBe('Coast Mountain College');
    expect(ROW_1_UNIVERSITIES[2].name).toBe('Coventry University');
    expect(ROW_1_UNIVERSITIES[3].name).toBe('Curtin University');

    expect(ROW_2_UNIVERSITIES[0].name).toBe('EIDM Fashion & Luxury Business School');
    expect(ROW_2_UNIVERSITIES[1].name).toBe('EM Normandie');

    expect(ROW_3_UNIVERSITIES[0].name).toBe('Istituto Marangoni');
    expect(ROW_3_UNIVERSITIES[1].name).toBe('Institute of Technology Carlow');

    expect(ROW_4_UNIVERSITIES[0].name).toBe('NCAD Dublin');
    expect(ROW_4_UNIVERSITIES[1].name).toBe('National College of Ireland');

    expect(component.row1.length).toBe(92); // 46 doubled for seamless marquee
    expect(component.row2.length).toBe(92);
    expect(component.row3.length).toBe(92);
    expect(component.row4.length).toBe(92);
  });

  it('should render 4 distinct scrolling row wrappers', () => {
    const rowWrappers = fixture.debugElement.queryAll(By.css('.univ-row-wrapper'));
    expect(rowWrappers.length).toBe(4);
  });

  it('should render left and right gradient blur masks for edge fade', () => {
    const leftMask = fixture.debugElement.query(By.css('.scroll-fade-left'));
    const rightMask = fixture.debugElement.query(By.css('.scroll-fade-right'));

    expect(leftMask).toBeTruthy();
    expect(rightMask).toBeTruthy();
  });

  it('should render university logo cards with authentic logo images matching reference design', () => {
    const cards = fixture.debugElement.queryAll(By.css('.univ-card'));
    expect(cards.length).toBeGreaterThan(100);

    const logoImgs = fixture.debugElement.queryAll(By.css('.univ-logo-img'));
    expect(logoImgs.length).toBeGreaterThan(100);

    const firstImg = logoImgs[0].nativeElement as HTMLImageElement;
    expect(firstImg.src).toContain('/images/universities/');
    expect(firstImg.alt).toBeTruthy();
    expect(firstImg.getAttribute('loading')).toBe('lazy');
  });

  it('should render both the logo and the university name lockup on every single card', () => {
    const cards = fixture.debugElement.queryAll(By.css('.univ-card'));
    const lockups = fixture.debugElement.queryAll(By.css('.univ-lockup'));
    const names = fixture.debugElement.queryAll(By.css('.univ-lockup-main'));

    expect(lockups.length).toBe(cards.length);
    expect(names.length).toBe(cards.length);

    // Verify first card has both logo and visible name text
    const firstCard = cards[0];
    const cardImg = firstCard.query(By.css('.univ-logo-img'));
    const cardTitle = firstCard.query(By.css('.univ-lockup-main'));
    expect(cardImg).toBeTruthy();
    expect(cardTitle).toBeTruthy();
    expect(cardTitle.nativeElement.textContent.trim().length).toBeGreaterThan(0);
  });

  it('should ensure all partner university logoUrls point to valid image files', () => {
    for (const univ of ALL_PARTNER_UNIVERSITIES) {
      expect(univ.logoUrl).toBeTruthy();
      expect(univ.logoUrl.startsWith('/images/universities/')).toBe(true);
      expect(univ.displayMain).toBeTruthy();
      expect(univ.displaySub).toBeTruthy();
    }
  });
});
