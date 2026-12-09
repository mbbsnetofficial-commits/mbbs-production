import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PremiumAwards } from './premium-awards';

describe('PremiumAwards', () => {
  let component: PremiumAwards;
  let fixture: ComponentFixture<PremiumAwards>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PremiumAwards],
    }).compileComponents();

    fixture = TestBed.createComponent(PremiumAwards);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create PremiumAwards component', () => {
    expect(component).toBeTruthy();
  });

  it('should render section title "Our Premium Awards"', () => {
    const headingEl = fixture.debugElement.query(By.css('.awards-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent?.trim()).toBe('Our Premium Awards');
  });

  it('should render the awards description paragraph with highlighted text', () => {
    const descEl = fixture.debugElement.query(By.css('.awards-description'));
    expect(descEl).toBeTruthy();
    expect(descEl.nativeElement.textContent).toContain('MBBS.NET has earned prestigious accolades');
    expect(descEl.nativeElement.textContent).toContain('trusted Education Consultancy India');

    const strongEl = descEl.query(By.css('.highlight-text'));
    expect(strongEl).toBeTruthy();
    expect(strongEl.nativeElement.textContent?.trim()).toBe('trusted Education Consultancy India');
  });

  it('should render all 4 award badges', () => {
    const badgeCards = fixture.debugElement.queryAll(By.css('.award-badge-card'));
    expect(badgeCards.length).toBe(4);

    const badgeImgs = fixture.debugElement.queryAll(By.css('.award-badge-img'));
    expect(badgeImgs.length).toBe(4);
    expect(badgeImgs[0].nativeElement.getAttribute('src')).toBe('/assets/gostudy/awards/times-edu.webp');
    expect(badgeImgs[1].nativeElement.getAttribute('src')).toBe('/assets/gostudy/awards/great-place.webp');
    expect(badgeImgs[2].nativeElement.getAttribute('src')).toBe('/assets/gostudy/awards/global-edu.webp');
    expect(badgeImgs[3].nativeElement.getAttribute('src')).toBe('/assets/gostudy/awards/icef.webp');
  });
});
