import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CseService } from '../../../../../shared/services/cse.service';

export interface ResourceGuideCard {
  readonly id: string;
  readonly title: string;
  readonly image: string;
  readonly imageAlt: string;
  readonly pdfUrl: string;
  readonly filename: string;
  readonly description: string;
}

export const RESOURCE_GUIDES: readonly ResourceGuideCard[] = [
  {
    id: 'study-abroad',
    title: 'STUDY ABROAD',
    image: '/images/resources/study-abroad-3d.png',
    imageAlt: 'Study Medicine Abroad Guide 3D Illustration',
    pdfUrl: '/documents/MBBS_NET_Study_Medicine_Abroad_Guide.pdf',
    filename: 'MBBS_NET_Study_Medicine_Abroad_Guide.pdf',
    description: 'Destination comparison, medical university selection, licensing frameworks, and admission roadmap.',
  },
  {
    id: 'test-prep',
    title: 'TEST PREP',
    image: '/images/resources/test-prep-3d.png',
    imageAlt: 'Medical Entrance Test Preparation Guide 3D Illustration',
    pdfUrl: '/documents/MBBS_NET_Medical_Entrance_Test_Prep_Guide.pdf',
    filename: 'MBBS_NET_Medical_Entrance_Test_Prep_Guide.pdf',
    description: 'Complete exam patterns, scoring rubrics, and preparation strategies for NEET-UG, UCAT, and MCAT.',
  },
  {
    id: 'education-loan',
    title: 'EDUCATION LOAN',
    image: '/images/resources/education-loan-3d.png',
    imageAlt: 'Education Loan for Medical Studies Guide 3D Illustration',
    pdfUrl: '/documents/MBBS_NET_Education_Loan_Guide.pdf',
    filename: 'MBBS_NET_Education_Loan_Guide.pdf',
    description: 'Financial planning, secured vs unsecured loans, eligibility requirements, and repayment guidance.',
  },
  {
    id: 'scholarship',
    title: 'SCHOLARSHIP',
    image: '/images/resources/scholarship-3d.png',
    imageAlt: 'Medical Scholarship Discovery Guide 3D Illustration',
    pdfUrl: '/documents/MBBS_NET_Scholarship_Guide_and_App_Workflow.pdf',
    filename: 'MBBS_NET_Scholarship_Guide_and_App_Workflow.pdf',
    description: 'Merit and need-based international medical scholarships, eligibility criteria, and application files.',
  },
];

@Component({
  selector: 'app-abroad-dream-resources',
  imports: [FormsModule],
  templateUrl: './abroad-dream-resources.html',
  styleUrl: './abroad-dream-resources.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AbroadDreamResources implements OnInit, OnDestroy {
  private readonly cseService = inject(CseService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly guides = RESOURCE_GUIDES;
  readonly heading = 'Everything you need for your Abroad dream';
  readonly subtitle =
    'Studying abroad can seem daunting and stressful, but there are some essential details you need to know before soaring high. We have made it simple for you. Here are some details about test-taking strategies, scholarships, education loans, and studying overseas. Please feel free to browse each section to get additional information and prepare yourself for achieving your dreams.';

  // Pop-up Modal State (Matching User Reference Image)
  readonly isModalOpen = signal(false);
  readonly selectedGuide = signal<ResourceGuideCard | null>(null);
  readonly mobileNumber = signal('');
  readonly countryCode = signal('+91');
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal('');

  // Lead Submission State (Once submitted, no need to be in input type anymore)
  readonly hasSubmittedNumber = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly isToastVisible = signal<boolean>(false);
  private toastTimer: any = null;

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      try {
        const storedPhone = localStorage.getItem('mbbs_abroad_dream_phone');
        if (storedPhone && storedPhone.length >= 10) {
          this.mobileNumber.set(storedPhone);
          this.hasSubmittedNumber.set(true);
        }
      } catch (err) {
        // Ignore storage access restrictions in private modes
      }
    }
  }

  ngOnDestroy(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  openDownloadModal(guide: ResourceGuideCard): void {
    this.selectedGuide.set(guide);

    // Once the number is submitted, no need to be in the input type — directly download!
    if (this.hasSubmittedNumber()) {
      this.triggerFileDownload(guide);
      this.showToast(`Your ${guide.title} guide download has started!`);
      return;
    }

    // First-time user: prompt with lead modal
    this.isModalOpen.set(true);
    this.errorMessage.set('');
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  onMobileInput(value: string): void {
    const digits = value.replace(/\D/g, '').slice(0, 10);
    this.mobileNumber.set(digits);
    if (this.errorMessage()) {
      this.errorMessage.set('');
    }
  }

  onDownloadSubmit(event?: Event): void {
    if (event) {
      event.preventDefault();
    }

    const raw = this.mobileNumber().trim().replace(/\D/g, '');
    if (!raw || raw.length < 10) {
      this.errorMessage.set('Please enter a valid 10-digit mobile number.');
      return;
    }

    const guide = this.selectedGuide();
    if (!guide) {
      this.errorMessage.set('Please select a guide to download.');
      return;
    }

    this.errorMessage.set('');
    this.isSubmitting.set(true);

    const notes = `Abroad Dream Guide Download: ${guide.title} (${guide.filename})`;

    // Call API: https://api2.mbbs.net/api/v1/cse/expert-leads with source = 'abroad dream'
    this.cseService
      .submitExpertLead(raw, this.countryCode(), 'abroad dream', notes)
      .subscribe({
        next: () => {
          this.handleSuccessfulSubmission(raw, guide);
        },
        error: (err) => {
          console.warn('Abroad dream lead submission network error, allowing student download:', err);
          this.handleSuccessfulSubmission(raw, guide);
        },
      });
  }

  private handleSuccessfulSubmission(rawPhone: string, guide: ResourceGuideCard): void {
    this.isSubmitting.set(false);
    this.hasSubmittedNumber.set(true);

    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem('mbbs_abroad_dream_phone', rawPhone);
      } catch (err) {
        // Ignore storage access restrictions
      }
    }

    // Remove the modal and input form immediately
    this.closeModal();

    // Trigger instant PDF download
    this.triggerFileDownload(guide);

    // Provide friendly non-intrusive confirmation toast
    this.showToast(`Your ${guide.title} guide download has started!`);
  }

  triggerFileDownload(guide: ResourceGuideCard): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const link = document.createElement('a');
    link.href = guide.pdfUrl;
    link.download = guide.filename;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  showToast(message: string): void {
    this.toastMessage.set(message);
    this.isToastVisible.set(true);

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }

    if (isPlatformBrowser(this.platformId)) {
      this.toastTimer = setTimeout(() => {
        this.isToastVisible.set(false);
      }, 4500);
    }
  }

  closeToast(): void {
    this.isToastVisible.set(false);
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isModalOpen()) {
      this.closeModal();
    }
  }
}
