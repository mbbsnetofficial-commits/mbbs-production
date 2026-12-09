import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  Inject,
  PLATFORM_ID,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CseService } from '../../../../../shared/services/cse.service';

export interface WorkflowStep {
  readonly id: number;
  readonly setIndex: number;
  readonly stageNumber: string;
  readonly stageTag: string;
  readonly title: string;
  readonly description: string;
  readonly leadContext: string;
}

export interface StepSet {
  readonly setIndex: number;
  readonly steps: readonly WorkflowStep[];
}

export const HOW_WE_WORK_STEPS: readonly WorkflowStep[] = [
  // Set 1: Discovery & Shortlisting
  {
    id: 1,
    setIndex: 0,
    stageNumber: '01',
    stageTag: 'Evaluation',
    title: 'Profile Evaluation',
    description:
      'Understanding your goals, academic history, NEET scores & affordability is the first step in deciding the country, universities, and courses that best suit your profile.',
    leadContext: 'Profile Evaluation Inquiry',
  },
  {
    id: 2,
    setIndex: 0,
    stageNumber: '02',
    stageTag: 'Curriculum',
    title: 'Course Selection',
    description:
      'As there are thousands of medical and clinical programs worldwide, our experts help you choose the right program that aligns with your interests and long-term career aspirations.',
    leadContext: 'Course Selection Guidance',
  },
  {
    id: 3,
    setIndex: 0,
    stageNumber: '03',
    stageTag: 'Institutions',
    title: 'University Shortlisting',
    description:
      'Shortlisting WHO, NMC & ECFMG-recognized medical universities based on your preferences, finding the perfect institution that matches your clinical training requirements.',
    leadContext: 'University Shortlisting Request',
  },

  // Set 2: Documentation & Applications
  {
    id: 4,
    setIndex: 1,
    stageNumber: '04',
    stageTag: 'Drafting',
    title: 'SOP, LOR Crafting',
    description:
      'Writing an impactful medical Statement of Purpose, recommendation letters & resume is crucial; we ensure your documents clearly reflect your academic dedication and clinical promise.',
    leadContext: 'SOP & LOR Crafting Assistance',
  },
  {
    id: 5,
    setIndex: 1,
    stageNumber: '05',
    stageTag: 'Filing',
    title: 'Application Filing',
    description:
      'Error-free international university applications are our forte. We inspect specific entry criteria for every faculty and guarantee timely submission before admission deadlines.',
    leadContext: 'Application Filing Support',
  },
  {
    id: 6,
    setIndex: 1,
    stageNumber: '06',
    stageTag: 'Preparation',
    title: 'Admission Interview',
    description:
      'As admissions interviews are a decisive benchmark for prestigious medical colleges, our advisors coach you with comprehensive mock sessions and proven interview strategies.',
    leadContext: 'Admission Interview Coaching',
  },

  // Set 3: Tracking & Financial Support
  {
    id: 7,
    setIndex: 2,
    stageNumber: '07',
    stageTag: 'Admissions',
    title: 'Application Follow up',
    description:
      'Our dedicated team continuously tracks your admission status, answers formal queries from international university desks, and secures your official invitation letter promptly.',
    leadContext: 'Application Tracking Follow-up',
  },
  {
    id: 8,
    setIndex: 2,
    stageNumber: '08',
    stageTag: 'Financing',
    title: 'Scholarship Guidance',
    description:
      'Studying medicine abroad can be made affordable with merit-based, state, and institutional medical scholarships; we identify all financial grants you are eligible for.',
    leadContext: 'Scholarship Guidance Inquiry',
  },
  {
    id: 9,
    setIndex: 2,
    stageNumber: '09',
    stageTag: 'Banking',
    title: 'Education Loan',
    description:
      'We partner with premier nationalized and private banking institutions to help you secure collateral and non-collateral medical education loans at competitive interest rates.',
    leadContext: 'Education Loan Assistance',
  },

  // Set 4: Visa, Travel & Settlement
  {
    id: 10,
    setIndex: 3,
    stageNumber: '10',
    stageTag: 'Embassy',
    title: 'Visa Guidance',
    description:
      'Our international visa wing manages your student visa documentation, financial affidavit proof, apostille verifications, and embassy submission packages with 99%+ success rate.',
    leadContext: 'Visa Guidance Inquiry',
  },
  {
    id: 11,
    setIndex: 3,
    stageNumber: '11',
    stageTag: 'Mock Prep',
    title: 'Visa Interview',
    description:
      'Visa interviews can be challenging; our certified immigration specialists prepare you with real-time embassy mock question rounds so you step into the consulate with confidence.',
    leadContext: 'Visa Interview Preparation',
  },
  {
    id: 12,
    setIndex: 3,
    stageNumber: '12',
    stageTag: 'Arrival',
    title: 'Travel & Accommodation',
    description:
      'When you are ready to depart, we provide pre-departure briefings, discounted student flights, foreign exchange cards, airport pickups, and safe campus hostel accommodations.',
    leadContext: 'Travel & Accommodation Assistance',
  },
];

