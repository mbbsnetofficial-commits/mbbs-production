import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AgencyLeadService } from '../../../services/agency-lead.service';
import { AgencyCounsellorService } from '../../../services/agency-counsellor.service';
import { AgencyTokenService } from '../../../services/agency-token.service';
import { CounsellorWorkloadItem } from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-lead-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="lead-create-page">
      <!-- Breadcrumb & Header -->
      <div class="page-header">
        <div class="breadcrumb">
          <a routerLink="/agencies/leads" class="breadcrumb-link">Student Leads</a>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">Register New Student</span>
        </div>
        <h1 class="page-title">Candidate Intake & Representation Form</h1>
        <p class="page-subtitle">
          Record student demographic records, 10th/12th/NEET scores, destination preferences, and legal representation consent.
        </p>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger">
          <app-icon name="close" [size]="18"></app-icon>
          <span>{{ errorMessage() }}</span>
        </div>
      }

      <form [formGroup]="leadForm" (ngSubmit)="onSubmit()" class="intake-form">
        <!-- Section 1: Personal & Contact Information -->
        <div class="card form-section">
          <div class="section-header">
            <div class="step-num">1</div>
            <div>
              <h2 class="section-title">Personal & Contact Dossier</h2>
              <p class="section-desc">Basic student identification and passport details</p>
            </div>
          </div>

          <div class="form-grid grid-3">
            <div class="form-group">
              <label class="form-label required">First Name</label>
              <input
                type="text"
                formControlName="first_name"
                class="form-control"
                placeholder="Aarav"
                [class.is-invalid]="f.first_name.touched && f.first_name.invalid"
              />
              @if (f.first_name.touched && f.first_name.errors?.['required']) {
                <span class="field-error">First name is required</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label required">Last Name</label>
              <input
                type="text"
                formControlName="last_name"
                class="form-control"
                placeholder="Sharma"
                [class.is-invalid]="f.last_name.touched && f.last_name.invalid"
              />
              @if (f.last_name.touched && f.last_name.errors?.['required']) {
                <span class="field-error">Last name is required</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label required">Student Email</label>
              <input
                type="email"
                formControlName="email"
                class="form-control"
                placeholder="aarav.sharma@example.com"
                [class.is-invalid]="f.email.touched && f.email.invalid"
              />
              @if (f.email.touched && f.email.errors?.['required']) {
                <span class="field-error">Email is required</span>
              }
              @if (f.email.touched && f.email.errors?.['email']) {
                <span class="field-error">Valid email required</span>
              }
            </div>
          </div>

          <div class="form-grid grid-3">
            <div class="form-group">
              <label class="form-label required">Phone Number</label>
              <div class="phone-input-row">
                <input
                  type="text"
                  formControlName="country_code"
                  class="form-control country-code-input"
                  placeholder="+91"
                />
                <input
                  type="tel"
                  formControlName="phone"
                  class="form-control phone-number-input"
                  placeholder="9876543210"
                  [class.is-invalid]="f.phone.touched && f.phone.invalid"
                />
              </div>
              @if (f.phone.touched && f.phone.errors?.['required']) {
                <span class="field-error">Phone number is required</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label">Date of Birth</label>
              <input type="date" formControlName="date_of_birth" class="form-control" />
            </div>

            <div class="form-group">
              <label class="form-label">Gender</label>
              <select formControlName="gender" class="form-control">
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div class="form-grid grid-3">
            <div class="form-group">
              <label class="form-label">Nationality</label>
              <input type="text" formControlName="nationality" class="form-control" placeholder="Indian" />
            </div>

            <div class="form-group">
              <label class="form-label">Passport Number (Optional)</label>
              <input
                type="text"
                formControlName="passport_number"
                class="form-control uppercase-input"
                placeholder="Z1234567"
              />
            </div>

            @if (tokenService.isOwnerOrAdmin()) {
              <div class="form-group">
                <label class="form-label">Assign to Counsellor</label>
                <select formControlName="assigned_counsellor_id" class="form-control">
                  <option [ngValue]="null">Self / Unassigned</option>
                  @for (c of counsellors(); track c._id) {
                    <option [value]="c._id">{{ c.full_name }} ({{ c.workload.active_leads || 0 }} active)</option>
                  }
                </select>
              </div>
            }
          </div>
        </div>

        <!-- Section 2: Academic Profile & NEET Qualification -->
        <div class="card form-section" formGroupName="academic_profile">
          <div class="section-header">
            <div class="step-num">2</div>
            <div>
              <h2 class="section-title">Academic Eligibility & Scores</h2>
              <p class="section-desc">10th, 12th Physics-Chemistry-Biology marks and NEET qualification</p>
            </div>
          </div>

          <div class="form-grid grid-3">
            <div class="form-group">
              <label class="form-label">10th Grade Aggregate (%)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                formControlName="tenth_percentage"
                class="form-control"
                placeholder="85.5"
              />
            </div>

            <div class="form-group">
              <label class="form-label">12th PCB Aggregate (%)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                formControlName="twelfth_pcb_percentage"
                class="form-control"
                placeholder="72.0"
              />
              <span class="input-hint">Min. 50% PCB required for MCI/NMC eligibility</span>
            </div>

            <div class="form-group">
              <label class="form-label required">NEET Status</label>
              <select formControlName="neet_status" class="form-control">
                <option value="QUALIFIED">QUALIFIED</option>
                <option value="NOT_QUALIFIED">NOT QUALIFIED</option>
                <option value="APPEARING">APPEARING THIS YEAR</option>
                <option value="NOT_APPEARED">NOT APPEARED</option>
              </select>
            </div>
          </div>

          <div class="form-grid grid-3">
            <div class="form-group">
              <label class="form-label">NEET Score (Out of 720)</label>
              <input
                type="number"
                min="0"
                max="720"
                formControlName="neet_score"
                class="form-control"
                placeholder="350"
              />
            </div>

            <div class="form-group">
              <label class="form-label">NEET Year</label>
              <input
                type="number"
                formControlName="neet_year"
                class="form-control"
                placeholder="2025"
              />
            </div>

            <div class="form-group" formGroupName="english_test">
              <label class="form-label">English Test Score (Optional)</label>
              <div class="phone-input-row">
                <input
                  type="text"
                  formControlName="test_type"
                  class="form-control country-code-input"
                  placeholder="IELTS/TOEFL"
                />
                <input
                  type="number"
                  step="0.5"
                  formControlName="score"
                  class="form-control phone-number-input"
                  placeholder="Score (e.g. 6.5)"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Section 3: Target Preferences -->
        <div class="card form-section" formGroupName="target_preferences">
          <div class="section-header">
            <div class="step-num">3</div>
            <div>
              <h2 class="section-title">Study Preferences & Budget</h2>
              <p class="section-desc">Destination countries, preferred intake session, and financial budget</p>
            </div>
          </div>

          <div class="form-grid grid-3">
            <div class="form-group">
              <label class="form-label">Preferred Countries (Comma Separated)</label>
              <input
                type="text"
                [formControl]="countriesInputControl"
                class="form-control"
                placeholder="Russia, Georgia, Uzbekistan, Kazakhstan"
              />
              <span class="input-hint">E.g. Russia, Georgia, Philippines, UK</span>
            </div>

            <div class="form-group">
              <label class="form-label">Target Intake</label>
              <input
                type="text"
                formControlName="preferred_intake"
                class="form-control"
                placeholder="September 2026"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Max Budget (USD / Year)</label>
              <input
                type="number"
                formControlName="max_budget_usd"
                class="form-control"
                placeholder="6000"
              />
            </div>
          </div>
        </div>

        <!-- Section 4: Representation Consent -->
        <div class="card form-section consent-section" formGroupName="student_consent">
          <div class="section-header">
            <div class="step-num">4</div>
            <div>
              <h2 class="section-title">Student Representation Consent</h2>
              <p class="section-desc">Mandatory consent authorization for university dossier processing</p>
            </div>
          </div>

          <div class="consent-box">
            <label class="consent-checkbox-row">
              <input type="checkbox" formControlName="is_consented" class="checkbox-control" />
              <div class="consent-text">
                <strong>I confirm that the student (and/or their legal guardian) has authorized our agency to represent them</strong>
                <p>
                  This authorization grants our agency permission to submit academic dossiers to partner universities, verify documents, receive admission offer letters, and liaise with admissions desks on their behalf.
                </p>
              </div>
            </label>
          </div>
        </div>

        <!-- Form Actions -->
        <div class="form-actions">
          <a routerLink="/agencies/leads" class="btn btn-secondary">Cancel</a>
          <button
            type="submit"
            class="btn btn-primary"
            [disabled]="leadForm.invalid || isSubmitting()"
          >
            @if (isSubmitting()) {
              <span class="spinner"></span>
              <span>Submitting Lead Dossier...</span>
            } @else {
              <app-icon name="check" [size]="18"></app-icon>
              <span>Register Candidate Profile</span>
            }
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .lead-create-page {
      display: flex;
      flex-direction: column;
      gap: 24px;
      max-width: 1040px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      flex-direction: column;
      gap: 6px;

      .breadcrumb {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.82rem;

        .breadcrumb-link {
          color: #2563eb;
          text-decoration: none;
          font-weight: 500;
          &:hover { text-decoration: underline; }
        }
        .breadcrumb-sep { color: #94a3b8; }
        .breadcrumb-current { color: #64748b; }
      }

      .page-title {
        font-size: 1.55rem;
        font-weight: 700;
        color: #0f172a;
        margin: 0;
      }

      .page-subtitle {
        font-size: 0.88rem;
        color: #64748b;
        margin: 0;
      }
    }

    .alert {
      padding: 12px 16px;
      border-radius: 8px;
      font-size: 0.86rem;
      display: flex;
      align-items: center;
      gap: 10px;

      &.alert-danger {
        background-color: #fef2f2;
        color: #b91c1c;
        border: 1px solid #fecaca;
      }
    }

    .card {
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
      padding: 24px;
    }

    .intake-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .form-section {
      display: flex;
      flex-direction: column;
      gap: 20px;

      .section-header {
        display: flex;
        align-items: center;
        gap: 14px;
        border-bottom: 1px solid #f1f5f9;
        padding-bottom: 14px;

        .step-num {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #eff6ff;
          color: #2563eb;
          font-weight: 700;
          font-size: 0.9rem;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #bfdbfe;
        }

        .section-title {
          font-size: 1.08rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 2px;
        }

        .section-desc {
          font-size: 0.82rem;
          color: #64748b;
          margin: 0;
        }
      }
    }

    .form-grid {
      display: grid;
      gap: 16px;

      &.grid-3 {
        grid-template-columns: repeat(3, 1fr);

        @media (max-width: 900px) {
          grid-template-columns: 1fr;
        }
      }
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;

      .form-label {
        font-size: 0.82rem;
        font-weight: 600;
        color: #334155;

        &.required::after {
          content: ' *';
          color: #ef4444;
        }
      }

      .form-control {
        width: 100%;
        padding: 9px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.88rem;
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

        &.uppercase-input {
          text-transform: uppercase;
        }
      }

      .phone-input-row {
        display: flex;
        gap: 8px;

        .country-code-input {
          width: 80px;
        }
        .phone-number-input {
          flex: 1;
        }
      }

      .input-hint {
        font-size: 0.74rem;
        color: #64748b;
      }

      .field-error {
        font-size: 0.74rem;
        color: #ef4444;
      }
    }

    .consent-box {
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 16px;

      .consent-checkbox-row {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        cursor: pointer;

        .checkbox-control {
          width: 18px;
          height: 18px;
          margin-top: 3px;
          cursor: pointer;
        }

        .consent-text {
          display: flex;
          flex-direction: column;
          gap: 4px;

          strong {
            font-size: 0.88rem;
            color: #0f172a;
          }

          p {
            margin: 0;
            font-size: 0.82rem;
            color: #64748b;
            line-height: 1.45;
          }
        }
      }
    }

    .form-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      padding: 16px 0;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 0.88rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: none;
      transition: all 0.15s ease;

      &.btn-primary {
        background: linear-gradient(135deg, #2563eb, #1d4ed8);
        color: #ffffff;
        box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
        &:hover:not(:disabled) { filter: brightness(1.05); }
      }

      &.btn-secondary {
        background: #ffffff;
        color: #334155;
        border: 1px solid #cbd5e1;
        &:hover { background: #f8fafc; }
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
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LeadCreateComponent implements OnInit {
  private readonly leadService = inject(AgencyLeadService);
  private readonly counsellorService = inject(AgencyCounsellorService);
  protected readonly tokenService = inject(AgencyTokenService);
  private readonly router = inject(Router);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly counsellors = signal<CounsellorWorkloadItem[]>([]);

  protected readonly countriesInputControl = new FormControl('Russia, Georgia, Uzbekistan');

  protected readonly leadForm = new FormGroup({
    first_name: new FormControl('', [Validators.required]),
    last_name: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
    country_code: new FormControl('+91'),
    phone: new FormControl('', [Validators.required]),
    date_of_birth: new FormControl(''),
    gender: new FormControl<'male' | 'female' | 'other'>('male'),
    nationality: new FormControl('Indian'),
    passport_number: new FormControl(''),
    assigned_counsellor_id: new FormControl<string | null>(null),

    academic_profile: new FormGroup({
      tenth_percentage: new FormControl<number | null>(null),
      twelfth_pcb_percentage: new FormControl<number | null>(null),
      neet_status: new FormControl<'QUALIFIED' | 'NOT_QUALIFIED' | 'APPEARING' | 'NOT_APPEARED'>('QUALIFIED'),
      neet_score: new FormControl<number | null>(null),
      neet_year: new FormControl<number | null>(2025),
      english_test: new FormGroup({
        test_type: new FormControl(''),
        score: new FormControl<number | null>(null)
      })
    }),

    target_preferences: new FormGroup({
      preferred_intake: new FormControl('September 2026'),
      max_budget_usd: new FormControl<number>(6000)
    }),

    student_consent: new FormGroup({
      is_consented: new FormControl(true, [Validators.requiredTrue]),
      consent_type: new FormControl('AGENCY_REPRESENTATION')
    })
  });

  get f() {
    return this.leadForm.controls;
  }

  ngOnInit(): void {
    if (this.tokenService.isOwnerOrAdmin()) {
      this.counsellorService.listCounsellors().subscribe({
        next: (res) => {
          if (res.data?.counsellors) {
            this.counsellors.set(res.data.counsellors);
          }
        },
        error: () => {}
      });
    }
  }

  onSubmit(): void {
    if (this.leadForm.invalid) {
      this.leadForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const raw = this.leadForm.getRawValue();

    // Parse countries from text input
    const countries = this.countriesInputControl.value
      ? this.countriesInputControl.value
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
      : ['Russia', 'Georgia'];

    const payload = {
      first_name: raw.first_name!.trim(),
      last_name: raw.last_name!.trim(),
      email: raw.email!.trim().toLowerCase(),
      phone: raw.phone!.trim(),
      country_code: raw.country_code?.trim() || '+91',
      date_of_birth: raw.date_of_birth || null,
      gender: raw.gender || 'male',
      nationality: raw.nationality?.trim() || 'Indian',
      passport_number: raw.passport_number?.trim().toUpperCase() || null,
      assigned_counsellor_id: raw.assigned_counsellor_id || undefined,
      academic_profile: {
        tenth_percentage: raw.academic_profile?.tenth_percentage ?? null,
        twelfth_pcb_percentage: raw.academic_profile?.twelfth_pcb_percentage ?? null,
        neet_status: raw.academic_profile?.neet_status || 'QUALIFIED',
        neet_score: raw.academic_profile?.neet_score ?? null,
        neet_year: raw.academic_profile?.neet_year ?? 2025,
        english_test: {
          test_type: raw.academic_profile?.english_test?.test_type?.trim() || null,
          score: raw.academic_profile?.english_test?.score ?? null
        }
      },
      target_preferences: {
        preferred_countries: countries,
        preferred_intake: raw.target_preferences?.preferred_intake || 'September 2026',
        max_budget_usd: Number(raw.target_preferences?.max_budget_usd) || 0
      },
      student_consent: {
        is_consented: Boolean(raw.student_consent?.is_consented),
        consent_type: 'AGENCY_REPRESENTATION'
      }
    };

    this.leadService.registerLead(payload).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        const leadId = res.data?.lead?.lead_id;
        if (leadId) {
          void this.router.navigate(['/agencies/leads', leadId]);
        } else {
          void this.router.navigate(['/agencies/leads']);
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Failed to register student lead. Please verify the information.');
      }
    });
  }
}
