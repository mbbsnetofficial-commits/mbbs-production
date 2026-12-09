import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AgencyLeadService } from '../../../services/agency-lead.service';
import { AgencyApplicationService } from '../../../services/agency-application.service';
import { AgencyTokenService } from '../../../services/agency-token.service';
import {
  AgencyStudentLead,
  CounsellorNote,
  UniversityApplication
} from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-lead-details',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="lead-details-page">
      <!-- Breadcrumb & Top Bar -->
      <div class="page-topbar">
        <div class="breadcrumb">
          <a routerLink="/agencies/leads" class="breadcrumb-link">Student Leads</a>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">{{ lead()?.lead_id || 'Lead Dossier' }}</span>
        </div>

        <div class="topbar-actions">
          <a
            [routerLink]="['/agencies/applications/create']"
            [queryParams]="{ leadId: lead()?.lead_id }"
            class="btn btn-primary"
          >
            <app-icon name="plus" [size]="16"></app-icon>
            <span>Start University Application</span>
          </a>
        </div>
      </div>

      @if (isLoading()) {
        <div class="loading-state card">
          <span class="spinner"></span>
          <span>Loading student candidate dossier...</span>
        </div>
      } @else if (!lead()) {
        <div class="empty-state card">
          <h3>Student Lead Not Found</h3>
          <p>The requested student lead could not be located in your agency caseload.</p>
          <a routerLink="/agencies/leads" class="btn btn-secondary">Return to Leads</a>
        </div>
      } @else {
        <!-- Dossier Hero Header Card -->
        <div class="card hero-card">
          <div class="hero-content">
            <div class="avatar-large">
              {{ initials() }}
            </div>
            <div class="hero-details">
              <div class="title-row">
                <h1 class="student-name">{{ lead()!.first_name }} {{ lead()!.last_name }}</h1>
                <span class="badge" [ngClass]="getStatusBadgeClass(lead()!.lead_status)">
                  {{ formatStatus(lead()!.lead_status) }}
                </span>
                <span class="mono-id">{{ lead()!.lead_id }}</span>
              </div>
              <div class="meta-row">
                <span><app-icon name="authors" [size]="14"></app-icon> {{ lead()!.email }}</span>
                <span><app-icon name="clock" [size]="14"></app-icon> {{ lead()!.country_code }} {{ lead()!.phone }}</span>
                <span><app-icon name="globe" [size]="14"></app-icon> Nationality: {{ lead()!.nationality }}</span>
                @if (lead()!.passport_number) {
                  <span><app-icon name="bookmark" [size]="14"></app-icon> Passport: <strong>{{ lead()!.passport_number }}</strong></span>
                }
              </div>
            </div>
          </div>

          <!-- Quick Badges on Right -->
          <div class="hero-sidebar">
            <div class="eligibility-box">
              <span class="eligibility-label">NEET 2025 Status</span>
              <span
                class="neet-tag"
                [class.neet-qualified]="lead()!.academic_profile.neet_status === 'QUALIFIED'"
                [class.neet-appearing]="lead()!.academic_profile.neet_status === 'APPEARING'"
              >
                {{ lead()!.academic_profile.neet_status || 'NOT_QUALIFIED' }}
                @if (lead()!.academic_profile.neet_score) {
                  • {{ lead()!.academic_profile.neet_score }} Marks
                }
              </span>
            </div>
          </div>
        </div>

        <!-- 3-Column Info Grid -->
        <div class="details-grid">
          <!-- Col 1: Academic Scores & Qualifications -->
          <div class="card detail-panel">
            <div class="panel-header">
              <app-icon name="graduation-cap" [size]="18" class="panel-icon"></app-icon>
              <h3>Academic Scores</h3>
            </div>
            <div class="panel-body">
              <div class="data-item">
                <span class="data-label">10th Grade Aggregate</span>
                <span class="data-value">{{ lead()!.academic_profile.tenth_percentage ?? '—' }}%</span>
              </div>
              <div class="data-item">
                <span class="data-label">12th Grade PCB Aggregate</span>
                <span class="data-value highlight">{{ lead()!.academic_profile.twelfth_pcb_percentage ?? '—' }}%</span>
              </div>
              <div class="data-item">
                <span class="data-label">NEET Year</span>
                <span class="data-value">{{ lead()!.academic_profile.neet_year ?? 2025 }}</span>
              </div>
              <div class="data-item">
                <span class="data-label">English Test Qualification</span>
                <span class="data-value">
                  @if (lead()!.academic_profile.english_test?.test_type) {
                    {{ lead()!.academic_profile.english_test?.test_type }} (Score: {{ lead()!.academic_profile.english_test?.score ?? 'N/A' }})
                  } @else {
                    Not provided / Exempt
                  }
                </span>
              </div>
            </div>
          </div>

          <!-- Col 2: Destination Preferences -->
          <div class="card detail-panel">
            <div class="panel-header">
              <app-icon name="globe" [size]="18" class="panel-icon"></app-icon>
              <h3>Study Preferences</h3>
            </div>
            <div class="panel-body">
              <div class="data-item">
                <span class="data-label">Preferred Countries</span>
                <div class="pill-group">
                  @for (c of lead()!.target_preferences.preferred_countries; track c) {
                    <span class="country-pill">{{ c }}</span>
                  }
                </div>
              </div>
              <div class="data-item">
                <span class="data-label">Target Intake</span>
                <span class="data-value">{{ lead()!.target_preferences.preferred_intake || 'September 2026' }}</span>
              </div>
              <div class="data-item">
                <span class="data-label">Maximum Annual Budget</span>
                <span class="data-value font-mono">
                  \${{ lead()!.target_preferences.max_budget_usd || 0 }} USD / year
                </span>
              </div>
            </div>
          </div>

          <!-- Col 3: Representation Consent -->
          <div class="card detail-panel">
            <div class="panel-header">
              <app-icon name="check" [size]="18" class="panel-icon"></app-icon>
              <h3>Agency Representation</h3>
            </div>
            <div class="panel-body">
              <div class="data-item">
                <span class="data-label">Consent Status</span>
                @if (lead()!.student_consent.is_consented) {
                  <span class="consent-pill consent-active">Active Representation</span>
                } @else {
                  <span class="consent-pill consent-revoked">Consent Revoked</span>
                }
              </div>
              <div class="data-item">
                <span class="data-label">Authorization Type</span>
                <span class="data-value">{{ lead()!.student_consent.consent_type || 'AGENCY_REPRESENTATION' }}</span>
              </div>
              <div class="data-item">
                <span class="data-label">Authorization Timestamp</span>
                <span class="data-value sub">
                  {{ lead()!.student_consent.consented_at ? (lead()!.student_consent.consented_at | date:'medium') : 'Recorded' }}
                </span>
              </div>
              @if (lead()!.student_consent.is_consented) {
                <button type="button" class="btn-revoke" (click)="openRevokeModal()">
                  Revoke Representation Consent
                </button>
              }
            </div>
          </div>
        </div>

        <!-- Lower Section: Applications & Counselling Notes -->
        <div class="lower-grid">
          <!-- Associated Applications Card -->
          <div class="card lower-panel">
            <div class="panel-header-row">
              <div class="panel-title-group">
                <app-icon name="graduation-cap" [size]="18" class="panel-icon"></app-icon>
                <h3>University Applications ({{ applications().length }})</h3>
              </div>
              <a
                [routerLink]="['/agencies/applications/create']"
                [queryParams]="{ leadId: lead()!.lead_id }"
                class="btn-sm btn-primary"
              >
                + New Application
              </a>
            </div>

            <div class="panel-content">
              @if (loadingApps()) {
                <div class="skeleton-row"></div>
              } @else if (applications().length === 0) {
                <div class="empty-substate">
                  <p>No university applications created for this student yet.</p>
                  <a
                    [routerLink]="['/agencies/applications/create']"
                    [queryParams]="{ leadId: lead()!.lead_id }"
                    class="btn-link"
                  >
                    Start university dossier submission →
                  </a>
                </div>
              } @else {
                <div class="table-responsive">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Application</th>
                        <th>University</th>
                        <th>Intake</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (app of applications(); track app.application_id) {
                        <tr>
                          <td><span class="mono-id">{{ app.application_id }}</span></td>
                          <td>
                            <strong>{{ app.university_name }}</strong><br />
                            <small class="text-muted">{{ app.course_name }}</small>
                          </td>
                          <td>{{ app.intake }}</td>
                          <td>
                            <span class="badge" [ngClass]="getStatusBadgeClass(app.status)">
                              {{ formatStatus(app.status) }}
                            </span>
                          </td>
                          <td>
                            <a [routerLink]="['/agencies/applications', app.application_id]" class="table-link">
                              View Dossier →
                            </a>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>

          <!-- Counselling Session Notes Card -->
          <div class="card lower-panel">
            <div class="panel-header-row">
              <div class="panel-title-group">
                <app-icon name="chat" [size]="18" class="panel-icon"></app-icon>
                <h3>Counselling Notes ({{ notes().length }})</h3>
              </div>
            </div>

            <div class="panel-content">
              <!-- Add Note Form -->
              <form [formGroup]="noteForm" (ngSubmit)="submitNote()" class="note-composer">
                <textarea
                  formControlName="note"
                  class="note-textarea"
                  rows="3"
                  placeholder="Record counselling discussion notes, document status updates, or student questions..."
                ></textarea>
                <div class="composer-footer">
                  <button
                    type="submit"
                    class="btn btn-primary btn-sm"
                    [disabled]="noteForm.invalid || isSubmittingNote()"
                  >
                    {{ isSubmittingNote() ? 'Saving...' : 'Add Note' }}
                  </button>
                </div>
              </form>

              <!-- Notes Timeline -->
              <div class="notes-timeline">
                @for (note of notes(); track note._id || note.created_at) {
                  <div class="timeline-item">
                    <div class="timeline-marker"></div>
                    <div class="timeline-body">
                      <div class="timeline-header">
                        <strong>{{ note.author_name }}</strong>
                        <span>{{ note.created_at | date:'medium' }}</span>
                      </div>
                      <p class="timeline-text">{{ note.note }}</p>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Revoke Consent Modal -->
      @if (revokeModalOpen()) {
        <div class="modal-backdrop" (click)="closeRevokeModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Revoke Representation Consent</h3>
              <button class="modal-close-btn" type="button" (click)="closeRevokeModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <div class="modal-body">
              <p>
                Revoking representation consent prevents further university dossier submissions for this student until re-authorized.
              </p>
              <div class="form-group">
                <label class="form-label">Revocation Reason</label>
                <input
                  type="text"
                  [formControl]="revokeReasonControl"
                  class="form-control"
                  placeholder="Student requested representation withdrawal"
                />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" (click)="closeRevokeModal()">Cancel</button>
              <button
                type="button"
                class="btn btn-danger"
                [disabled]="isRevoking()"
                (click)="confirmRevokeConsent()"
              >
                {{ isRevoking() ? 'Revoking...' : 'Confirm Revocation' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .lead-details-page {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;

      .breadcrumb {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.84rem;

        .breadcrumb-link {
          color: #2563eb;
          text-decoration: none;
          font-weight: 500;
          &:hover { text-decoration: underline; }
        }
        .breadcrumb-sep { color: #94a3b8; }
        .breadcrumb-current { color: #64748b; font-family: monospace; }
      }
    }

    .card {
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
    }

    .hero-card {
      padding: 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      flex-wrap: wrap;

      .hero-content {
        display: flex;
        align-items: center;
        gap: 20px;

        .avatar-large {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3b82f6, #1d4ed8);
          color: #ffffff;
          font-size: 1.4rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 6px 16px rgba(37, 99, 235, 0.25);
        }

        .hero-details {
          display: flex;
          flex-direction: column;
          gap: 6px;

          .title-row {
            display: flex;
            align-items: center;
            gap: 12px;
            flex-wrap: wrap;

            .student-name {
              font-size: 1.55rem;
              font-weight: 700;
              color: #0f172a;
              margin: 0;
            }

            .mono-id {
              font-family: monospace;
              font-size: 0.8rem;
              background: #f1f5f9;
              padding: 2px 8px;
              border-radius: 4px;
              color: #475569;
            }
          }

          .meta-row {
            display: flex;
            align-items: center;
            gap: 16px;
            font-size: 0.82rem;
            color: #64748b;
            flex-wrap: wrap;

            span {
              display: inline-flex;
              align-items: center;
              gap: 4px;
            }
          }
        }
      }

      .hero-sidebar {
        .eligibility-box {
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          gap: 4px;

          .eligibility-label {
            font-size: 0.72rem;
            font-weight: 600;
            text-transform: uppercase;
            color: #64748b;
            letter-spacing: 0.04em;
          }

          .neet-tag {
            font-size: 0.82rem;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 6px;
            background-color: #f1f5f9;
            color: #475569;

            &.neet-qualified {
              background-color: #ecfdf5;
              color: #059669;
            }
            &.neet-appearing {
              background-color: #eff6ff;
              color: #2563eb;
            }
          }
        }
      }
    }

    .details-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 18px;

      @media (max-width: 992px) {
        grid-template-columns: 1fr;
      }
    }

    .detail-panel {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;

      .panel-header {
        display: flex;
        align-items: center;
        gap: 8px;
        border-bottom: 1px solid #f1f5f9;
        padding-bottom: 10px;

        .panel-icon {
          color: #2563eb;
        }

        h3 {
          font-size: 0.95rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0;
        }
      }

      .panel-body {
        display: flex;
        flex-direction: column;
        gap: 12px;

        .data-item {
          display: flex;
          flex-direction: column;
          gap: 2px;

          .data-label {
            font-size: 0.76rem;
            font-weight: 600;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.02em;
          }

          .data-value {
            font-size: 0.9rem;
            font-weight: 600;
            color: #0f172a;

            &.highlight {
              color: #059669;
            }
            &.sub {
              font-size: 0.82rem;
              color: #475569;
              font-weight: normal;
            }
          }

          .pill-group {
            display: flex;
            flex-wrap: wrap;
            gap: 4px;
            margin-top: 4px;

            .country-pill {
              font-size: 0.76rem;
              background-color: #f1f5f9;
              color: #334155;
              padding: 3px 8px;
              border-radius: 4px;
              font-weight: 500;
            }
          }
        }

        .btn-revoke {
          margin-top: 6px;
          background: transparent;
          border: 1px solid #fecaca;
          color: #dc2626;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
          &:hover {
            background-color: #fef2f2;
          }
        }
      }
    }

    .lower-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;

      @media (max-width: 992px) {
        grid-template-columns: 1fr;
      }
    }

    .lower-panel {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;

      .panel-header-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #f1f5f9;
        padding-bottom: 12px;

        .panel-title-group {
          display: flex;
          align-items: center;
          gap: 8px;

          .panel-icon { color: #2563eb; }
          h3 { font-size: 0.98rem; font-weight: 700; color: #0f172a; margin: 0; }
        }
      }

      .panel-content {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
    }

    .note-composer {
      display: flex;
      flex-direction: column;
      gap: 8px;

      .note-textarea {
        width: 100%;
        padding: 10px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.86rem;
        box-sizing: border-box;
        resize: vertical;
        font-family: inherit;

        &:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
        }
      }

      .composer-footer {
        display: flex;
        justify-content: flex-end;
      }
    }

    .notes-timeline {
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-height: 320px;
      overflow-y: auto;
      padding-right: 4px;

      .timeline-item {
        display: flex;
        gap: 10px;
        position: relative;

        .timeline-marker {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #2563eb;
          margin-top: 6px;
          flex-shrink: 0;
        }

        .timeline-body {
          flex: 1;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 8px 12px;

          .timeline-header {
            display: flex;
            justify-content: space-between;
            font-size: 0.74rem;
            color: #64748b;
            margin-bottom: 4px;
            strong { color: #0f172a; }
          }

          .timeline-text {
            margin: 0;
            font-size: 0.84rem;
            color: #334155;
            line-height: 1.4;
          }
        }
      }
    }

    .table-responsive { width: 100%; overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
      th {
        padding: 8px 10px;
        background: #f8fafc;
        color: #64748b;
        font-size: 0.74rem;
        text-transform: uppercase;
        border-bottom: 1px solid #e2e8f0;
      }
      td {
        padding: 10px 10px;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: middle;
      }
    }

    .table-link {
      font-size: 0.78rem;
      color: #2563eb;
      text-decoration: none;
      font-weight: 600;
      &:hover { text-decoration: underline; }
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      border: none;

      &.btn-primary {
        background: #2563eb;
        color: #ffffff;
        &:hover { background: #1d4ed8; }
      }
      &.btn-secondary {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #334155;
        &:hover { background: #f8fafc; }
      }
      &.btn-danger {
        background: #dc2626;
        color: #ffffff;
        &:hover { background: #b91c1c; }
      }
      &.btn-sm {
        padding: 6px 10px;
        font-size: 0.78rem;
      }
    }

    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 9999px;
      font-size: 0.72rem;
      font-weight: 600;

      &.badge-success { background: #ecfdf5; color: #059669; }
      &.badge-primary { background: #eff6ff; color: #2563eb; }
      &.badge-warning { background: #fffbeb; color: #d97706; }
      &.badge-danger { background: #fef2f2; color: #dc2626; }
      &.badge-neutral { background: #f1f5f9; color: #475569; }
    }

    .consent-pill {
      font-size: 0.74rem;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 9999px;
      display: inline-block;
      &.consent-active { background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; }
      &.consent-revoked { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
    }

    .empty-substate {
      padding: 24px;
      text-align: center;
      color: #64748b;
      font-size: 0.85rem;
      .btn-link {
        color: #2563eb;
        font-weight: 600;
        text-decoration: none;
        &:hover { text-decoration: underline; }
      }
    }

    .loading-state, .empty-state {
      padding: 60px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      color: #64748b;
    }

    .spinner {
      width: 24px;
      height: 24px;
      border: 3px solid #e2e8f0;
      border-top-color: #2563eb;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.5);
      z-index: 60;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .modal-card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
      overflow: hidden;

      .modal-header {
        padding: 16px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #f1f5f9;
        h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }
        .modal-close-btn { background: transparent; border: none; cursor: pointer; color: #94a3b8; }
      }
      .modal-body {
        padding: 16px 20px;
        p { margin: 0 0 12px; font-size: 0.85rem; color: #475569; }
        .form-group {
          display: flex; flex-direction: column; gap: 4px;
          .form-label { font-size: 0.8rem; font-weight: 600; color: #334155; }
          .form-control { width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; }
        }
      }
      .modal-actions {
        padding: 14px 20px;
        background: #f8fafc;
        border-top: 1px solid #f1f5f9;
        display: flex;
        justify-content: flex-end;
        gap: 10px;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LeadDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly leadService = inject(AgencyLeadService);
  private readonly appService = inject(AgencyApplicationService);

  protected readonly lead = signal<AgencyStudentLead | null>(null);
  protected readonly applications = signal<UniversityApplication[]>([]);
  protected readonly notes = signal<CounsellorNote[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadingApps = signal(true);

  // Note composer
  protected readonly isSubmittingNote = signal(false);
  protected readonly noteForm = new FormGroup({
    note: new FormControl('', [Validators.required])
  });

  // Revoke modal
  protected readonly revokeModalOpen = signal(false);
  protected readonly isRevoking = signal(false);
  protected readonly revokeReasonControl = new FormControl('');

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const leadId = params['leadId'];
      if (leadId) {
        this.loadLead(leadId);
        this.loadApplications(leadId);
      }
    });
  }

  loadLead(leadId: string): void {
    this.isLoading.set(true);
    this.leadService.getLeadById(leadId).subscribe({
      next: (res) => {
        if (res.data?.lead) {
          this.lead.set(res.data.lead);
          this.notes.set(res.data.lead.counsellor_notes || []);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  loadApplications(leadId: string): void {
    this.loadingApps.set(true);
    this.appService.listApplications({ student_lead_id: leadId }).subscribe({
      next: (res) => {
        if (res.data?.applications) {
          this.applications.set(res.data.applications);
        }
        this.loadingApps.set(false);
      },
      error: () => {
        this.loadingApps.set(false);
      }
    });
  }

  submitNote(): void {
    if (this.noteForm.invalid || !this.lead()) return;

    this.isSubmittingNote.set(true);
    const noteText = this.noteForm.controls.note.value!.trim();

    this.leadService.addCounsellorNote(this.lead()!.lead_id, noteText).subscribe({
      next: (res) => {
        this.isSubmittingNote.set(false);
        this.noteForm.reset();
        if (res.data?.notes) {
          this.notes.set(res.data.notes);
        }
      },
      error: () => {
        this.isSubmittingNote.set(false);
      }
    });
  }

  openRevokeModal(): void {
    this.revokeModalOpen.set(true);
    this.revokeReasonControl.setValue('');
  }

  closeRevokeModal(): void {
    this.revokeModalOpen.set(false);
  }

  confirmRevokeConsent(): void {
    if (!this.lead()) return;

    this.isRevoking.set(true);
    const reason = this.revokeReasonControl.value?.trim() || undefined;

    this.leadService.revokeConsent(this.lead()!.lead_id, { reason }).subscribe({
      next: (res) => {
        this.isRevoking.set(false);
        this.closeRevokeModal();
        if (res.data?.lead) {
          this.lead.set(res.data.lead);
          this.notes.set(res.data.lead.counsellor_notes || []);
        }
      },
      error: () => {
        this.isRevoking.set(false);
      }
    });
  }

  initials(): string {
    const l = this.lead();
    if (!l) return 'ST';
    return `${l.first_name[0] || ''}${l.last_name[0] || ''}`.toUpperCase();
  }

  getStatusBadgeClass(status?: string): string {
    switch (status) {
      case 'admitted':
      case 'admission_confirmed':
        return 'badge-success';
      case 'application_submitted':
      case 'submitted':
      case 'shortlisted':
        return 'badge-primary';
      case 'counseling':
      case 'documents_pending':
        return 'badge-warning';
      case 'inactive':
      case 'rejected':
        return 'badge-danger';
      default:
        return 'badge-neutral';
    }
  }

  formatStatus(status?: string): string {
    if (!status) return 'NEW';
    return status.replace(/_/g, ' ').toUpperCase();
  }
}
