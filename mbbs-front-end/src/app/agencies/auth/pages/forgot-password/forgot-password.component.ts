import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AgencyAuthService } from '../../../services/agency-auth.service';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-agency-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-logo">
            <app-icon name="retry" [size]="28"></app-icon>
          </div>
          <h1 class="auth-title">Reset Password</h1>
          <p class="auth-subtitle">Enter your work email to receive password recovery instructions</p>
        </div>

        @if (successMessage()) {
          <div class="alert alert-success">
            <app-icon name="check" [size]="18"></app-icon>
            <div>
              <strong>Recovery link dispatched!</strong>
              <p>{{ successMessage() }}</p>
              @if (devResetLink()) {
                <p class="dev-link-hint">
                  <strong>Dev Reset Link:</strong><br />
                  <a [routerLink]="['/agencies/auth/reset-password']" [queryParams]="{ token: devResetToken() }">Click here to reset immediately</a>
                </p>
              }
            </div>
          </div>
        }

        @if (errorMessage()) {
          <div class="alert alert-danger">
            <app-icon name="close" [size]="18"></app-icon>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        @if (!successMessage()) {
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
            <div class="form-group">
              <label for="email" class="form-label">Registered Work Email</label>
              <input
                id="email"
                type="email"
                formControlName="email"
                class="form-control"
                placeholder="counsellor@agency.com"
                [class.is-invalid]="form.controls.email.touched && form.controls.email.invalid"
              />
              @if (form.controls.email.touched && form.controls.email.errors?.['required']) {
                <span class="field-error">Email is required</span>
              }
              @if (form.controls.email.touched && form.controls.email.errors?.['email']) {
                <span class="field-error">Please enter a valid email address</span>
              }
            </div>

            <button
              type="submit"
              class="submit-btn"
              [disabled]="form.invalid || isLoading()"
            >
              @if (isLoading()) {
                <span class="spinner"></span>
                <span>Dispatching instructions...</span>
              } @else {
                <span>Send Password Reset Link</span>
                <app-icon name="arrow-right" [size]="18"></app-icon>
              }
            </button>
          </form>
        }

        <div class="auth-footer">
          <a routerLink="/agencies/auth/login" class="back-link">
            <span>← Back to Agency Sign In</span>
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      padding: 24px;
      font-family: var(--font-sans, system-ui, sans-serif);
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
      border: 1px solid #e2e8f0;
      padding: 36px 32px;
    }

    .auth-header {
      text-align: center;
      margin-bottom: 24px;

      .auth-logo {
        width: 52px;
        height: 52px;
        background: linear-gradient(135deg, #f59e0b, #d97706);
        color: #ffffff;
        border-radius: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 16px;
        box-shadow: 0 8px 16px rgba(245, 158, 11, 0.25);
      }

      .auth-title {
        font-size: 1.45rem;
        font-weight: 700;
        color: #0f172a;
        margin: 0 0 6px;
      }

      .auth-subtitle {
        font-size: 0.88rem;
        color: #64748b;
        margin: 0;
      }
    }

    .alert {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 8px;
      font-size: 0.84rem;
      margin-bottom: 20px;

      &.alert-success {
        background-color: #ecfdf5;
        color: #065f46;
        border: 1px solid #a7f3d0;
        p { margin: 4px 0 0; }
        .dev-link-hint {
          margin-top: 8px;
          padding: 6px 8px;
          background: #ffffff;
          border-radius: 6px;
          font-size: 0.78rem;
          a { color: #2563eb; font-weight: 600; }
        }
      }

      &.alert-danger {
        background-color: #fef2f2;
        color: #b91c1c;
        border: 1px solid #fecaca;
      }
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;

      .form-label {
        font-size: 0.82rem;
        font-weight: 600;
        color: #334155;
      }

      .form-control {
        width: 100%;
        padding: 10px 14px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.9rem;
        color: #0f172a;
        box-sizing: border-box;

        &:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
        }

        &.is-invalid {
          border-color: #ef4444;
        }
      }

      .field-error {
        font-size: 0.75rem;
        color: #ef4444;
      }
    }

    .submit-btn {
      margin-top: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px 16px;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      color: #ffffff;
      font-size: 0.92rem;
      font-weight: 600;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
      transition: filter 0.15s ease;

      &:hover:not(:disabled) {
        filter: brightness(1.05);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      .spinner {
        width: 16px;
        height: 16px;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-top-color: #ffffff;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .auth-footer {
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid #f1f5f9;
      text-align: center;

      .back-link {
        font-size: 0.84rem;
        color: #64748b;
        text-decoration: none;
        font-weight: 500;

        &:hover {
          color: #2563eb;
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgencyForgotPasswordComponent {
  private readonly authService = inject(AgencyAuthService);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly devResetToken = signal<string | null>(null);
  protected readonly devResetLink = signal<string | null>(null);

  protected readonly form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email])
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const email = this.form.controls.email.value!.trim();

    this.authService.forgotPassword(email).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.successMessage.set(
          res.message || 'If an account matches that email address, a password reset link has been dispatched.'
        );
        if (res.data?.reset_token) {
          this.devResetToken.set(res.data.reset_token);
          this.devResetLink.set(res.data.reset_link || null);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.error?.message || 'Failed to dispatch password recovery email.'
        );
      }
    });
  }
}
