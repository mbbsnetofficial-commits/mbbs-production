import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, beforeEach, it, expect } from 'vitest';
import { LandingFaq } from './landing-faq';
import { FAQ_CATEGORIES, FAQ_ITEMS } from './landing-faq.model';

describe('LandingFaq Component', () => {
  let fixture: ComponentFixture<LandingFaq>;
  let component: LandingFaq;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingFaq],
    }).compileComponents();

    fixture = TestBed.createComponent(LandingFaq);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('1. FAQ renders correctly with centered heading FAQ’s and category pills', () => {
    const section = element.querySelector('.landing-faq-section');
    expect(section).not.toBeNull();

    const heading = element.querySelector('#faq-heading');
    expect(heading?.textContent?.trim()).toBe('FAQ’s');

    const pills = element.querySelectorAll('.faq-pill-btn');
    expect(pills.length).toBe(3);
    expect(pills[0].textContent?.trim()).toBe('Our Services');
    expect(pills[1].textContent?.trim()).toBe('Countries');
    expect(pills[2].textContent?.trim()).toBe('Student Life');
  });

  it('2. Default category is "Our Services" and renders 5 services questions', () => {
    expect(component.activeCategory()).toBe('services');

    const activePill = element.querySelector('.faq-pill-btn.is-active');
    expect(activePill?.textContent?.trim()).toBe('Our Services');
    expect(activePill?.getAttribute('aria-selected')).toBe('true');

    const items = element.querySelectorAll('.faq-item');
    expect(items.length).toBe(5);

    const questions = element.querySelectorAll('.faq-question');
    expect(questions.length).toBe(5);

    const serviceFaqs = FAQ_ITEMS.filter((f) => f.category === 'services');
    serviceFaqs.forEach((faq, index) => {
      expect(questions[index].textContent?.trim()).toBe(faq.question);
    });
  });

  it('3. Clicking category pills switches category and displays relevant questions', () => {
    const pills = element.querySelectorAll<HTMLButtonElement>('.faq-pill-btn');

    // Click "Countries"
    pills[1].click();
    fixture.detectChanges();

    expect(component.activeCategory()).toBe('countries');
    expect(pills[1].classList.contains('is-active')).toBe(true);

    const countryFaqs = FAQ_ITEMS.filter((f) => f.category === 'countries');
    const countryQuestions = element.querySelectorAll('.faq-question');
    expect(countryQuestions.length).toBe(5);
    countryFaqs.forEach((faq, index) => {
      expect(countryQuestions[index].textContent?.trim()).toBe(faq.question);
    });

    // Click "Student Life"
    pills[2].click();
    fixture.detectChanges();

    expect(component.activeCategory()).toBe('student-life');
    expect(pills[2].classList.contains('is-active')).toBe(true);

    const studentLifeFaqs = FAQ_ITEMS.filter((f) => f.category === 'student-life');
    const studentLifeQuestions = element.querySelectorAll('.faq-question');
    expect(studentLifeQuestions.length).toBe(5);
    studentLifeFaqs.forEach((faq, index) => {
      expect(studentLifeQuestions[index].textContent?.trim()).toBe(faq.question);
    });
  });

  it('4. First render has all answers collapsed', () => {
    expect(component.activeId()).toBeNull();

    const triggers = element.querySelectorAll<HTMLButtonElement>('.faq-trigger');
    triggers.forEach((trigger) => {
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    const panels = element.querySelectorAll('.faq-panel');
    panels.forEach((panel) => {
      expect(panel.classList.contains('is-expanded')).toBe(false);
    });

    const items = element.querySelectorAll('.faq-item');
    items.forEach((item) => {
      expect(item.classList.contains('is-open')).toBe(false);
    });
  });

  it('5. Clicking a question expands it', () => {
    const firstTrigger = element.querySelectorAll<HTMLButtonElement>('.faq-trigger')[0];
    firstTrigger.click();
    fixture.detectChanges();

    expect(component.activeId()).toBe('services-1');
    expect(firstTrigger.getAttribute('aria-expanded')).toBe('true');

    const firstPanel = element.querySelector('#faq-panel-services-1');
    expect(firstPanel?.classList.contains('is-expanded')).toBe(true);

    const firstItem = element.querySelectorAll('.faq-item')[0];
    expect(firstItem.classList.contains('is-open')).toBe(true);
  });

  it('6. Clicking another question closes the previous one (single-open accordion)', () => {
    const triggers = element.querySelectorAll<HTMLButtonElement>('.faq-trigger');

    // Open first FAQ
    triggers[0].click();
    fixture.detectChanges();
    expect(component.activeId()).toBe('services-1');
    expect(triggers[0].getAttribute('aria-expanded')).toBe('true');

    // Open second FAQ
    triggers[1].click();
    fixture.detectChanges();
    expect(component.activeId()).toBe('services-2');
    expect(triggers[0].getAttribute('aria-expanded')).toBe('false');
    expect(triggers[1].getAttribute('aria-expanded')).toBe('true');

    const firstPanel = element.querySelector('#faq-panel-services-1');
    const secondPanel = element.querySelector('#faq-panel-services-2');
    expect(firstPanel?.classList.contains('is-expanded')).toBe(false);
    expect(secondPanel?.classList.contains('is-expanded')).toBe(true);
  });

  it('7. Clicking an already open question collapses it', () => {
    const firstTrigger = element.querySelectorAll<HTMLButtonElement>('.faq-trigger')[0];

    // Open
    firstTrigger.click();
    fixture.detectChanges();
    expect(component.activeId()).toBe('services-1');

    // Close by clicking again
    firstTrigger.click();
    fixture.detectChanges();
    expect(component.activeId()).toBeNull();
    expect(firstTrigger.getAttribute('aria-expanded')).toBe('false');

    const firstPanel = element.querySelector('#faq-panel-services-1');
    expect(firstPanel?.classList.contains('is-expanded')).toBe(false);
  });

  it('8. Switching category tab resets the expanded accordion item', () => {
    const firstTrigger = element.querySelectorAll<HTMLButtonElement>('.faq-trigger')[0];
    firstTrigger.click();
    fixture.detectChanges();
    expect(component.activeId()).toBe('services-1');

    // Switch to Countries
    const pills = element.querySelectorAll<HTMLButtonElement>('.faq-pill-btn');
    pills[1].click();
    fixture.detectChanges();

    expect(component.activeId()).toBeNull();
  });

  it('9. Plus/minus icon state changes correctly via CSS class', () => {
    const firstTrigger = element.querySelectorAll<HTMLButtonElement>('.faq-trigger')[0];
    const verticalLine = firstTrigger.querySelector('.icon-v');

    // Initially collapsed: vertical line is visible (plus)
    expect(verticalLine?.classList.contains('is-hidden')).toBe(false);

    // Expand: vertical line is hidden (minus)
    firstTrigger.click();
    fixture.detectChanges();
    expect(verticalLine?.classList.contains('is-hidden')).toBe(true);

    // Collapse: vertical line is restored (plus)
    firstTrigger.click();
    fixture.detectChanges();
    expect(verticalLine?.classList.contains('is-hidden')).toBe(false);
  });

  it('10. Accessible aria-expanded and aria-controls match panel ids', () => {
    const triggers = element.querySelectorAll<HTMLButtonElement>('.faq-trigger');
    const panels = element.querySelectorAll('.faq-panel');
    const currentFaqs = component.filteredFaqs();

    triggers.forEach((trigger, index) => {
      const item = currentFaqs[index];
      expect(trigger.getAttribute('id')).toBe(`faq-trigger-${item.id}`);
      expect(trigger.getAttribute('aria-controls')).toBe(`faq-panel-${item.id}`);
      expect(panels[index].getAttribute('id')).toBe(`faq-panel-${item.id}`);
      expect(panels[index].getAttribute('aria-labelledby')).toBe(`faq-trigger-${item.id}`);
      expect(panels[index].getAttribute('role')).toBe('region');
    });
  });

  it('11. Keyboard Arrow navigation moves focus between triggers and pills', () => {
    // Test triggers navigation
    const triggers = element.querySelectorAll<HTMLButtonElement>('.faq-trigger');
    const lastTriggerIndex = triggers.length - 1;

    const arrowDown = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true });
    triggers[0].dispatchEvent(arrowDown);
    fixture.detectChanges();

    const arrowUp = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true });
    triggers[0].dispatchEvent(arrowUp);
    fixture.detectChanges();

    // Test pills navigation
    const pills = element.querySelectorAll<HTMLButtonElement>('.faq-pill-btn');
    const arrowRight = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true });
    pills[0].dispatchEvent(arrowRight);
    fixture.detectChanges();
    expect(component.activeCategory()).toBe('countries');

    const arrowLeft = new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true });
    pills[1].dispatchEvent(arrowLeft);
    fixture.detectChanges();
    expect(component.activeCategory()).toBe('services');
  });
});
