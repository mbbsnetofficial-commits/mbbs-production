import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AgencyAuthService } from '../../../services/agency-auth.service';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-agency-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-logo">
            <app-icon name="graduation-cap" [size]="28"></app-icon>
          </div>
          <h1 class="auth-title">Agency Partner Portal</h1>
          <p class="auth-subtitle">Sign in to your B2B counselling workspace</p>
        </div>

        @if (sessionExpired()) {
          <div class="alert alert-warning">
            <app-icon name="clock" [size]="18"></app-icon>
            <span>Your session has expired. Please sign in again.</span>
          </div>
        }

        @if (errorMessage()) {
          <div class="alert alert-danger">
            <app-icon name="close" [size]="18"></app-icon>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="form-group">
            <label for="email" class="form-label">Work Email</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              class="form-control"
              placeholder="counsellor@agency.com"
              [class.is-invalid]="loginForm.controls.email.touched && loginForm.controls.email.invalid"
            />
            @if (loginForm.controls.email.touched && loginForm.controls.email.errors?.['required']) {
              <span class="field-error">Email is required</span>
            }
            @if (loginForm.controls.email.touched && loginForm.controls.email.errors?.['email']) {
              <span class="field-error">Please enter a valid email address</span>
            }
          </div>

          <div class="form-group">
            <div class="label-row">
              <label for="password" class="form-label">Password</label>
              <a routerLink="/agencies/auth/forgot-password" class="forgot-link">Forgot password?</a>
            </div>
            <div class="password-wrapper">
              <input
                id="password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                class="form-control"
                placeholder="••••••••"
                [class.is-invalid]="loginForm.controls.password.touched && loginForm.controls.password.invalid"
              />
              <button
                type="button"
                class="toggle-pw-btn"
                (click)="togglePasswordVisibility()"
                tabindex="-1"
              >
                <app-icon [name]="showPassword() ? 'moon' : 'sun'" [size]="16"></app-icon>
              </button>
            </div>
            @if (loginForm.controls.password.touched && loginForm.controls.password.errors?.['required']) {
              <span class="field-error">Password is required</span>
            }
          </div>

          <div class="form-group">
            <label for="agency_id" class="form-label optional-label">
              <span>Agency ID</span>
              <small class="text-muted">(Optional if email is unique)</small>
            </label>
            <input
              id="agency_id"
              type="text"
              formControlName="agency_id"
              class="form-control"
              placeholder="e.g. AGY_..."
            />
          </div>

          <button
            type="submit"
            class="submit-btn"
            [disabled]="loginForm.invalid || isLoading()"
          >
            @if (isLoading()) {
              <span class="spinner"></span>
              <span>Authenticating...</span>
            } @else {
              <span>Sign In to Dashboard</span>
              <app-icon name="arrow-right" [size]="18"></app-icon>
            }
          </button>
        </form>

        <div class="auth-footer">
          <p class="invite-note">
            Received an invitation email?
            <a routerLink="/agencies/auth/set-password" class="inline-link">Activate Account</a>
          </p>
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
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.05);
      border: 1px solid #e2e8f0;
      padding: 36px 32px;
    }

    .auth-header {
      text-align: center;
      margin-bottom: 24px;

      .auth-logo {
        width: 52px;
        height: 52px;
        background: linear-gradient(135deg, #2563eb, #1d4ed8);
        color: #ffffff;
        border-radius: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 16px;
        box-shadow: 0 8px 16px rgba(37, 99, 235, 0.25);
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
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 8px;
      font-size: 0.84rem;
      margin-bottom: 20px;

      &.alert-warning {
        background-color: #fffbeb;
        color: #b45309;
        border: 1px solid #fde68a;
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

      .label-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .form-label {
        font-size: 0.82rem;
        font-weight: 600;
        color: #334155;

        &.optional-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
      }

      .text-muted {
        font-weight: 400;
        color: #94a3b8;
      }

      .forgot-link {
        font-size: 0.78rem;
        color: #2563eb;
        text-decoration: none;
        font-weight: 500;

        &:hover {
          text-decoration: underline;
        }
      }

      .form-control {
        width: 100%;
        padding: 10px 14px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.9rem;
        color: #0f172a;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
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

      .password-wrapper {
        position: relative;
        display: flex;
        align-items: center;

        .form-control {
          padding-right: 40px;
        }

        .toggle-pw-btn {
          position: absolute;
          right: 10px;
          background: transparent;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;

          &:hover {
            color: #475569;
          }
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
      transition: filter 0.15s ease, transform 0.05s ease;

      &:hover:not(:disabled) {
        filter: brightness(1.05);
      }

      &:active:not(:disabled) {
        transform: scale(0.99);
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
      to {
        transform: rotate(360deg);
      }
    }

    .auth-footer {
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid #f1f5f9;
      text-align: center;

      .invite-note {
        font-size: 0.82rem;
        color: #64748b;
        margin: 0;

        .inline-link {
          color: #2563eb;
          text-decoration: none;
          font-weight: 600;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgencyLoginComponent {
  private readonly authService = inject(AgencyAuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly sessionExpired = signal(false);

  protected readonly loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
    agency_id: new FormControl('')
  });

  constructor() {
    this.route.queryParams.subscribe((params) => {
      if (params['session_expired']) {
        this.sessionExpired.set(true);
      }
      if (params['email']) {
        this.loginForm.patchValue({ email: params['email'] });
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { email, password, agency_id } = this.loginForm.getRawValue();

    this.authService
      .login({
        email: email!.trim(),
        password: password!,
        agency_id: agency_id?.trim() || undefined
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/agencies/dashboard';
          void this.router.navigateByUrl(returnUrl);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(
            err.error?.message || 'Login failed. Please check your credentials and try again.'
          );
        }
      });
  }
}
