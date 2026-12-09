import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { StudentTestimonials } from './student-testimonials';

describe('StudentTestimonialsComponent', () => {
  let component: StudentTestimonials;
  let fixture: ComponentFixture<StudentTestimonials>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentTestimonials],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentTestimonials);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create StudentTestimonials component', () => {
    expect(component).toBeTruthy();
  });

  it('should render section title "Student Testimonial"', () => {
    const headingEl = fixture.debugElement.query(By.css('.testimonial-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent.trim()).toBe('Student Testimonial');
  });

  it('should render Abhishek Pawar as default active testimonial', () => {
    const nameEl = fixture.debugElement.query(By.css('.student-name'));
    const subtitleEl = fixture.debugElement.query(By.css('.student-academics'));
    const quoteEl = fixture.debugElement.query(By.css('.student-quote'));
    const bigImgEl = fixture.debugElement.query(By.css('.active-student-img'));

    expect(nameEl.nativeElement.textContent.trim()).toBe('Abhishek Pawar');
    expect(subtitleEl.nativeElement.textContent.trim()).toContain('National College of Ireland');
    expect(quoteEl.nativeElement.textContent).toContain('I had an outstanding experience');
    expect(bigImgEl.nativeElement.getAttribute('src')).toContain('abhishek-pawar.jpg');
  });

  it('should render all student thumbnail cards', () => {
    const thumbButtons = fixture.debugElement.queryAll(By.css('.thumb-card'));
    expect(thumbButtons.length).toBe(component.testimonials.length);
  });

  it('should switch active testimonial when a thumbnail is clicked', () => {
    const thumbButtons = fixture.debugElement.queryAll(By.css('.thumb-card'));
    expect(thumbButtons.length).toBeGreaterThan(1);

    // Click second thumbnail (Anand Mathew)
    thumbButtons[1].nativeElement.click();
    fixture.detectChanges();

    expect(component.activeIndex()).toBe(1);

    const nameEl = fixture.debugElement.query(By.css('.student-name'));
    const bigImgEl = fixture.debugElement.query(By.css('.active-student-img'));

    expect(nameEl.nativeElement.textContent.trim()).toBe('Anand Mathew');
    expect(bigImgEl.nativeElement.getAttribute('src')).toContain('anand-mathew.jpg');
    expect(thumbButtons[1].nativeElement.classList).toContain('is-active');
  });
});