@Component({
  selector: 'app-how-we-work',
  imports: [RouterLink],
  templateUrl: './how-we-work.html',
  styleUrl: './how-we-work.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowWeWork {
  readonly steps = HOW_WE_WORK_STEPS;
  readonly totalSets = 4;
  readonly activeSetIndex = signal(0);

  // Grouped Sets (4 sets of 3 cards, matching GoStudy layout)
  readonly stepSets: readonly StepSet[] = [
    { setIndex: 0, steps: HOW_WE_WORK_STEPS.slice(0, 3) },
    { setIndex: 1, steps: HOW_WE_WORK_STEPS.slice(3, 6) },
    { setIndex: 2, steps: HOW_WE_WORK_STEPS.slice(6, 9) },
    { setIndex: 3, steps: HOW_WE_WORK_STEPS.slice(9, 12) },
  ];

  // Video State (Clean solid play disc, no glassmorphism - Image 2)
  @ViewChild('workVideoElement') videoElement?: ElementRef<HTMLVideoElement>;
  @ViewChild('scrollTrack') scrollTrack?: ElementRef<HTMLDivElement>;

  readonly isVideoPlaying = signal(false);
  readonly videoPoster = '/images/how-it-works-thumbnail.webp';
  readonly videoUrl = 'https://www.go.study/assets/our-free-services.mp4';
  readonly viewAllServicesUrl = '/free-premium-services';

  // Pop-up Modal State (Matching User Reference Image)
  readonly isExpertModalOpen = signal(false);
  readonly activeStep = signal<WorkflowStep | null>(null);
  readonly mobileNumber = signal('');
  readonly callbackSubmitted = signal(false);
  readonly callbackError = signal('');

  constructor(@Inject(PLATFORM_ID) private readonly platformId: object) {}

  // Video Trigger
  toggleVideo(): void {
    if (this.videoElement) {
      const vid = this.videoElement.nativeElement;
      if (vid.paused) {
        try {
          const res = vid.play();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        } catch {
          // Ignore media error in non-browser env
        }
        this.isVideoPlaying.set(true);
      } else {
        vid.pause();
        this.isVideoPlaying.set(false);
      }
    }
  }

  onVideoPause(): void {
    this.isVideoPlaying.set(false);
  }

  onVideoEnded(): void {
    this.isVideoPlaying.set(false);
  }

  // GoStudy Horizontal Scroll Controls
  scrollLeft(): void {
    if (this.scrollTrack) {
      const el = this.scrollTrack.nativeElement;
      const amount = el.clientWidth > 1000 ? 1000 : (el.clientWidth || 320) * 0.85;
      if (typeof el.scrollBy === 'function') {
        el.scrollBy({ left: -amount, behavior: 'smooth' });
      } else {
        el.scrollLeft -= amount;
      }
    }
  }

  scrollRight(): void {
    if (this.scrollTrack) {
      const el = this.scrollTrack.nativeElement;
      const amount = el.clientWidth > 1000 ? 1000 : (el.clientWidth || 320) * 0.85;
      if (typeof el.scrollBy === 'function') {
        el.scrollBy({ left: amount, behavior: 'smooth' });
      } else {
        el.scrollLeft += amount;
      }
    }
  }

  scrollToSet(setIndex: number): void {
    if (this.scrollTrack) {
      const el = this.scrollTrack.nativeElement;
      const setEls = el.querySelectorAll<HTMLElement>('.card-sets');
      if (setEls[setIndex]) {
        const targetPos = setEls[setIndex].offsetLeft - el.offsetLeft;
        if (typeof el.scrollTo === 'function') {
          el.scrollTo({
            left: targetPos,
            behavior: 'smooth',
          });
        } else {
          el.scrollLeft = targetPos;
        }
        this.activeSetIndex.set(setIndex);
      }
    }
  }

  onTrackScroll(): void {
    if (this.scrollTrack) {
      const el = this.scrollTrack.nativeElement;
      const setEls = el.querySelectorAll<HTMLElement>('.card-sets');
      const scrollPos = el.scrollLeft + 60;
      for (let i = setEls.length - 1; i >= 0; i--) {
        if (scrollPos >= setEls[i].offsetLeft - el.offsetLeft) {
          if (this.activeSetIndex() !== i) {
            this.activeSetIndex.set(i);
          }
          break;
        }
      }
    }
  }

  // Modal Handlers: Opens the exact Pop-up Modal shown in User Reference Image
  openExpertModal(step?: WorkflowStep): void {
    if (step) {
      this.activeStep.set(step);
    }
    this.callbackSubmitted.set(false);
    this.callbackError.set('');
    this.mobileNumber.set('');
    this.isExpertModalOpen.set(true);
  }

  closeExpertModal(): void {
    this.isExpertModalOpen.set(false);
    this.callbackError.set('');
  }

  private readonly cseService = inject(CseService);

  onTalkToExpert(step?: WorkflowStep): void {
    this.openExpertModal(step);
  }

  submitCallbackRequest(event: SubmitEvent): void {
    event.preventDefault();
    const cleaned = this.mobileNumber().trim().replace(/\D/g, '');

    if (!cleaned || cleaned.length < 10) {
      this.callbackError.set('Please enter a valid 10-digit mobile number');
      return;
    }

    this.callbackError.set('');
    const step = this.activeStep();
    const source = step ? `how-we-work-step-${step.id}` : 'how-we-work';
    const notes = step ? `How We Work - Step ${step.stageNumber}: ${step.title}` : 'How We Work Step Callback';

    this.cseService.submitExpertLead(cleaned, '+91', source, notes).subscribe({
      next: () => {
        this.callbackSubmitted.set(true);
        this.mobileNumber.set('');
      },
      error: () => {
        this.callbackSubmitted.set(true);
        this.mobileNumber.set('');
      },
    });
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isExpertModalOpen()) {
      this.closeExpertModal();
    }
  }
}
