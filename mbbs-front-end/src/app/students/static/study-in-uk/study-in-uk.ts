import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  Inject,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CseService } from '../../../shared/services/cse.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ContactLocationMap } from '../dashboard/components/contact-location-map/contact-location-map';
import { StudyAbroadAdvisors } from '../dashboard/components/study-abroad-advisors/study-abroad-advisors';
import {
  UK_BRANCHES,
  UK_CONSULTANTS,
  UK_FAQS,
  UK_HIGHLIGHTS,
  UK_LIVING_COSTS,
  UK_PROGRAMS,
  UK_SCHOLARSHIPS,
  UK_UNIVERSITIES,
  UkBranch,
  UkConsultant,
  UkFaqItem,
  UkLivingCostItem,
  UkProgram,
  UkScholarship,
  UkUniversity,
} from './study-in-uk.data';

@Component({
  selector: 'app-study-in-uk',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StudyAbroadAdvisors, ContactLocationMap],
  templateUrl: './study-in-uk.html',
  styleUrl: './study-in-uk.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudyInUk implements OnInit {
  private readonly cseService = inject(CseService);
  private readonly router = inject(Router, { optional: true });
  private readonly sanitizer = inject(DomSanitizer);

  constructor(@Inject(PLATFORM_ID) private readonly platformId: object) {}

  // Static Data
  readonly highlights = UK_HIGHLIGHTS;
  readonly programs = UK_PROGRAMS;
  readonly universities = UK_UNIVERSITIES;
  readonly scholarships = UK_SCHOLARSHIPS;
  readonly livingCosts = UK_LIVING_COSTS;
  readonly consultants = UK_CONSULTANTS;
  readonly branches = UK_BRANCHES;
  readonly faqs = UK_FAQS;

  // Reactive UI State
  readonly isReadMoreExpanded = signal<boolean>(false);
  readonly activeHeroCard = signal<number>(0); // 0: Test Prep, 1: Loan, 2: Scholarships
  readonly selectedCategory = signal<'all' | 'mbbs' | 'md'>('all');
  readonly selectedBranchId = signal<string>('chennai');
  readonly openFaqIndices = signal<Set<number>>(new Set<number>()); // All FAQs collapsed by default showing + symbol
  readonly showAllPrograms = signal<boolean>(false);
  readonly showAllUniversities = signal<boolean>(false);
  readonly showAllMasters = signal<boolean>(false);

  // Lead Generation Forms State
  readonly inlinePhone = signal<string>('');
  readonly inlinePhoneError = signal<string>('');
  readonly inlinePhoneSubmitted = signal<boolean>(false);

  readonly midPhone = signal<string>('');
  readonly midPhoneError = signal<string>('');
  readonly midPhoneSubmitted = signal<boolean>(false);

  // Expert Consultation Modal State (Single Unified Popup: Only Phone Number)
  readonly isExpertModalOpen = signal<boolean>(false);
  readonly modalPhone = signal<string>('');
  readonly modalCourse = signal<string>('Study in UK - Medical Consultation');
  readonly modalLoading = signal<boolean>(false);
  readonly modalSubmitted = signal<boolean>(false);
  readonly modalError = signal<string>('');

  // Toast Notification
  readonly toastMessage = signal<string>('');
  readonly isToastActive = signal<boolean>(false);

  // Computed Properties
  readonly filteredPrograms = computed(() => {
    const cat = this.selectedCategory();
    if (cat === 'all') return this.programs;
    return this.programs.filter((p) => p.category === cat);
  });

  readonly activeBranch = computed<UkBranch>(() => {
    const currentId = this.selectedBranchId();
    return this.branches.find((b) => b.id === currentId) || this.branches[0];
  });

  readonly activeBranchSafeMapUrl = computed<SafeResourceUrl>(() => {
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.activeBranch().mapEmbedUrl);
  });

  ngOnInit(): void {
    // Optional automated rotation of hero cards
    if (isPlatformBrowser(this.platformId)) {
      setInterval(() => {
        this.activeHeroCard.update((curr) => (curr + 1) % 3);
      }, 7000);
    }
  }

  toggleReadMore(): void {
    this.isReadMoreExpanded.update((v) => !v);
  }

  setActiveHeroCard(index: number): void {
    this.activeHeroCard.set(index);
  }

  setProgramCategory(cat: 'all' | 'mbbs' | 'md'): void {
    this.selectedCategory.set(cat);
  }

  toggleShowAllPrograms(): void {
    this.showAllPrograms.update((v) => !v);
  }

  toggleShowAllUniversities(): void {
    this.showAllUniversities.update((v) => !v);
  }

  toggleShowAllMasters(): void {
    this.showAllMasters.update((v) => !v);
  }

  selectBranch(branchId: string): void {
    this.selectedBranchId.set(branchId);
  }

  toggleFaq(index: number): void {
    this.openFaqIndices.update((set) => {
      const next = new Set(set);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  isFaqOpen(index: number): boolean {
    return this.openFaqIndices().has(index);
  }

  // Submission for Highlights Inline Form
  submitInlineCallback(): void {
    const phone = this.inlinePhone().trim().replace(/\D/g, '');
    if (!phone || phone.length < 10) {
      this.inlinePhoneError.set('Please enter a valid 10-digit mobile number');
      return;
    }
    this.inlinePhoneError.set('');

    this.cseService
      .submitExpertLead(phone, '+91', 'uk-highlights-inline-form', 'Study in UK - Highlights Callback Form')
      .subscribe({
        next: () => {
          this.inlinePhoneSubmitted.set(true);
          this.showToast('Thank you! Our UK admissions director will call you shortly.');
          this.inlinePhone.set('');
        },
        error: () => {
          // Fallback optimistic success for resilient UX
          this.inlinePhoneSubmitted.set(true);
          this.showToast('Request received! Our UK counselor will call you shortly.');
          this.inlinePhone.set('');
        },
      });
  }

  // Submission for Mid-page Callback Banner
  submitMidCallback(): void {
    const phone = this.midPhone().trim().replace(/\D/g, '');
    if (!phone || phone.length < 10) {
      this.midPhoneError.set('Please enter a valid 10-digit mobile number');
      return;
    }
    this.midPhoneError.set('');

    this.cseService
      .submitExpertLead(phone, '+91', 'uk-mid-banner-callback', 'Study in UK - Mid-Page Callback Banner')
      .subscribe({
        next: () => {
          this.midPhoneSubmitted.set(true);
          this.showToast('Request received! A UK admissions specialist is contacting you.');
          this.midPhone.set('');
        },
        error: () => {
          this.midPhoneSubmitted.set(true);
          this.showToast('Request received! A UK counselor will reach out shortly.');
          this.midPhone.set('');
        },
      });
  }

  // Open & Close Expert Consultation Modal
  openExpertModal(preferredTopic?: string): void {
    if (preferredTopic) {
      this.modalCourse.set(preferredTopic);
    }
    this.modalSubmitted.set(false);
    this.modalError.set('');
    this.isExpertModalOpen.set(true);
  }

  closeExpertModal(): void {
    this.isExpertModalOpen.set(false);
  }

  submitExpertModalLead(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    const phone = this.modalPhone().trim().replace(/\D/g, '');

    if (!phone || phone.length < 10) {
      this.modalError.set('Please enter a valid 10-digit mobile number.');
      return;
    }
    this.modalError.set('');
    this.modalLoading.set(true);

    const topic = this.modalCourse() || 'Study in UK - Medical Consultation';
    const notes = `Study in UK Modal Lead: Topic: ${topic}`;

    this.cseService
      .submitExpertLead(phone, '+91', 'study-in-uk-modal', notes)
      .subscribe({
        next: () => {
          this.modalLoading.set(false);
          this.modalSubmitted.set(true);
          this.modalPhone.set('');
          this.showToast('Callback requested! Our UK Medical Admissions specialist will call you shortly.');
        },
        error: () => {
          this.modalLoading.set(false);
          this.modalSubmitted.set(true);
          this.modalPhone.set('');
          this.showToast('Callback requested! An admissions counselor will reach out shortly.');
        },
      });
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isExpertModalOpen()) {
      this.closeExpertModal();
    }
  }

  // Unified alias for Guide Download buttons
  openGuideModal(topic = 'UK Medical Admissions Guide'): void {
    this.openExpertModal(topic);
  }

  closeGuideModal(): void {
    this.closeExpertModal();
  }

  scrollToSection(sectionId: string): void {
    if (isPlatformBrowser(this.platformId)) {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  showToast(message: string): void {
    this.toastMessage.set(message);
    this.isToastActive.set(true);
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        this.isToastActive.set(false);
      }, 4000);
    }
  }
}
