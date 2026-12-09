import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OverseasGuidance } from './overseas-guidance';

describe('OverseasGuidance Component', () => {
  let component: OverseasGuidance;
  let fixture: ComponentFixture<OverseasGuidance>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OverseasGuidance],
    }).compileComponents();

    fixture = TestBed.createComponent(OverseasGuidance);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create OverseasGuidance component', () => {
    expect(component).toBeTruthy();
  });

  it('should render primary and secondary headings matching Image 1', () => {
    const primaryHeading = fixture.debugElement.query(By.css('.overseas-heading-primary'));
    const secondaryHeading = fixture.debugElement.query(By.css('.overseas-heading-secondary'));

    expect(primaryHeading).toBeTruthy();
    expect(primaryHeading.nativeElement.textContent).toContain('Overseas Education Consultants Chennai');
    expect(primaryHeading.nativeElement.textContent).toContain('Study MBBS Overseas Agency');

    expect(secondaryHeading).toBeTruthy();
    expect(secondaryHeading.nativeElement.textContent).toContain('Expert Guidance for Medical Studies in Overseas');
  });

  it('should render the full descriptive content with highlighted strong terms', () => {
    const descEl = fixture.debugElement.query(By.css('.overseas-description'));
    expect(descEl).toBeTruthy();

    const text = descEl.nativeElement.textContent;
    expect(text).toContain('trusted Study MBBS Overseas Agency');
    expect(text).toContain('Global Medical Educational Consultants');
    expect(text).toContain('educational consultants India');
    expect(text).toContain('pre-departure preparation');

    const strongTags = descEl.queryAll(By.css('strong'));
    expect(strongTags.length).toBeGreaterThanOrEqual(3);
  });
});
