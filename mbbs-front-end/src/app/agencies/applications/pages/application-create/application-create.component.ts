import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AgencyApplicationService } from '../../../services/agency-application.service';
import { AgencyLeadService } from '../../../services/agency-lead.service';
import { AgencyStudentLead } from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

interface UniversityOption {
  id: string;
  name: string;
  country: string;
  annualFee: number;
}

const PRESET_UNIVERSITIES: UniversityOption[] = [
  { id: 'UNI_TSMU_GE', name: 'Tbilisi State Medical University', country: 'Georgia', annualFee: 8000 },
  { id: 'UNI_NSMU_RU', name: 'Northern State Medical University', country: 'Russia', annualFee: 5500 },
  { id: 'UNI_SECH_RU', name: 'Sechenov First Moscow State Medical University', country: 'Russia', annualFee: 9500 },
  { id: 'UNI_SSMU_UZ', name: 'Samarkand State Medical University', country: 'Uzbekistan', annualFee: 4200 },
  { id: 'UNI_KAZ_KZ', name: 'Kazakh National Medical University', country: 'Kazakhstan', annualFee: 4800 },
  { id: 'UNI_UCL_UK', name: 'University College London Medical School', country: 'United Kingdom', annualFee: 45000 }
];

@Component({
  selector: 'app-application-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="app-create-page">
      <!-- Breadcrumb & Header -->
      <div class="page-header">
        <div class="breadcrumb">
          <a routerLink="/agencies/applications" class="breadcrumb-link">Applications</a>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">Create Application Dossier</span>
        </div>
        <h1 class="page-title">University Application Dossier</h1>
        <p class="page-subtitle">Select candidate lead, target university, and program intake to initialize the admission document checklist.</p>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger">
          <app-icon name="close" [size]="18"></app-icon>
          <span>{{ errorMessage() }}</span>
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-container">
        <!-- 1. Student Candidate Selection -->
        <div class="card form-section">
          <div class="section-header">
            <div class="step-num">1</div>
            <div>
              <h2 class="section-title">Select Student Candidate</h2>
              <p class="section-desc">Choose a registered student lead with active representation consent</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label required">Student Lead ID</label>
            @if (leads().length > 0) {
              <select
                formControlName="student_lead_id"
                class="form-control"
                (change)="onStudentSelect($event)"
                [class.is-invalid]="f.student_lead_id.touched && f.student_lead_id.invalid"
              >
                <option value="">Select Candidate Dossier</option>
                @for (l of leads(); track l.lead_id) {
                  <option [value]="l.lead_id">
                    {{ l.first_name }} {{ l.last_name }} ({{ l.lead_id }}) — NEET: {{ l.academic_profile.neet_status || 'N/A' }}
                  </option>
                }
              </select>
            } @else {
              <input
                type="text"
                formControlName="student_lead_id"
                class="form-control"
                placeholder="Enter Student Lead ID (e.g. LED_...)"
                [class.is-invalid]="f.student_lead_id.touched && f.student_lead_id.invalid"
              />
            }
            @if (f.student_lead_id.touched && f.student_lead_id.errors?.['required']) {
              <span class="field-error">Student candidate selection is required</span>
            }
          </div>

          @if (selectedStudent()) {
            <div class="student-preview-card">
              <div class="student-info">
                <strong>{{ selectedStudent()!.first_name }} {{ selectedStudent()!.last_name }}</strong>
                <span>{{ selectedStudent()!.email }} • {{ selectedStudent()!.phone }}</span>
                <span class="neet-info">
                  12th PCB: {{ selectedStudent()!.academic_profile.twelfth_pcb_percentage ?? '—' }}% |
                  NEET: {{ selectedStudent()!.academic_profile.neet_status }} ({{ selectedStudent()!.academic_profile.neet_score ?? '—' }})
                </span>
              </div>
              <div class="consent-status">
                @if (selectedStudent()!.student_consent.is_consented) {
                  <span class="consent-badge ok">✓ Representation Authorized</span>
                } @else {
                  <span class="consent-badge warn">⚠ Consent Revoked / Missing</span>
                }
              </div>
            </div>
          }
        </div>

        <!-- 2. Target University & Program -->
        <div class="card form-section">
          <div class="section-header">
            <div class="step-num">2</div>
            <div>
              <h2 class="section-title">University & Program Details</h2>
              <p class="section-desc">Target medical institution, country jurisdiction, and course specification</p>
            </div>
          </div>

          <div class="form-grid grid-2">
            <div class="form-group">
              <label class="form-label required">Target University</label>
              <select
                class="form-control"
                (change)="onUniversitySelect($event)"
                [class.is-invalid]="f.university_name.touched && f.university_name.invalid"
              >
                <option value="">Select Partner University</option>
                @for (u of presetUniversities; track u.id) {
                  <option [value]="u.id">{{ u.name }} ({{ u.country }})</option>
                }
                <option value="CUSTOM">+ Other Institution (Manual Entry)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label required">University Name</label>
              <input
                type="text"
                formControlName="university_name"
                class="form-control"
                placeholder="Institution Name"
                [class.is-invalid]="f.university_name.touched && f.university_name.invalid"
              />
              @if (f.university_name.touched && f.university_name.errors?.['required']) {
                <span class="field-error">University name is required</span>
              }
            </div>
          </div>

          <div class="form-grid grid-3">
            <div class="form-group">
              <label class="form-label required">Country</label>
              <input type="text" formControlName="country" class="form-control" placeholder="e.g. Georgia" />
            </div>

            <div class="form-group">
              <label class="form-label required">Course / Degree Name</label>
              <input
                type="text"
                formControlName="course_name"
                class="form-control"
                placeholder="MBBS / General Medicine (MD)"
              />
            </div>

            <div class="form-group">
              <label class="form-label required">Intake Term</label>
              <select formControlName="intake" class="form-control">
                <option value="September 2026">September 2026</option>
                <option value="February 2026">February 2026</option>
                <option value="October 2026">October 2026</option>
                <option value="March 2027">March 2027</option>
              </select>
            </div>
          </div>
        </div>

        <!-- 3. Financials & Fees -->
        <div class="card form-section" formGroupName="financials">
          <div class="section-header">
            <div class="step-num">3</div>
            <div>
              <h2 class="section-title">Tuition & Financial Outline</h2>
              <p class="section-desc">Expected tuition fee and application processing charges</p>
            </div>
          </div>

          <div class="form-grid grid-2">
            <div class="form-group">
              <label class="form-label">Annual Tuition Fee (USD)</label>
              <input
                type="number"
                formControlName="annual_tuition_fee_usd"
                class="form-control"
                placeholder="6000"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Application Fee (USD)</label>
              <input
                type="number"
                formControlName="application_fee_usd"
                class="form-control"
                placeholder="150"
              />
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="form-actions">
          <a routerLink="/agencies/applications" class="btn btn-secondary">Cancel</a>
          <button
            type="submit"
            class="btn btn-primary"
            [disabled]="form.invalid || isSubmitting()"
          >
            @if (isSubmitting()) {
              <span class="spinner"></span>
              <span>Initializing Dossier...</span>
            } @else {
              <app-icon name="sparkles" [size]="18"></app-icon>
              <span>Create Application Dossier</span>
            }
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .app-create-page {
      display: flex;
      flex-direction: column;
      gap: 24px;
      max-width: 980px;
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

    .card {
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
      padding: 24px;
    }

    .form-container {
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

      &.grid-2 { grid-template-columns: 1fr 1fr; @media (max-width: 768px) { grid-template-columns: 1fr; } }
      &.grid-3 { grid-template-columns: repeat(3, 1fr); @media (max-width: 900px) { grid-template-columns: 1fr; } }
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
      }

      .field-error {
        font-size: 0.74rem;
        color: #ef4444;
      }
    }

    .student-preview-card {
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;

      .student-info {
        display: flex;
        flex-direction: column;
        gap: 2px;

        strong { font-size: 0.92rem; color: #0f172a; }
        span { font-size: 0.8rem; color: #64748b; }
        .neet-info { font-size: 0.76rem; color: #2563eb; font-weight: 500; }
      }

      .consent-badge {
        font-size: 0.74rem;
        font-weight: 600;
        padding: 4px 10px;
        border-radius: 9999px;

        &.ok { background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; }
        &.warn { background: #fffbeb; color: #d97706; border: 1px solid #fde68a; }
      }
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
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

      &:disabled { opacity: 0.6; cursor: not-allowed; }

      .spinner {
        width: 16px;
        height: 16px;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-top-color: #ffffff;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
    }

    @keyframes spin { to { transform: rotate(360deg); } }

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
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ApplicationCreateComponent implements OnInit {
  private readonly appService = inject(AgencyApplicationService);
  private readonly leadService = inject(AgencyLeadService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly presetUniversities = PRESET_UNIVERSITIES;
  protected readonly leads = signal<AgencyStudentLead[]>([]);
  protected readonly selectedStudent = signal<AgencyStudentLead | null>(null);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = new FormGroup({
    student_lead_id: new FormControl('', [Validators.required]),
    university_id: new FormControl('UNI_TSMU_GE', [Validators.required]),
    university_name: new FormControl('Tbilisi State Medical University', [Validators.required]),
    country: new FormControl('Georgia', [Validators.required]),
    course_name: new FormControl('MBBS / General Medicine (MD)', [Validators.required]),
    degree_type: new FormControl('MBBS'),
    intake: new FormControl('September 2026', [Validators.required]),
    financials: new FormGroup({
      annual_tuition_fee_usd: new FormControl<number>(8000),
      application_fee_usd: new FormControl<number>(150)
    })
  });

  get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    // 1. Fetch available leads
    this.leadService.listLeads({ limit: 50 }).subscribe({
      next: (res) => {
        if (res.data?.leads) {
          this.leads.set(res.data.leads);
        }
        // Check queryParams for pre-selected leadId
        const leadId = this.route.snapshot.queryParams['leadId'];
        if (leadId) {
          this.form.patchValue({ student_lead_id: leadId });
          const target = this.leads().find((l) => l.lead_id === leadId);
          if (target) {
            this.selectedStudent.set(target);
          } else {
            // fetch single lead
            this.leadService.getLeadById(leadId).subscribe({
              next: (singleRes) => {
                if (singleRes.data?.lead) {
                  this.selectedStudent.set(singleRes.data.lead);
                }
              }
            });
          }
        }
      }
    });
  }

  onStudentSelect(event: Event): void {
    const leadId = (event.target as HTMLSelectElement).value;
    const target = this.leads().find((l) => l.lead_id === leadId) || null;
    this.selectedStudent.set(target);
  }

  onUniversitySelect(event: Event): void {
    const uniId = (event.target as HTMLSelectElement).value;
    if (uniId === 'CUSTOM') {
      this.form.patchValue({
        university_id: 'UNI_CUSTOM',
        university_name: '',
        country: '',
        financials: { annual_tuition_fee_usd: 5000, application_fee_usd: 150 }
      });
      return;
    }

    const preset = this.presetUniversities.find((u) => u.id === uniId);
    if (preset) {
      this.form.patchValue({
        university_id: preset.id,
        university_name: preset.name,
        country: preset.country,
        financials: {
          annual_tuition_fee_usd: preset.annualFee,
          application_fee_usd: 150
        }
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const val = this.form.getRawValue();

    const payload = {
      student_lead_id: val.student_lead_id!.trim(),
      university_id: val.university_id!.trim(),
      university_name: val.university_name!.trim(),
      country: val.country?.trim() || 'International',
      course_name: val.course_name?.trim() || 'MBBS / General Medicine (MD)',
      degree_type: val.degree_type || 'MBBS',
      intake: val.intake!.trim(),
      financials: {
        annual_tuition_fee_usd: Number(val.financials?.annual_tuition_fee_usd) || 0,
        application_fee_usd: Number(val.financials?.application_fee_usd) || 0,
        deposit_paid_usd: 0
      }
    };

    this.appService.createApplication(payload).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        const appId = res.data?.application?.application_id;
        if (appId) {
          void this.router.navigate(['/agencies/applications', appId]);
        } else {
          void this.router.navigate(['/agencies/applications']);
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Failed to create university application.');
      }
    });
  }
}
