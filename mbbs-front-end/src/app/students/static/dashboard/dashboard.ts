import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
  PLATFORM_ID,
  signal,
  computed,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon } from '../../../shared/ui/icon/icon';
import { CseService } from '../../../shared/services/cse.service';
import { MBBS_DESTINATION_COUNTRIES, getCountrySlug } from '../../../shared/constants/destinations.constant';
import { GroupedCountryUniversities } from '../../../shared/models/admin-university.model';
import { DestinationsShowcase } from './components/destinations-showcase/destinations-showcase';
import { LandingFaq } from './components/landing-faq/landing-faq';
import { HospitalPartners } from './components/hospital-partners/hospital-partners';
import { OverseasGuidance } from './components/overseas-guidance/overseas-guidance';
import { ExpertCallbackBanner } from './components/expert-callback-banner/expert-callback-banner';
import { TrustMasterclassBanner } from './components/trust-masterclass-banner/trust-masterclass-banner';
import { UniversityPartnersTicker } from './components/university-partners-ticker/university-partners-ticker';
import { MediaCoverageTicker } from './components/media-coverage-ticker/media-coverage-ticker';
import { AbroadDreamResources } from './components/abroad-dream-resources/abroad-dream-resources';
import { StudentStoriesVideoGallery } from './components/student-stories-video-gallery/student-stories-video-gallery';
import { StudentTestimonials } from './components/student-testimonials/student-testimonials';
import { UniversityPartnerTestimonials } from './components/university-partner-testimonials/university-partner-testimonials';
import { PremiumAwards } from './components/premium-awards/premium-awards';
import { TestPrepCurriculum } from './components/test-prep-curriculum/test-prep-curriculum';
import { HowWeWork } from './components/how-we-work/how-we-work';
import { StudyAbroadAdvisors } from './components/study-abroad-advisors/study-abroad-advisors';
import { ContactLocationMap } from './components/contact-location-map/contact-location-map';
import { StudentsInterestedPerks } from './components/students-interested-perks/students-interested-perks';

export interface MegaMenuLink {
  label: string;
  href?: string;
  routerLink?: string;
  isPortal?: boolean;
}

