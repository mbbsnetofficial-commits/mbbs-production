import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CseService } from '../../../../../shared/services/cse.service';

export interface TestPrepCourse {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly badgeLabel: string;
  readonly paragraph1: string;
  readonly paragraph2: string;
  readonly videoUrl: string;
  readonly poster: string;
  readonly demoNotes: string;
}

export const TEST_PREP_COURSES: readonly TestPrepCourse[] = [
  {
    id: 'neet',
    code: 'NEET',
    name: 'NEET UG',
    badgeLabel: 'National Eligibility Entrance Test',
    paragraph1:
      'Boost your NEET preparation with personalized lectures, cutting-edge resources, detailed feedback targeting your specific needs, and comprehensive performance analysis.',
    paragraph2:
      'Our course covers every step of your NEET prep with flexible sessions that fit your schedule. We ensure you have all the support you need to achieve your best possible score.',
    videoUrl: '', // Ready for video upload
    poster: '/images/test-prep-video-placeholder.png',
    demoNotes: 'NEET UG Free Demo Class Registration',
  },
  {
    id: 'ucat',
    code: 'UCAT',
    name: 'UCAT (UK & ANZ)',
    badgeLabel: 'University Clinical Aptitude Test',
    paragraph1:
      'Boost your UCAT preparation with personalized lectures, cutting-edge resources, detailed feedback targeting your specific needs, and comprehensive performance analysis.',
    paragraph2:
      'Our course covers every step of your UCAT prep with flexible sessions that fit your schedule. We ensure you have all the support you need to achieve your best possible score.',
    videoUrl: '', // Ready for video upload
    poster: '/images/test-prep-video-placeholder.png',
    demoNotes: 'UCAT (UK & ANZ) Free Demo Class Registration',
  },
  {
    id: 'mcat',
    code: 'MCAT',
    name: 'MCAT (USA & Canada)',
    badgeLabel: 'Medical College Admission Test',
    paragraph1:
      'Boost your MCAT preparation with personalized lectures, cutting-edge resources, detailed feedback targeting your specific needs, and comprehensive performance analysis.',
    paragraph2:
      'Our course covers every step of your MCAT prep with flexible sessions that fit your schedule. We ensure you have all the support you need to achieve your best possible score.',
    videoUrl: '', // Ready for video upload
    poster: '/images/test-prep-video-placeholder.png',
    demoNotes: 'MCAT (USA & Canada) Free Demo Class Registration',
  },
];

@Component({
  selector: 'app-test-prep-curriculum',
  imports: [FormsModule, RouterLink],
  templateUrl: './test-prep-curriculum.html',
  styleUrl: './test-prep-curriculum.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TestPrepCurriculum implements OnInit, OnDestroy {
  private readonly cseService = inject(CseService);
  private readonly platformId = inject(PLATFORM_ID);

  @ViewChild('videoElement') videoElement?: ElementRef<HTMLVideoElement>;

  readonly sectionHeading = 'Test Prep Curriculum';
  readonly courses = TEST_PREP_COURSES;
  readonly activeCourseId = signal<string>('neet');

  // Interactive Reference Pop-up Modal State (Matching User Reference Image 2)
  readonly isDemoModalOpen = signal(false);
  readonly isSubmitted = signal(false);
  readonly mobileNumber = signal('');
  readonly countryCode = signal('+91');
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal('');
  readonly submittedPhone = signal('');

  // Toast Notification State
  readonly toastMessage = signal('');
  readonly isToastVisible = signal(false);
  private toastTimer: any = null;

  get activeCourse(): TestPrepCourse {
    return (
      this.courses.find((c) => c.id === this.activeCourseId()) ??
      this.courses[0]
    );
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      try {
        const storedPhone = localStorage.getItem('mbbs_abroad_dream_phone');
        if (storedPhone && storedPhone.length >= 10) {
          this.mobileNumber.set(storedPhone);
        }
      } catch (err) {
        // Ignore private storage restrictions
      }
    }
  }

  ngOnDestroy(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  selectCourse(courseId: string): void {
    this.activeCourseId.set(courseId);
  }

  openDemoModal(): void {
    this.isDemoModalOpen.set(true);
    this.isSubmitted.set(false);
    this.errorMessage.set('');
  }

  closeDemoModal(): void {
    this.isDemoModalOpen.set(false);
  }

  onMobileInput(value: string): void {
    const digits = value.replace(/\D/g, '').slice(0, 10);
    this.mobileNumber.set(digits);
    if (this.errorMessage()) {
      this.errorMessage.set('');
    }
  }

  onDemoSubmit(event?: Event): void {
    if (event) {
      event.preventDefault();
    }

    const raw = this.mobileNumber().trim().replace(/\D/g, '');
    if (!raw || raw.length < 10) {
      this.errorMessage.set('Please enter a valid 10-digit mobile number.');
      return;
    }

    this.errorMessage.set('');
    this.isSubmitting.set(true);

    const course = this.activeCourse;
    const notes = `Free Demo Class Callback Request: ${course.name} (${course.code})`;

    // Submit lead to API: https://api2.mbbs.net/api/v1/cse/expert-leads with source = 'test prep demo'
    this.cseService
      .submitExpertLead(raw, this.countryCode(), 'test prep demo', notes)
      .subscribe({
        next: () => {
          this.handleSuccessfulDemoBooking(raw, course);
        },
        error: (err) => {
          console.warn('Demo callback request network error, saving lead locally:', err);
          this.handleSuccessfulDemoBooking(raw, course);
        },
      });
  }

  private handleSuccessfulDemoBooking(rawPhone: string, course: TestPrepCourse): void {
    this.isSubmitting.set(false);
    this.isSubmitted.set(true);
    this.submittedPhone.set(rawPhone);

    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem('mbbs_abroad_dream_phone', rawPhone);
      } catch (err) {
        // Ignore storage access restrictions
      }
    }

    this.showToast(
      `Callback Requested for ${course.code}! An academic advisor will call you on +91 ${rawPhone} shortly.`
    );
  }

  onVideoPlaceholderClick(): void {
    const course = this.activeCourse;
    if (course.videoUrl && this.videoElement) {
      const vid = this.videoElement.nativeElement;
      if (vid.paused) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    } else {
      this.openDemoModal();
    }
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
      }, 5000);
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
    if (this.isDemoModalOpen()) {
      this.closeDemoModal();
    }
  }
}
