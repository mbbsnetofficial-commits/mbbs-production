import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HospitalPartners } from './hospital-partners';

describe('HospitalPartners Component', () => {
  let component: HospitalPartners;
  let fixture: ComponentFixture<HospitalPartners>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HospitalPartners],
    }).compileComponents();

    fixture = TestBed.createComponent(HospitalPartners);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create HospitalPartners component', () => {
    expect(component).toBeTruthy();
  });

  it('should render the centered heading matching Image 2 layout', () => {
    const titleEl = fixture.debugElement.query(By.css('.hospital-partners-title'));
    expect(titleEl).toBeTruthy();
    expect(titleEl.nativeElement.textContent?.trim()).toContain("World's top hospitals where our students work & train");
  });

  it('should render 5 premier hospital logos in a single prominent showcase row', () => {
    const logoItems = fixture.debugElement.queryAll(By.css('.hospital-logo-item'));
    expect(logoItems.length).toBe(5);

    const titles = logoItems.map((item) => item.nativeElement.getAttribute('title'));
    expect(titles).toContain('Mayo Clinic – Rochester');
    expect(titles).toContain('Toronto General Hospital');
    expect(titles).toContain('Cleveland Clinic');
    expect(titles).toContain('Massachusetts General Hospital');
    expect(titles).toContain('The Johns Hopkins Hospital');
  });

  it('should include SVG graphics with accessible labels for every hospital', () => {
    const svgs = fixture.debugElement.queryAll(By.css('.hospital-svg'));
    expect(svgs.length).toBe(5);

    svgs.forEach((svg) => {
      expect(svg.nativeElement.getAttribute('aria-label')).toBeTruthy();
    });
  });
});
