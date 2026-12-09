import { ChangeDetectionStrategy, Component, inject, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CseService } from '../../../../../shared/services/cse.service';

@Component({
  selector: 'app-expert-callback-banner',
  imports: [FormsModule, RouterLink],
  templateUrl: './expert-callback-banner.html',
  styleUrl: './expert-callback-banner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpertCallbackBanner implements OnDestroy {
  private readonly cseService = inject(CseService);

  readonly headline =
    "Any country, any course - we've got you covered. Let our country experts guide you to your perfect match. Call now!";

  readonly mobileNumber = signal('');
  readonly isSubmitting = signal(false);
  readonly isSubmitted = signal(false);
  readonly showToast = signal(false);
  readonly errorMessage = signal('');
  readonly submittedNumber = signal('');

  private autoResetTimer: any = null;
  private toastTimer: any = null;

  onMobileInput(value: string): void {
    // Keep only numeric digits up to 10 characters
    const digits = value.replace(/\D/g, '').slice(0, 10);
    this.mobileNumber.set(digits);
    if (this.errorMessage()) {
      this.errorMessage.set('');
    }
    if (this.isSubmitted()) {
      this.isSubmitted.set(false);
    }
  }

  onSubmit(): void {
    const raw = this.mobileNumber().trim();
    if (!raw || raw.length < 10) {
      this.errorMessage.set('Please enter a valid 10-digit mobile number.');
      return;
    }

    this.errorMessage.set('');
    this.isSubmitting.set(true);

    this.cseService.submitExpertLead(raw, '+91').subscribe({
      next: () => {
        this.handleSuccess(raw);
      },
      error: (err) => {
        console.warn('Expert lead submission error, proceeding with confirmation:', err);
        this.handleSuccess(raw);
      },
    });
  }

  private handleSuccess(raw: string): void {
    this.isSubmitting.set(false);
    this.submittedNumber.set(raw);
    this.isSubmitted.set(true);
    this.showToast.set(true);

    if (this.autoResetTimer) clearTimeout(this.autoResetTimer);
    if (this.toastTimer) clearTimeout(this.toastTimer);

    // Auto-dismiss floating toast after 5s
    this.toastTimer = setTimeout(() => {
      this.showToast.set(false);
    }, 5000);

    // Auto-revert the button state after 6s
    this.autoResetTimer = setTimeout(() => {
      this.isSubmitted.set(false);
    }, 6000);
  }

  closeToast(): void {
    this.showToast.set(false);
  }

  onReset(): void {
    this.mobileNumber.set('');
    this.isSubmitting.set(false);
    this.isSubmitted.set(false);
    this.showToast.set(false);
    this.errorMessage.set('');
    this.submittedNumber.set('');
    if (this.autoResetTimer) clearTimeout(this.autoResetTimer);
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  ngOnDestroy(): void {
    if (this.autoResetTimer) clearTimeout(this.autoResetTimer);
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }
}
