import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AgencyAuthService } from '../../../services/agency-auth.service';
import { Icon } from '../../../../shared/ui/icon/icon';

const COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;

@Component({
  selector: 'app-agency-set-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-logo">
            <app-icon name="sparkles" [size]="28"></app-icon>
          </div>
          <h1 class="auth-title">Activate Agency Account</h1>
          <p class="auth-subtitle">Set your secure credentials to join the portal</p>
        </div>

        @if (errorMessage()) {
          <div class="alert alert-danger">
            <app-icon name="close" [size]="18"></app-icon>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        @if (!hasToken()) {
          <div class="alert alert-warning">
            <app-icon name="clock" [size]="18"></app-icon>
            <span>No invitation token detected. Please open the link sent to your email or enter your token below.</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="form-group">
            <label for="token" class="form-label">Invitation Token</label>
            <input
              id="token"
              type="text"
              formControlName="token"
              class="form-control"
              placeholder="Paste invitation token here"
              [class.is-invalid]="form.controls.token.touched && form.controls.token.invalid"
            />
            @if (form.controls.token.touched && form.controls.token.errors?.['required']) {
              <span class="field-error">Invitation token is required</span>
            }
          </div>

          <div class="form-group">
            <label for="new_password" class="form-label">New Password</label>
            <div class="password-wrapper">
              <input
                id="new_password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="new_password"
                class="form-control"
                placeholder="Create strong password"
                [class.is-invalid]="form.controls.new_password.touched && form.controls.new_password.invalid"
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
            @if (form.controls.new_password.touched && form.controls.new_password.errors?.['required']) {
              <span class="field-error">Password is required</span>
            }
            @if (form.controls.new_password.touched && form.controls.new_password.errors?.['pattern']) {
              <span class="field-error">Password does not meet complexity requirements</span>
            }
          </div>

          <div class="form-group">
            <label for="confirm_password" class="form-label">Confirm Password</label>
            <input
              id="confirm_password"
              type="password"
              formControlName="confirm_password"
              class="form-control"
              placeholder="Re-enter password"
              [class.is-invalid]="form.controls.confirm_password.touched && passwordsMismatch()"
            />
            @if (form.controls.confirm_password.touched && passwordsMismatch()) {
              <span class="field-error">Passwords do not match</span>
            }
          </div>

          <!-- Password Checklist -->
          <div class="complexity-checklist">
            <span class="checklist-title">Password must contain:</span>
            <ul class="checklist-items">
              <li [class.met]="hasMinLength()">8+ characters</li>
              <li [class.met]="hasUppercase()">At least 1 uppercase letter</li>
              <li [class.met]="hasLowercase()">At least 1 lowercase letter</li>
              <li [class.met]="hasNumber()">At least 1 number</li>
              <li [class.met]="hasSpecial()">At least 1 special character</li>
            </ul>
          </div>

          <button
            type="submit"
            class="submit-btn"
            [disabled]="form.invalid || passwordsMismatch() || isLoading()"
          >
            @if (isLoading()) {
              <span class="spinner"></span>
              <span>Activating Account...</span>
            } @else {
              <span>Activate & Enter Dashboard</span>
              <app-icon name="arrow-right" [size]="18"></app-icon>
            }
          </button>
        </form>

        <div class="auth-footer">
          <p class="login-note">
            Already activated?
            <a routerLink="/agencies/auth/login" class="inline-link">Sign in</a>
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
      max-width: 460px;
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
        background: linear-gradient(135deg, #10b981, #059669);
        color: #ffffff;
        border-radius: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 16px;
        box-shadow: 0 8px 16px rgba(16, 185, 129, 0.25);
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
      gap: 16px;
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
        }
      }

      .field-error {
        font-size: 0.75rem;
        color: #ef4444;
      }
    }

    .complexity-checklist {
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 14px;

      .checklist-title {
        font-size: 0.78rem;
        font-weight: 600;
        color: #475569;
        display: block;
        margin-bottom: 6px;
      }

      .checklist-items {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;

        li {
          font-size: 0.74rem;
          color: #94a3b8;
          display: flex;
          align-items: center;
          gap: 4px;

          &::before {
            content: '○';
          }

          &.met {
            color: #059669;
            font-weight: 600;
            &::before {
              content: '✓';
            }
          }
        }
      }
    }

    .submit-btn {
      margin-top: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px 16px;
      background: linear-gradient(135deg, #059669, #047857);
      color: #ffffff;
      font-size: 0.92rem;
      font-weight: 600;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(5, 150, 105, 0.25);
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

      .login-note {
        font-size: 0.82rem;
        color: #64748b;
        margin: 0;

        .inline-link {
          color: #2563eb;
          text-decoration: none;
          font-weight: 600;
          &:hover { text-decoration: underline; }
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgencySetPasswordComponent {
  private readonly authService = inject(AgencyAuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly hasToken = signal(false);

  protected readonly form = new FormGroup({
    token: new FormControl('', [Validators.required]),
    new_password: new FormControl('', [Validators.required, Validators.pattern(COMPLEXITY_REGEX)]),
    confirm_password: new FormControl('', [Validators.required])
  });

  protected readonly passwordsMismatch = computed(() => {
    const pw = this.form.controls.new_password.value;
    const cpw = this.form.controls.confirm_password.value;
    return !!pw && !!cpw && pw !== cpw;
  });

  protected readonly passwordValue = signal('');

  protected readonly hasMinLength = computed(() => this.passwordValue().length >= 8);
  protected readonly hasUppercase = computed(() => /[A-Z]/.test(this.passwordValue()));
  protected readonly hasLowercase = computed(() => /[a-z]/.test(this.passwordValue()));
  protected readonly hasNumber = computed(() => /\d/.test(this.passwordValue()));
  protected readonly hasSpecial = computed(() => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(this.passwordValue()));

  constructor() {
    this.form.controls.new_password.valueChanges.subscribe((val) => {
      this.passwordValue.set(val || '');
    });

    this.route.queryParams.subscribe((params) => {
      const token = params['token'];
      if (token) {
        this.form.patchValue({ token });
        this.hasToken.set(true);
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  onSubmit(): void {
    if (this.form.invalid || this.passwordsMismatch()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { token, new_password } = this.form.getRawValue();

    this.authService
      .setPassword({
        token: token!.trim(),
        new_password: new_password!
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          void this.router.navigate(['/agencies/dashboard']);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(
            err.error?.message || 'Failed to activate account. The invitation token may be invalid or expired.'
          );
        }
      });
  }
}
