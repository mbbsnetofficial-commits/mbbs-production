import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  Inject,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser, SlicePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CseService } from '../../../shared/services/cse.service';
import {
  FREE_PREMIUM_SERVICES,
  ServiceDetail,
  ServiceFaq,
} from './free-premium-services.data';

export { FREE_PREMIUM_SERVICES, type ServiceDetail, type ServiceFaq } from './free-premium-services.data';

@Component({
  selector: 'app-free-premium-services',
  imports: [RouterLink, SlicePipe],
  templateUrl: './free-premium-services.html',
  styleUrl: './free-premium-services.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FreePremiumServices implements OnInit {
  private readonly router = inject(Router, { optional: true });
  private readonly cseService = inject(CseService);
  readonly services = FREE_PREMIUM_SERVICES;

  // Track expanded services (where Read More is toggled to reveal full text and FAQ)
  readonly expandedServiceIds = signal<Set<number>>(new Set());

  // Track active FAQ accordion items (keyed as `${serviceId}-${faqIndex}`)
  readonly openFaqKeys = signal<Set<string>>(new Set());

  // Track currently playing video service id
  readonly playingVideoId = signal<number | null>(null);

  // Consultation Pop-up Modal State
  readonly isExpertModalOpen = signal(false);
  readonly selectedService = signal<ServiceDetail | null>(null);
  readonly mobileNumber = signal('');
  readonly callbackSubmitted = signal(false);
  readonly callbackError = signal('');

  constructor(@Inject(PLATFORM_ID) private readonly platformId: object) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId) && this.router?.url.includes('education-loan')) {
      setTimeout(() => this.scrollToService(9), 300);
    }
  }

  scrollToService(serviceId: number): void {
    if (isPlatformBrowser(this.platformId)) {
      const el = document.getElementById(`service-stage-${serviceId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  toggleReadMore(serviceId: number): void {
    this.expandedServiceIds.update((current) => {
      const next = new Set(current);
      if (next.has(serviceId)) {
        next.delete(serviceId);
      } else {
        next.add(serviceId);
      }
      return next;
    });
  }

  isServiceExpanded(serviceId: number): boolean {
    return this.expandedServiceIds().has(serviceId);
  }

  toggleFaq(serviceId: number, faqIndex: number): void {
    const key = `${serviceId}-${faqIndex}`;
    this.openFaqKeys.update((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  isFaqOpen(serviceId: number, faqIndex: number): boolean {
    return this.openFaqKeys().has(`${serviceId}-${faqIndex}`);
  }

  toggleVideoPlay(serviceId: number, videoElement: HTMLVideoElement): void {
    if (!isPlatformBrowser(this.platformId)) return;

    if (this.playingVideoId() === serviceId) {
      videoElement.pause();
      this.playingVideoId.set(null);
    } else {
      // Pause any other video elements on the page
      const allVideos = document.querySelectorAll<HTMLVideoElement>('video');
      allVideos.forEach((v) => {
        if (v !== videoElement) {
          v.pause();
          v.controls = false;
        }
      });
      videoElement.play().catch(() => {});
      this.playingVideoId.set(serviceId);
    }
  }

  onVideoPause(serviceId: number): void {
    if (this.playingVideoId() === serviceId) {
      this.playingVideoId.set(null);
    }
  }

  onVideoEnded(serviceId: number): void {
    if (this.playingVideoId() === serviceId) {
      this.playingVideoId.set(null);
    }
  }

  openExpertModal(service?: ServiceDetail): void {
    if (service) {
      this.selectedService.set(service);
    } else {
      this.selectedService.set(null);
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

  submitCallbackRequest(event: SubmitEvent): void {
    event.preventDefault();
    const cleaned = this.mobileNumber().trim().replace(/\D/g, '');

    if (!cleaned || cleaned.length < 10) {
      this.callbackError.set('Please enter a valid 10-digit mobile number');
      return;
    }

    const service = this.selectedService();
    const source = service ? `service-${service.id}` : 'free-premium-services';
    const notes = service ? `Free Premium Service Consultation: ${service.title}` : 'Free Premium Services Consultation';

    this.cseService.submitExpertLead(cleaned, '+91', source, notes).subscribe({
      next: () => {
        this.callbackError.set('');
        this.callbackSubmitted.set(true);
        this.mobileNumber.set('');
      },
      error: () => {
        this.callbackError.set('');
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
