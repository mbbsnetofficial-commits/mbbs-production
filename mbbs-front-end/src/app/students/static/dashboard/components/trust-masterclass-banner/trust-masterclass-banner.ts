import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CseService } from '../../../../../shared/services/cse.service';

@Component({
  selector: 'app-trust-masterclass-banner',
  imports: [FormsModule, RouterLink],
  templateUrl: './trust-masterclass-banner.html',
  styleUrl: './trust-masterclass-banner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrustMasterclassBanner {
  private readonly cseService = inject(CseService);

  readonly title = 'Trust us on helping you with what you need!';
  readonly ctaText = 'Join free Masterclass';

  readonly isModalOpen = signal(false);
  readonly fullName = signal('');
  readonly mobileNumber = signal('');
  readonly isSubmitting = signal(false);
  readonly isSubmitted = signal(false);
  readonly errorMessage = signal('');
  readonly submittedPhone = signal('');

  openModal(): void {
    this.isModalOpen.set(true);
    this.isSubmitted.set(false);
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

  onSubmit(event?: Event): void {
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

    const name = this.fullName().trim();
    const notes = name ? `Masterclass Registration - Name: ${name}` : 'Masterclass Registration';

    this.cseService.submitExpertLead(raw, '+91', 'landing-trust-masterclass', notes).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.submittedPhone.set(raw);
        this.isSubmitted.set(true);
      },
      error: (err) => {
        console.warn('Masterclass lead submission error, proceeding with confirmation:', err);
        this.isSubmitting.set(false);
        this.submittedPhone.set(raw);
        this.isSubmitted.set(true);
      },
    });
  }

  onReset(): void {
    this.fullName.set('');
    this.mobileNumber.set('');
    this.isSubmitting.set(false);
    this.isSubmitted.set(false);
    this.errorMessage.set('');
    this.submittedPhone.set('');
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isModalOpen()) {
      this.closeModal();
    }
  }
}
