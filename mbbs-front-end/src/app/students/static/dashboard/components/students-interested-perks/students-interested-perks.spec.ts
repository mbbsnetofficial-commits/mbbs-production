import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { StudentsInterestedPerks } from './students-interested-perks';

describe('StudentsInterestedPerks', () => {
  let component: StudentsInterestedPerks;
  let fixture: ComponentFixture<StudentsInterestedPerks>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentsInterestedPerks],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentsInterestedPerks);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should create StudentsInterestedPerks component', () => {
    expect(component).toBeTruthy();
  });

  it('should render section heading "Students often interested in"', () => {
    const headingEl = fixture.debugElement.query(By.css('.perks-main-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent?.trim()).toBe('Students often interested in');
  });

  it('should render all 4 perk cards matching reference image', () => {
    const cards = fixture.debugElement.queryAll(By.css('.perk-card'));
    expect(cards.length).toBe(4);

    // Card 1: SOP (Peach)
    expect(cards[0].nativeElement.classList).toContain('perk-bg-peach');
    expect(cards[0].nativeElement.textContent).toContain('Get a SOP for FREE');
    expect(cards[0].nativeElement.textContent).toContain('Statemently is a personalized SOP generator');

    // Card 2: Study Abroad (Lime)
    expect(cards[1].nativeElement.classList).toContain('perk-bg-lime');
    expect(cards[1].nativeElement.textContent).toContain('Study Abroad');

    // Card 3: Education Loan (Coral)
    expect(cards[2].nativeElement.classList).toContain('perk-bg-coral');
    expect(cards[2].nativeElement.textContent).toContain('Education Loan');

    // Card 4: NEET | UCAT | MCAT (Lavender)
    expect(cards[3].nativeElement.classList).toContain('perk-bg-lavender');
    expect(cards[3].nativeElement.textContent).toContain('NEET | UCAT | MCAT');
    expect(cards[3].nativeElement.textContent).toContain('Download Free Prep Book');
  });

  it('should support navigation arrow buttons to scroll cards track', () => {
    const prevBtn = fixture.debugElement.query(By.css('.nav-arrow-btn.prev-btn'));
    const nextBtn = fixture.debugElement.query(By.css('.nav-arrow-btn.next-btn'));
    expect(prevBtn).toBeTruthy();
    expect(nextBtn).toBeTruthy();

    const scrollSpyPrev = vi.spyOn(component, 'scrollPrev');
    const scrollSpyNext = vi.spyOn(component, 'scrollNext');

    component.canScrollRight.set(true);
    component.canScrollLeft.set(true);
    fixture.detectChanges();

    nextBtn.nativeElement.click();
    expect(scrollSpyNext).toHaveBeenCalled();

    prevBtn.nativeElement.click();
    expect(scrollSpyPrev).toHaveBeenCalled();
  });

  it('should render floating student avatar badges and counts above cards', () => {
    const badges = fixture.debugElement.queryAll(By.css('.floating-people-badge'));
    expect(badges.length).toBe(4);

    expect(badges[0].nativeElement.textContent).toContain('+ 5034');
    expect(badges[1].nativeElement.textContent).toContain('+ 4127');
    expect(badges[2].nativeElement.textContent).toContain('+ 3217');
    expect(badges[3].nativeElement.textContent).toContain('+ 4589');
  });

  it('should render responsive picture elements with mobile and desktop sources', () => {
    const pictures = fixture.debugElement.queryAll(By.css('.card-banner-box picture'));
    expect(pictures.length).toBe(4);

    const sourceEl = pictures[0].query(By.css('source'));
    expect(sourceEl.nativeElement.getAttribute('media')).toBe('(max-width: 700px)');
    expect(sourceEl.nativeElement.getAttribute('srcset')).toContain('best-university-mob.webp');

    const imgEl = pictures[0].query(By.css('img'));
    expect(imgEl.nativeElement.getAttribute('src')).toContain('best-university.webp');
  });

  it('should open GoStudy guide download pop-up modal when Explore Now button is clicked', () => {
    expect(component.isModalOpen()).toBe(false);

    // Study Abroad is Card 2 (index 1)
    const cards = fixture.debugElement.queryAll(By.css('.perk-card'));
    const exploreBtn = cards[1].query(By.css('.card-cta-btn'));
    expect(exploreBtn).toBeTruthy();
    expect(exploreBtn.nativeElement.textContent?.trim()).toBe('Explore Now');

    exploreBtn.nativeElement.click();
    fixture.detectChanges();

    expect(component.isModalOpen()).toBe(true);

    const modalDialog = fixture.debugElement.query(By.css('.guide-modal-dialog'));
    expect(modalDialog).toBeTruthy();
    expect(modalDialog.nativeElement.textContent).toContain('Share your number here');
    expect(modalDialog.nativeElement.textContent).toContain('and get instant access to your guide!');
    expect(modalDialog.nativeElement.textContent).toContain('Download now');
    expect(modalDialog.nativeElement.textContent).toContain('terms');
    expect(modalDialog.nativeElement.textContent).toContain('privacy policy');
  });

  it('should open GoStudy guide download pop-up modal when a Guides button is clicked', () => {
    expect(component.isModalOpen()).toBe(false);

    const guidesBtn = fixture.debugElement.query(By.css('.card-guides-btn'));
    expect(guidesBtn).toBeTruthy();

    guidesBtn.nativeElement.click();
    fixture.detectChanges();

    expect(component.isModalOpen()).toBe(true);

    const modalDialog = fixture.debugElement.query(By.css('.guide-modal-dialog'));
    expect(modalDialog).toBeTruthy();
    expect(modalDialog.nativeElement.textContent).toContain('Share your number here');
    expect(modalDialog.nativeElement.textContent).toContain('and get instant access to your guide!');
    expect(modalDialog.nativeElement.textContent).toContain('Download now');
  });

  it('should validate phone input and handle guide download flow', () => {
    vi.useFakeTimers();

    component.openGuidesModal('Education Loan');
    fixture.detectChanges();

    const inputEl = fixture.debugElement.query(By.css('.phone-input')).nativeElement as HTMLInputElement;
    inputEl.value = '9876543210';
    inputEl.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.mobileNumber()).toBe('9876543210');

    const submitBtn = fixture.debugElement.query(By.css('.modal-submit-btn')).nativeElement as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);

    submitBtn.click();
    fixture.detectChanges();

    expect(component.isSubmitting()).toBe(true);

    vi.advanceTimersByTime(600);
    fixture.detectChanges();

    expect(component.isSuccess()).toBe(true);
    expect(fixture.debugElement.query(By.css('.modal-success-wrap'))).toBeTruthy();

    vi.advanceTimersByTime(1800);
    fixture.detectChanges();

    expect(component.isModalOpen()).toBe(false);
  });
});
