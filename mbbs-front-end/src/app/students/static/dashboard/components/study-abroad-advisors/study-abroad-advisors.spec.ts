import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { StudyAbroadAdvisors } from './study-abroad-advisors';

describe('StudyAbroadAdvisors Component', () => {
  let component: StudyAbroadAdvisors;
  let fixture: ComponentFixture<StudyAbroadAdvisors>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudyAbroadAdvisors],
    }).compileComponents();

    fixture = TestBed.createComponent(StudyAbroadAdvisors);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should render section heading matching reference Image 1', () => {
    const headingEl = fixture.debugElement.query(By.css('.advisors-section-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent?.trim()).toBe('We can help you study abroad');
  });

  it('should render 3 advisor cards for SANJAY, AJAY, and SWETHAA', () => {
    const cards = fixture.debugElement.queryAll(By.css('.advisor-card'));
    expect(cards.length).toBe(3);

    const names = fixture.debugElement
      .queryAll(By.css('.advisor-name'))
      .map((el) => el.nativeElement.textContent?.trim());

    expect(names).toEqual(['SANJAY', 'AJAY', 'SWETHAA']);
  });

  it('should render verified tick badge and portrait image on each card', () => {
    const images = fixture.debugElement.queryAll(By.css('.advisor-photo'));
    expect(images.length).toBe(3);
    expect(images[0].nativeElement.getAttribute('src')).toBe('/images/counselors/advisor-sanjay-ai.jpg');
    expect(images[1].nativeElement.getAttribute('src')).toBe('/images/counselors/advisor-ajay-ai.jpg');
    expect(images[2].nativeElement.getAttribute('src')).toBe('/images/counselors/advisor-swethaa-ai.jpg');

    const ticks = fixture.debugElement.queryAll(By.css('.verified-tick-icon'));
    expect(ticks.length).toBe(3);
  });

  it('should render "Chat with me" buttons that link to WhatsApp number +91 78100 28959', () => {
    const chatBtns = fixture.debugElement.queryAll(By.css('.chat-with-me-btn'));
    expect(chatBtns.length).toBe(3);

    for (let i = 0; i < chatBtns.length; i++) {
      const btn = chatBtns[i];
      expect(btn.nativeElement.textContent?.trim()).toBe('Chat with me');
      const href = btn.nativeElement.getAttribute('href');
      expect(href).toContain('https://wa.me/917810028959');
      expect(href).toContain(component.advisors[i].name);
      expect(btn.nativeElement.getAttribute('target')).toBe('_blank');
    }
  });
});
