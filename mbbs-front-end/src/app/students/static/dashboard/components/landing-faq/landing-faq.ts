import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import {
  FAQ_CATEGORIES,
  FAQ_ITEMS,
  FaqCategory,
  FaqCategoryTab,
  FaqItem,
} from './landing-faq.model';

@Component({
  selector: 'app-landing-faq',
  templateUrl: './landing-faq.html',
  styleUrl: './landing-faq.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingFaq {
  private readonly elementRef = inject(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categories: readonly FaqCategoryTab[] = FAQ_CATEGORIES;
  readonly activeCategory = signal<FaqCategory>('services');
  readonly activeId = signal<string | null>(null);
  protected readonly isRevealed = signal(false);

  readonly filteredFaqs = computed<readonly FaqItem[]>(() =>
    FAQ_ITEMS.filter((item) => item.category === this.activeCategory()),
  );

  constructor() {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.isRevealed.set(true);
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            this.isRevealed.set(true);
            observer.disconnect();
          }
        },
        { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
      );

      observer.observe(this.elementRef.nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  selectCategory(category: FaqCategory): void {
    if (this.activeCategory() !== category) {
      this.activeCategory.set(category);
      this.activeId.set(null);
    }
  }

  toggleItem(id: string): void {
    this.activeId.update((current) => (current === id ? null : id));
  }

  isOpen(id: string): boolean {
    return this.activeId() === id;
  }

  onTriggerKeyDown(event: KeyboardEvent, currentIndex: number): void {
    const triggers = Array.from(
      this.elementRef.nativeElement.querySelectorAll('.faq-trigger'),
    ) as HTMLElement[];

    if (!triggers.length) return;

    let targetIndex = -1;

    switch (event.key) {
      case 'ArrowDown':
        targetIndex = (currentIndex + 1) % triggers.length;
        break;
      case 'ArrowUp':
        targetIndex = (currentIndex - 1 + triggers.length) % triggers.length;
        break;
      case 'Home':
        targetIndex = 0;
        break;
      case 'End':
        targetIndex = triggers.length - 1;
        break;
    }

    if (targetIndex >= 0) {
      event.preventDefault();
      triggers[targetIndex]?.focus();
    }
  }

  onPillKeyDown(event: KeyboardEvent, currentIndex: number): void {
    const pills = Array.from(
      this.elementRef.nativeElement.querySelectorAll('.faq-pill-btn'),
    ) as HTMLElement[];

    if (!pills.length) return;

    let targetIndex = -1;

    switch (event.key) {
      case 'ArrowRight':
        targetIndex = (currentIndex + 1) % pills.length;
        break;
      case 'ArrowLeft':
        targetIndex = (currentIndex - 1 + pills.length) % pills.length;
        break;
      case 'Home':
        targetIndex = 0;
        break;
      case 'End':
        targetIndex = pills.length - 1;
        break;
    }

    if (targetIndex >= 0) {
      event.preventDefault();
      const targetPill = pills[targetIndex];
      targetPill?.focus();
      const targetCat = this.categories[targetIndex];
      if (targetCat) {
        this.selectCategory(targetCat.id);
      }
    }
  }
}