export interface MegaMenuSection {
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  links: MegaMenuLink[];
}

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    Icon,
    DestinationsShowcase,
    LandingFaq,
    HospitalPartners,
    OverseasGuidance,
    ExpertCallbackBanner,
    TestPrepCurriculum,
    AbroadDreamResources,
    StudentStoriesVideoGallery,
    StudentTestimonials,
    UniversityPartnerTestimonials,
    PremiumAwards,
    TrustMasterclassBanner,
    UniversityPartnersTicker,
    MediaCoverageTicker,
    HowWeWork,
    StudyAbroadAdvisors,
    ContactLocationMap,
    StudentsInterestedPerks,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard implements OnDestroy {
  /**
   * Isolated Hero Media Configuration (Phase 1)
   * Easily replace with final MBBS.NET brand assets without modifying template structure.
   */
  protected readonly heroVideoUrl = '/assets/videos/218955.mp4';

  protected readonly heroVideo = viewChild<ElementRef<HTMLVideoElement>>('heroVideo');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cseService = inject(CseService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private videoInitialized = false;

  protected readonly isScrolled = signal(false);
  protected readonly mobileNavOpen = signal(false);

  // Grouped Universities from API (Project B architecture)
  protected readonly groupedUniversities = signal<GroupedCountryUniversities[]>([]);
  protected readonly loadingUniversities = signal(false);
  protected readonly universitiesError = signal<string | null>(null);
  protected readonly activeCountryTab = signal<string | null>(null);
  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      afterNextRender(() => {
        this.initHeroVideo();
        this.loadGroupedUniversities();
        this.route?.queryParams.subscribe((params) => {
          const dest = params['destination'] || params['country'];
          if (dest) {
            this.destinationsShowcase()?.selectCountryByName(dest);
            const destEl = document.getElementById('destinations');
            if (destEl && typeof destEl.scrollIntoView === 'function') {
              destEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }
        });
      });
    }
  }

  public loadGroupedUniversities(): void {
    if (this.groupedUniversities().length > 0 || this.loadingUniversities()) {
      return;
    }
    this.loadingUniversities.set(true);
    this.universitiesError.set(null);
    this.cseService.getGroupedUniversities().subscribe({
      next: (data) => {
        const groups = data || [];
        this.groupedUniversities.set(groups);
        if (groups.length > 0 && !this.activeCountryTab()) {
          this.activeCountryTab.set(groups[0].countryId);
        }
        this.loadingUniversities.set(false);
      },
      error: (err) => {
        console.error('Failed to load universities:', err);
        this.universitiesError.set('Unable to load universities');
        this.loadingUniversities.set(false);
      },
    });
  }

  protected selectCountryTab(countryId: string | null): void {
    this.activeCountryTab.set(countryId);
  }

  protected getFlagUrl(countryCode: string): string {
    if (!countryCode) return '';
    return `https://flagcdn.com/w40/${countryCode.toLowerCase()}.png`;
  }

  protected onFlagError(event: Event): void {
    const target = event.target as HTMLElement;
    if (target) {
      target.style.display = 'none';
    }
  }

  protected onVideoCanPlay(): void {
    this.initHeroVideo();
  }

  private initHeroVideo(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const videoEl = this.heroVideo()?.nativeElement;
    if (!videoEl) return;

    videoEl.muted = true;
    videoEl.defaultMuted = true;

    if (videoEl.paused && typeof videoEl.play === 'function') {
      try {
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Autoplay policy or media loading pending, retry on user interaction or next readyState
          });
        }
      } catch {
        // Environment does not support play()
      }
    }
  }

  @HostListener('window:scroll')
  protected onWindowScroll(): void {
    if (typeof window !== 'undefined') {
      this.isScrolled.set(window.scrollY > 30);
    }
  }

  protected toggleMobileNav(): void {
    this.mobileNavOpen.update((open) => {
      const next = !open;
      if (typeof document !== 'undefined') {
        document.body.style.overflow = next ? 'hidden' : '';
      }
      return next;
    });
  }

  protected closeMobileNav(): void {
    this.mobileNavOpen.set(false);
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }

  protected readonly helpOpen = signal(false);
  protected readonly helpTab = signal<'home' | 'messages' | 'help'>('home');
  protected readonly helpSearch = signal('');
  protected readonly activeMegaMenu = signal<'universities' | 'neet' | 'destinations' | null>(null);
  protected readonly destinationsShowcase = viewChild(DestinationsShowcase);
  protected readonly selectedCountryName = signal<string | null>(null);

  protected readonly helpTopics = [
    'How do I contact the MBBS.net guidance team?',
    'How can I compare medical universities?',
    'Where can I find NEET counselling guidance?',
    'What documents are required for admission?',
  ];

  protected get filteredHelpTopics(): string[] {
    const query = this.helpSearch().trim().toLowerCase();
    return query
      ? this.helpTopics.filter((topic) => topic.toLowerCase().includes(query))
      : this.helpTopics;
  }

  protected openHelpTab(tab: 'home' | 'messages' | 'help'): void {
    this.helpTab.set(tab);
  }

  protected readonly megaMenus: Record<'universities' | 'neet', MegaMenuSection> = {
    universities: {
      title: 'Universities',
      description:
        'Explore recognised medical universities and compare the details that matter before applying.',
      image:
        'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=85',
      imageAlt: 'University campus building',
      links: [
        { label: 'Explore Universities', href: '#destinations' },
        { label: 'Study MBBS Abroad', href: '#destinations' },
        { label: 'University Recognition', href: '#destinations' },
        { label: 'Tuition & Living Costs', href: '#destinations' },
        { label: 'Application Guidance', href: '#guidance' },
      ],
    },
    neet: {
      title: 'NEET',
      description:
        'Prepare confidently and follow the latest result, counselling and medical-admission guidance.',
      image: '/images/ucat-exam-omr.png',
      imageAlt: 'Student writing a medical entrance examination',
      links: [
        { label: 'NEET 2026 updates', href: '#guidance' },
        { label: 'Results & rank', href: '#guidance' },
        { label: 'Counselling guide', href: '#guidance' },
        { label: 'Marks vs rank', href: '#guidance' },
        { label: 'Required documents', href: '#guidance' },
        { label: 'AIQ vs state quota', href: '#guidance' },
      ],
    },
  };

  protected readonly destinationCountries = MBBS_DESTINATION_COUNTRIES;
  protected readonly getCountrySlug = getCountrySlug;

  private dropdownCloseTimer: ReturnType<typeof setTimeout> | null = null;

  get testPrepCloseTimer(): ReturnType<typeof setTimeout> | null {
    return this.dropdownCloseTimer;
  }

  set testPrepCloseTimer(timer: ReturnType<typeof setTimeout> | null) {
    this.dropdownCloseTimer = timer;
  }

  public ngOnDestroy(): void {
    this.cancelCloseDropdown();
  }

  protected openMegaMenu(menu: 'universities' | 'neet' | 'destinations'): void {
    this.cancelCloseDropdown();
    this.activeMegaMenu.set(menu);
    if (menu === 'universities') {
      this.loadGroupedUniversities();
    }
  }

  protected closeMegaMenu(): void {
    this.cancelCloseDropdown();
    this.activeMegaMenu.set(null);
  }

  protected onHeaderMouseLeave(): void {
    if (this.activeMegaMenu()) {
      this.scheduleCloseDropdown();
    }
  }

  protected toggleDestinations(): void {
    this.cancelCloseDropdown();
    if (this.activeMegaMenu() === 'destinations') {
      this.closeMegaMenu();
    } else {
      this.openMegaMenu('destinations');
    }
  }

  protected openDestinations(): void {
    this.openMegaMenu('destinations');
  }

  protected toggleTestPrep(): void {
    this.cancelCloseDropdown();
    if (this.activeMegaMenu() === 'neet') {
      this.closeMegaMenu();
    } else {
      this.openMegaMenu('neet');
    }
  }

  protected openTestPrep(): void {
    this.openMegaMenu('neet');
  }

  protected scheduleCloseDropdown(): void {
    this.cancelCloseDropdown();
    this.dropdownCloseTimer = setTimeout(() => {
      this.closeMegaMenu();
    }, 200);
  }

  protected cancelCloseDropdown(): void {
    if (this.dropdownCloseTimer) {
      clearTimeout(this.dropdownCloseTimer);
      this.dropdownCloseTimer = null;
    }
  }

  protected scheduleCloseTestPrep(): void {
    this.scheduleCloseDropdown();
  }

  protected cancelCloseTestPrep(): void {
    this.cancelCloseDropdown();
  }

  protected closeTestPrep(): void {
    this.scheduleCloseDropdown();
  }

  protected onSelectCountryFromNav(country: string): void {
    this.closeMegaMenu();
    this.selectedCountryName.set(null);
    this.destinationsShowcase()?.selectCountryByName(country);
    if (isPlatformBrowser(this.platformId) && typeof document !== 'undefined') {
      const destEl = document.getElementById('destinations');
      if (destEl && typeof destEl.scrollIntoView === 'function') {
        destEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  public scrollToTop(): void {
    if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }

  public openStartConversation(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    this.destinationsShowcase()?.openExpertModal();
  }
}
