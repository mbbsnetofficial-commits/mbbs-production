import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CseService } from '../../../shared/services/cse.service';
import {
  GOSTUDY_BANK_CARDS,
  GOSTUDY_FAQS,
  GoStudyBankCard,
  GoStudyFaq,
  MEDIA_LOGOS,
  STUDY_ABROAD_ADVISORS,
  StudyAbroadAdvisor,
} from './education-loan.data';
import { ContactLocationMap } from '../dashboard/components/contact-location-map/contact-location-map';

@Component({
  selector: 'app-education-loan',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ContactLocationMap],
  templateUrl: './education-loan.html',
  styleUrl: './education-loan.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EducationLoan {
  private readonly cseService = inject(CseService);
  private readonly elementRef = inject(ElementRef);

  @ViewChild('videoPlayer') public videoPlayer?: ElementRef<HTMLVideoElement>;
  @ViewChild('slideContainer') public slideContainer?: ElementRef<HTMLDivElement>;

  // Data Collections
  public readonly bankCards: readonly GoStudyBankCard[] = GOSTUDY_BANK_CARDS;
  public readonly advisorsList: readonly StudyAbroadAdvisor[] = STUDY_ABROAD_ADVISORS;
  public readonly consultantsList = this.advisorsList;
  public readonly faqsList: readonly GoStudyFaq[] = GOSTUDY_FAQS;
  public readonly mediaLogos = MEDIA_LOGOS;

  // Video Banner (Cinema Video matching Landing Page)
  public readonly videoPoster = '/images/how-it-works-thumbnail.webp';
  public readonly videoUrl = 'https://www.go.study/assets/our-free-services.mp4';

  // Selected Bank Highlight Card
  public readonly selectedBankId = signal<string>('avanse_card');
  public readonly activeBank = computed<GoStudyBankCard>(() => {
    const found = this.bankCards.find((b) => b.id === this.selectedBankId());
    return found || this.bankCards[0];
  });

  // Comparison Card Width Adjust (left vs right)
  public readonly activeComparisonSide = signal<'left' | 'right'>('left');

  // Interactive EMI Calculator Signals (MBBS.net Custom Financial Planning Tool)
  public readonly loanAmount = signal<number>(3000000); // 30 Lakhs
  public readonly interestRate = signal<number>(10.25); // 10.25%
  public readonly tenureYears = signal<number>(10); // 10 years

  public readonly monthlyEmi = computed<number>(() => {
    const P = this.loanAmount();
    const annualRate = this.interestRate();
    const years = this.tenureYears();

    if (P <= 0 || annualRate <= 0 || years <= 0) return 0;

    const r = annualRate / 12 / 100;
    const n = years * 12;

    const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    return Math.round(emi);
  });

  public readonly totalInterest = computed<number>(() => {
    const emi = this.monthlyEmi();
    const n = this.tenureYears() * 12;
    const totalPayment = emi * n;
    return Math.max(0, Math.round(totalPayment - this.loanAmount()));
  });

  public readonly totalPayable = computed<number>(() => {
    return this.loanAmount() + this.totalInterest();
  });

  public readonly principalPercent = computed<number>(() => {
    const total = this.totalPayable();
    if (total <= 0) return 50;
    return Math.round((this.loanAmount() / total) * 100);
  });

  public readonly interestPercent = computed<number>(() => {
    return Math.max(0, 100 - this.principalPercent());
  });

  // Video State
  public readonly isVideoPlaying = signal<boolean>(false);

  // FAQ Accordion State (Initially collapsed matching MBBS.NET basic URL)
  public readonly openFaqIndex = signal<number | null>(null);

  // Modal State
  public readonly isEnquiryModalOpen = signal<boolean>(false);
  public readonly selectedBankForEnquiry = signal<GoStudyBankCard | null>(null);

  // Form State
  public readonly studentName = signal<string>('');
  public readonly mobileNumber = signal<string>('');
  public readonly isSubmitting = signal<boolean>(false);
  public readonly enquirySubmitted = signal<boolean>(false);
  public readonly enquiryError = signal<string>('');

  // Carousel Slide State (Slide 0: 5 banks, Slide 1: 5 banks, Slide 2: 3 banks)
  public readonly slideIndex = signal<number>(0);
  public readonly canSlidePrev = computed<boolean>(() => this.slideIndex() > 0);
  public readonly canSlideNext = computed<boolean>(() => this.slideIndex() < 2);

  // Switch Bank in Country Highlights
  public selectBank(bankId: string): void {
    this.selectedBankId.set(bankId);
  }

  // Slide Bank Pills Carousel (Slides 1 full set of 5 pills at a time)
  public slideNext(): void {
    const nextIdx = Math.min(2, this.slideIndex() + 1);
    this.slideIndex.set(nextIdx);
    const el = this.slideContainer?.nativeElement;
    if (el) {
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({ left: nextIdx * el.clientWidth, behavior: 'smooth' });
      } else {
        el.scrollLeft = nextIdx * el.clientWidth;
      }
    }
  }

  public slidePrev(): void {
    const prevIdx = Math.max(0, this.slideIndex() - 1);
    this.slideIndex.set(prevIdx);
    const el = this.slideContainer?.nativeElement;
    if (el) {
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({ left: prevIdx * el.clientWidth, behavior: 'smooth' });
      } else {
        el.scrollLeft = prevIdx * el.clientWidth;
      }
    }
  }

  public onSlideScroll(): void {
    const el = this.slideContainer?.nativeElement;
    if (el && el.clientWidth > 0) {
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      if (idx !== this.slideIndex() && idx >= 0 && idx <= 2) {
        this.slideIndex.set(idx);
      }
    }
  }

  // Comparison Interactive Toggle
  public setComparisonSide(side: 'left' | 'right'): void {
    this.activeComparisonSide.set(side);
  }

  // Video Toggle Play/Pause
  public toggleVideo(): void {
    const video = this.videoPlayer?.nativeElement;
    const currentlyPlaying = this.isVideoPlaying();

    if (currentlyPlaying) {
      if (video) {
        try {
          video.pause();
        } catch {
          // Ignore
        }
      }
      this.isVideoPlaying.set(false);
    } else {
      if (video) {
        try {
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
          }
        } catch {
          // Ignore environment-specific play restrictions
        }
      }
      this.isVideoPlaying.set(true);
    }
  }

  public onVideoPause(): void {
    this.isVideoPlaying.set(false);
  }

  public onVideoEnded(): void {
    this.isVideoPlaying.set(false);
  }

  // FAQ State & Keyboard Navigation (Matching Landing Page FAQ)
  public isFaqOpen(index: number): boolean {
    return this.openFaqIndex() === index;
  }

  public toggleFaq(index: number): void {
    this.openFaqIndex.update((current) => (current === index ? null : index));
  }

  public onFaqTriggerKeyDown(event: KeyboardEvent, currentIndex: number): void {
    const triggers = Array.from(
      this.elementRef.nativeElement.querySelectorAll('.faq-trigger')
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

  // Modal Open/Close
  public openEnquiryModal(bank?: GoStudyBankCard): void {
    this.selectedBankForEnquiry.set(bank || null);
    this.mobileNumber.set('');
    this.enquirySubmitted.set(false);
    this.enquiryError.set('');
    this.isEnquiryModalOpen.set(true);
  }

  public closeEnquiryModal(): void {
    this.isEnquiryModalOpen.set(false);
    this.enquiryError.set('');
  }

  public onMobileInput(value: string): void {
    const digits = (value || '').replace(/\D/g, '').slice(0, 10);
    this.mobileNumber.set(digits);
    if (this.enquiryError() && digits.length === 10) {
      this.enquiryError.set('');
    }
  }

  // Form Submit
  public submitEnquiry(event: Event): void {
    event.preventDefault();
    const phone = this.mobileNumber().trim().replace(/\D/g, '');

    if (!phone || phone.length < 10) {
      this.enquiryError.set('Please enter a valid 10-digit mobile number');
      return;
    }

    this.enquiryError.set('');
    this.isSubmitting.set(true);

    const bank = this.selectedBankForEnquiry();
    const source = bank ? `education-loan-${bank.id}` : 'education-loan';
    const notes = bank
      ? `Education Loan Enquiry - Bank: ${bank.name}, Loan Amount: ${this.formatCurrency(this.loanAmount())}`
      : `Education Loan General Enquiry - Loan Amount: ${this.formatCurrency(this.loanAmount())}`;

    this.cseService.submitExpertLead(phone, '+91', source, notes).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.enquirySubmitted.set(true);
      },
      error: (err) => {
        console.warn('Expert lead submission error, proceeding with confirmation:', err);
        this.isSubmitting.set(false);
        this.enquirySubmitted.set(true);
      },
    });
  }

  // Currency Formatter
  public formatCurrency(val: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  }

  // Slider change handlers
  public onAmountChange(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.loanAmount.set(Number(input.value));
  }

  public onRateChange(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.interestRate.set(Number(input.value));
  }

  public onTenureChange(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.tenureYears.set(Number(input.value));
  }

  // Preset setter
  public setLoanPreset(amount: number): void {
    this.loanAmount.set(amount);
  }

  // Scroll smoothly to section
  public scrollToSection(id: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  @HostListener('document:keydown.escape')
  public handleEscape(): void {
    if (this.isEnquiryModalOpen()) {
      this.closeEnquiryModal();
    }
  }
}
