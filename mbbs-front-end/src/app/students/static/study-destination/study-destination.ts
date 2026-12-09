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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl, Title } from '@angular/platform-browser';
import { CseService } from '../../../shared/services/cse.service';
import { ContactLocationMap } from '../dashboard/components/contact-location-map/contact-location-map';
import { StudyAbroadAdvisors } from '../dashboard/components/study-abroad-advisors/study-abroad-advisors';
import {
  DESTINATION_BRANCHES,
  DESTINATION_CONSULTANTS,
  DestinationPageData,
  getDestinationData,
} from './study-destination.data';
import { UkBranch, UkProgram, UkUniversity } from '../study-in-uk/study-in-uk.data';

@Component({
  selector: 'app-study-destination',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StudyAbroadAdvisors, ContactLocationMap],
  templateUrl: './study-destination.html',
  styleUrls: ['../study-in-uk/study-in-uk.scss', './study-destination.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudyDestinationComponent implements OnInit {
  private readonly cseService = inject(CseService);
  private readonly router = inject(Router, { optional: true });
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly titleService = inject(Title);

  constructor(@Inject(PLATFORM_ID) private readonly platformId: object) {}

  // Route State
  readonly countrySlug = signal<string>('uk');

  // Destination Data
  readonly destination = computed<DestinationPageData>(() => {
    return getDestinationData(this.countrySlug());
  });

  readonly branches = DESTINATION_BRANCHES;
  readonly consultants = DESTINATION_CONSULTANTS;

  // Reactive UI State
  readonly isReadMoreExpanded = signal<boolean>(false);
  readonly activeHeroCard = signal<number>(0); // 0: Test Prep, 1: Loan, 2: Scholarships
  readonly selectedCategory = signal<'all' | 'mbbs' | 'md'>('all');
  readonly selectedBranchId = signal<string>('chennai');
  readonly openFaqIndices = signal<Set<number>>(new Set<number>()); // All FAQs collapsed by default showing + symbol
  readonly showAllPrograms = signal<boolean>(false);
  readonly showAllUniversities = signal<boolean>(false);
  readonly showAllMasters = signal<boolean>(false);

  // Lead Generation Forms State (Inline Pill)
  readonly inlinePhone = signal<string>('');
  readonly inlinePhoneError = signal<string>('');
  readonly inlinePhoneSubmitted = signal<boolean>(false);

  // Expert Consultation Modal State (Single Unified Popup: Only Phone Number)
  readonly isExpertModalOpen = signal<boolean>(false);
  readonly modalPhone = signal<string>('');
  readonly modalCourse = signal<string>('');
  readonly modalLoading = signal<boolean>(false);
  readonly modalSubmitted = signal<boolean>(false);
  readonly modalError = signal<string>('');

  // Toast Notification
  readonly toastMessage = signal<string>('');
  readonly isToastActive = signal<boolean>(false);

  // Computed Properties
  readonly filteredPrograms = computed<readonly UkProgram[]>(() => {
    const progs = this.destination().programs;
    const cat = this.selectedCategory();
    if (cat === 'all') return progs;
    return progs.filter((p) => p.category === cat);
  });

  readonly activeBranch = computed<UkBranch>(() => {
    const currentId = this.selectedBranchId();
    return this.branches.find((b) => b.id === currentId) || this.branches[0];
  });

  readonly activeBranchSafeMapUrl = computed<SafeResourceUrl>(() => {
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.activeBranch().mapEmbedUrl);
  });

  ngOnInit(): void {
    // Read route params
    this.route.paramMap.subscribe((params) => {
      const slugParam = params.get('countrySlug');
      if (slugParam) {
        this.countrySlug.set(slugParam);
      } else {
        // Fallback or read query param
        this.route.queryParamMap.subscribe((qParams) => {
          const qSlug = qParams.get('destination') || qParams.get('country');
          if (qSlug) {
            this.countrySlug.set(qSlug);
          }
        });
      }

      const dest = this.destination();
      this.titleService.setTitle(
        `Study Medicine in ${dest.name} | MBBS & Higher Education | MBBS.NET`
      );
      this.modalCourse.set(`Study in ${dest.name} - Medical Consultation`);
    });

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

    const dest = this.destination();
    const source = `${dest.slug}-highlights-inline-form`;
    const notes = `Study in ${dest.name} - Highlights Callback Form`;

    this.cseService.submitExpertLead(phone, '+91', source, notes).subscribe({
      next: () => {
        this.inlinePhoneSubmitted.set(true);
        this.showToast(
          `Thank you! Our ${dest.name} admissions director will call you shortly.`
        );
        this.inlinePhone.set('');
      },
      error: () => {
        // Fallback optimistic success for resilient UX
        this.inlinePhoneSubmitted.set(true);
        this.showToast(
          `Request received! Our ${dest.name} counselor will call you shortly.`
        );
        this.inlinePhone.set('');
      },
    });
  }

  // Open & Close Expert Consultation Modal (Single Unified Phone Popup)
  openExpertModal(preferredTopic?: string): void {
    if (preferredTopic) {
      this.modalCourse.set(preferredTopic);
    } else {
      this.modalCourse.set(`Study in ${this.destination().name} - Medical Consultation`);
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

    const dest = this.destination();
    const topic = this.modalCourse() || `Study in ${dest.name} - Medical Consultation`;
    const source = `study-in-${dest.slug}-modal`;
    const notes = `Study in ${dest.name} Modal Lead: Topic: ${topic}`;

    this.cseService.submitExpertLead(phone, '+91', source, notes).subscribe({
      next: () => {
        this.modalLoading.set(false);
        this.modalSubmitted.set(true);
        this.modalPhone.set('');
        this.showToast(
          `Callback requested! Our ${dest.name} Medical Admissions specialist will call you shortly.`
        );
      },
      error: () => {
        this.modalLoading.set(false);
        this.modalSubmitted.set(true);
        this.modalPhone.set('');
        this.showToast(
          `Callback requested! An admissions counselor will reach out shortly.`
        );
      },
    });
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isExpertModalOpen()) {
      this.closeExpertModal();
    }
  }

  openGuideModal(topic?: string): void {
    const dest = this.destination();
    this.openExpertModal(topic || `${dest.name} Medical Admissions Guide`);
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
