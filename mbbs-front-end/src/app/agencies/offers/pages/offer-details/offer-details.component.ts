import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AgencyOfferService } from '../../../services/agency-offer.service';
import { ApplicationOffer, OfferCondition, OfferStatus } from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-offer-details',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="offer-details-page">
      <!-- Breadcrumb & Top Bar -->
      <div class="page-topbar">
        <div class="breadcrumb">
          <a routerLink="/agencies/offers" class="breadcrumb-link">Offers & Admissions</a>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">{{ offer()?.offer_id || 'Offer Details' }}</span>
        </div>

        <div class="topbar-actions">
          @if (offer()?.status === 'issued') {
            <button type="button" class="btn btn-secondary" (click)="openRejectModal()">
              <span>Reject Offer</span>
            </button>
            <button type="button" class="btn btn-primary" (click)="openAcceptModal()">
              <app-icon name="check" [size]="16"></app-icon>
              <span>Accept Offer Letter</span>
            </button>
          } @else if (offer()?.status === 'accepted' && !offer()?.financials?.deposit_paid) {
            <button type="button" class="btn btn-primary" (click)="openDepositModal()">
              <app-icon name="sparkles" [size]="16"></app-icon>
              <span>Record Seat Deposit</span>
            </button>
          } @else if (offer()?.status === 'accepted' && offer()?.financials?.deposit_paid) {
            <button type="button" class="btn btn-success" (click)="confirmFinalAdmission()">
              <app-icon name="check" [size]="16"></app-icon>
              <span>Confirm Final University Admission</span>
            </button>
          }
        </div>
      </div>

      @if (isLoading()) {
        <div class="loading-state card">
          <span class="spinner"></span>
          <span>Loading admission offer details...</span>
        </div>
      } @else if (!offer()) {
        <div class="empty-state card">
          <h3>Admission Offer Not Found</h3>
          <p>The requested offer could not be located.</p>
          <a routerLink="/agencies/offers" class="btn btn-secondary">Back to Offers</a>
        </div>
      } @else {
        <!-- Offer Hero Header Card -->
        <div class="card hero-card">
          <div class="hero-content">
            <div class="hero-avatar">
              <app-icon name="sparkles" [size]="28"></app-icon>
            </div>
            <div class="hero-details">
              <div class="title-row">
                <h1 class="uni-name">{{ offer()!.university_name }}</h1>
                <span class="badge" [ngClass]="getStatusBadgeClass(offer()!.status)">
                  {{ offer()!.status.toUpperCase() }}
                </span>
                <span class="mono-id">{{ offer()!.offer_id }}</span>
              </div>
              <div class="meta-row">
                <span>{{ offer()!.course_name }} ({{ offer()!.degree_type }})</span>
                <span>•</span>
                <span>Intake: <strong>{{ offer()!.intake }}</strong></span>
                <span>•</span>
                <span>Candidate Lead:
                  <a [routerLink]="['/agencies/leads', offer()!.student_lead_id]" class="lead-link">
                    {{ offer()!.student_lead_id }}
                  </a>
                </span>
                <span>•</span>
                <span>Application:
                  <a [routerLink]="['/agencies/applications', offer()!.application_id]" class="lead-link">
                    {{ offer()!.application_id }}
                  </a>
                </span>
              </div>
            </div>
          </div>

          <div class="hero-sidebar">
            <div class="offer-type-box">
              <span class="type-title">Offer Classification</span>
              <span
                class="type-pill"
                [class.unconditional]="offer()!.offer_type === 'unconditional'"
              >
                {{ offer()!.offer_type.toUpperCase() }} ADMISSION OFFER
              </span>
            </div>
          </div>
        </div>

        <!-- 3-Column Offer Breakdown Grid -->
        <div class="offer-grid">
          <!-- Col 1: Offer Letter Document -->
          <div class="card detail-panel">
            <div class="panel-header">
              <app-icon name="bookmark" [size]="18" class="panel-icon"></app-icon>
              <h3>Offer Letter File</h3>
            </div>
            <div class="panel-body">
              <div class="letter-card">
                <app-icon name="bookmark" [size]="32" class="letter-icon"></app-icon>
                <div class="letter-meta">
                  <strong>{{ offer()!.offer_letter.file_name || 'Official_Admission_Offer.pdf' }}</strong>
                  <span>Issued: {{ offer()!.offer_letter.issued_date | date:'mediumDate' }}</span>
                </div>
                <a [href]="offer()!.offer_letter.file_url" target="_blank" class="btn btn-sm btn-primary">
                  Download Letter ↗
                </a>
              </div>

              <div class="expiry-notice" [class.urgent]="daysUntilExpiry() <= 3">
                <app-icon name="clock" [size]="16"></app-icon>
                <span>
                  Offer Expiration: <strong>{{ offer()!.offer_letter.expiry_date | date:'mediumDate' }}</strong>
                  ({{ daysUntilExpiry() }} days remaining)
                </span>
              </div>

              @if (offer()!.student_acceptance.signed_offer_url) {
                <div class="signed-letter-box">
                  <strong>Signed Acceptance Document:</strong>
                  <a [href]="offer()!.student_acceptance.signed_offer_url" target="_blank" class="btn-link">
                    View Uploaded Signed Letter ↗
                  </a>
                </div>
              }
            </div>
          </div>

          <!-- Col 2: Financials & Fees -->
          <div class="card detail-panel">
            <div class="panel-header">
              <app-icon name="dashboard" [size]="18" class="panel-icon"></app-icon>
              <h3>Financial Terms</h3>
            </div>
            <div class="panel-body">
              <div class="data-row">
                <span class="data-label">Annual Tuition Fee</span>
                <span class="data-val bold">
                  \${{ offer()!.financials.annual_tuition_fee || 0 }} {{ offer()!.financials.tuition_fee_currency || 'USD' }}
                </span>
              </div>
              <div class="data-row">
                <span class="data-label">Total Course Fee</span>
                <span class="data-val">
                  \${{ offer()!.financials.total_course_fee || 0 }} {{ offer()!.financials.tuition_fee_currency || 'USD' }}
                </span>
              </div>
              <div class="data-row">
                <span class="data-label">Seat Deposit Required</span>
                <span class="data-val">
                  {{ offer()!.financials.deposit_required ? 'YES' : 'NO' }}
                  @if (offer()!.financials.deposit_amount) {
                    (\${{ offer()!.financials.deposit_amount }} {{ offer()!.financials.deposit_currency }})
                  }
                </span>
              </div>
              <div class="data-row">
                <span class="data-label">Deposit Payment Status</span>
                @if (offer()!.financials.deposit_paid) {
                  <span class="pay-badge paid">
                    ✓ Paid on {{ offer()!.financials.deposit_paid_at | date:'mediumDate' }}
                  </span>
                } @else {
                  <span class="pay-badge unpaid">Pending Seat Deposit</span>
                }
              </div>
              @if (offer()!.financials.scholarship_granted) {
                <div class="scholarship-box">
                  <strong>Scholarship Awarded:</strong> \${{ offer()!.financials.scholarship_amount }} USD
                </div>
              }
            </div>
          </div>

          <!-- Col 3: Student Acceptance Status -->
          <div class="card detail-panel">
            <div class="panel-header">
              <app-icon name="check" [size]="18" class="panel-icon"></app-icon>
              <h3>Acceptance Milestone</h3>
            </div>
            <div class="panel-body">
              <div class="data-row">
                <span class="data-label">Decision Status</span>
                <span class="data-val bold">
                  {{ offer()!.student_acceptance.status ? offer()!.student_acceptance.status.toUpperCase() : 'PENDING' }}
                </span>
              </div>
              @if (offer()!.student_acceptance.accepted_at) {
                <div class="data-row">
                  <span class="data-label">Accepted On</span>
                  <span class="data-val">
                    {{ offer()!.student_acceptance.accepted_at | date:'medium' }}
                  </span>
                </div>
              }
              @if (offer()!.student_acceptance.actioned_by_name) {
                <div class="data-row">
                  <span class="data-label">Actioned By</span>
                  <span class="data-val">{{ offer()!.student_acceptance.actioned_by_name }}</span>
                </div>
              }
              @if (offer()!.student_acceptance.rejection_reason) {
                <div class="rejection-box">
                  <strong>Rejection Reason:</strong>
                  <p>{{ offer()!.student_acceptance.rejection_reason }}</p>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Conditions Checklist (for Conditional Offers) -->
        <div class="card panel-card">
          <div class="panel-header-row">
            <div class="panel-title-group">
              <app-icon name="bookmark" [size]="18" class="panel-icon"></app-icon>
              <h3>Offer Conditions Checklist ({{ offer()!.conditions.length }})</h3>
            </div>
          </div>

          <div class="panel-body">
            @if (offer()!.conditions.length === 0) {
              <div class="empty-substate">
                <p>This is an unconditional offer letter. No additional academic prerequisites are pending.</p>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Condition Requirement</th>
                      <th>Condition ID</th>
                      <th>Fulfillment Status</th>
                      <th>Proof Document</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (cond of offer()!.conditions; track cond.condition_id) {
                      <tr>
                        <td>
                          <strong>{{ cond.condition_text }}</strong>
                        </td>
                        <td>
                          <span class="mono-id">{{ cond.condition_id }}</span>
                        </td>
                        <td>
                          @if (cond.is_met) {
                            <span class="cond-pill cond-met">✓ Condition Met</span>
                          } @else {
                            <span class="cond-pill cond-unmet">Pending Fulfillment</span>
                          }
                        </td>
                        <td>
                          @if (cond.proof_url) {
                            <a [href]="cond.proof_url" target="_blank" class="btn-link">
                              View Proof Document ↗
                            </a>
                          } @else {
                            <span class="text-muted">No proof submitted</span>
                          }
                        </td>
                        <td>
                          <button
                            type="button"
                            class="btn btn-sm btn-secondary"
                            (click)="openConditionModal(cond)"
                          >
                            Update Condition Proof
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>
      }

      <!-- Accept Offer Modal -->
      @if (acceptModalOpen()) {
        <div class="modal-backdrop" (click)="closeAcceptModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Accept Admission Offer Letter</h3>
              <button class="modal-close-btn" type="button" (click)="closeAcceptModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <form [formGroup]="acceptForm" (ngSubmit)="confirmAcceptOffer()" class="modal-form">
              <div class="form-group">
                <label class="form-label required">Signed Offer Letter URL</label>
                <input
                  type="url"
                  formControlName="signed_offer_url"
                  class="form-control"
                  placeholder="https://storage.mbbs.net/signed-letters/..."
                />
              </div>
              <div class="form-group">
                <label class="form-label">Acceptance Remarks (Optional)</label>
                <input
                  type="text"
                  formControlName="remarks"
                  class="form-control"
                  placeholder="Candidate counter-signed the admission offer"
                />
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" (click)="closeAcceptModal()">Cancel</button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="acceptForm.invalid || isActioning()"
                >
                  {{ isActioning() ? 'Submitting...' : 'Confirm Acceptance' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Record Deposit Modal -->
      @if (depositModalOpen()) {
        <div class="modal-backdrop" (click)="closeDepositModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Record Seat Confirmation Deposit</h3>
              <button class="modal-close-btn" type="button" (click)="closeDepositModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <form [formGroup]="depositForm" (ngSubmit)="confirmRecordDeposit()" class="modal-form">
              <div class="form-group">
                <label class="form-label required">Deposit Amount</label>
                <input
                  type="number"
                  formControlName="deposit_amount"
                  class="form-control"
                  placeholder="1000"
                />
              </div>
              <div class="form-group">
                <label class="form-label required">Payment Reference / Transaction ID</label>
                <input
                  type="text"
                  formControlName="payment_reference"
                  class="form-control"
                  placeholder="SWIFT/NEFT-REF-2026-09"
                />
              </div>
              <div class="form-group">
                <label class="form-label">Proof of Payment URL (Optional)</label>
                <input
                  type="url"
                  formControlName="deposit_proof_url"
                  class="form-control"
                  placeholder="https://storage.mbbs.net/receipts/..."
                />
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" (click)="closeDepositModal()">Cancel</button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="depositForm.invalid || isActioning()"
                >
                  {{ isActioning() ? 'Recording...' : 'Record Deposit Payment' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Update Condition Modal -->
      @if (conditionModalOpen()) {
        <div class="modal-backdrop" (click)="closeConditionModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Fulfill Offer Condition</h3>
              <button class="modal-close-btn" type="button" (click)="closeConditionModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <form [formGroup]="conditionForm" (ngSubmit)="confirmUpdateCondition()" class="modal-form">
              <p><strong>Requirement:</strong> {{ targetCondition()?.condition_text }}</p>
              <div class="form-group">
                <label class="checkbox-label">
                  <input type="checkbox" formControlName="is_met" />
                  <span>Mark condition requirement as fulfilled</span>
                </label>
              </div>
              <div class="form-group">
                <label class="form-label">Proof Document URL (Optional)</label>
                <input
                  type="url"
                  formControlName="proof_url"
                  class="form-control"
                  placeholder="https://storage.mbbs.net/proofs/..."
                />
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" (click)="closeConditionModal()">Cancel</button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="isActioning()"
                >
                  {{ isActioning() ? 'Updating...' : 'Save Condition Status' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Reject Offer Modal -->
      @if (rejectModalOpen()) {
        <div class="modal-backdrop" (click)="closeRejectModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Reject Admission Offer Letter</h3>
              <button class="modal-close-btn" type="button" (click)="closeRejectModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label required">Rejection Reason</label>
                <input
                  type="text"
                  [formControl]="rejectionReasonControl"
                  class="form-control"
                  placeholder="Student selected alternate university or program"
                />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" (click)="closeRejectModal()">Cancel</button>
              <button
                type="button"
                class="btn btn-danger"
                [disabled]="!rejectionReasonControl.value?.trim() || isActioning()"
                (click)="confirmRejectOffer()"
              >
                {{ isActioning() ? 'Rejecting...' : 'Reject Offer Letter' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .offer-details-page {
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

      .topbar-actions {
        display: flex;
        align-items: center;
        gap: 10px;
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
      gap: 20px;
      flex-wrap: wrap;

      .hero-content {
        display: flex;
        align-items: center;
        gap: 18px;

        .hero-avatar {
          width: 58px;
          height: 58px;
          border-radius: 12px;
          background: linear-gradient(135deg, #10b981, #059669);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 6px 14px rgba(16, 185, 129, 0.25);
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

            .uni-name {
              font-size: 1.45rem;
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
            gap: 8px;
            font-size: 0.82rem;
            color: #64748b;
            flex-wrap: wrap;

            .lead-link {
              color: #2563eb;
              font-family: monospace;
              text-decoration: none;
              font-weight: 600;
              &:hover { text-decoration: underline; }
            }
          }
        }
      }

      .hero-sidebar {
        .offer-type-box {
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 10px 16px;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 4px;

          .type-title {
            font-size: 0.72rem;
            color: #64748b;
            font-weight: 600;
            text-transform: uppercase;
          }

          .type-pill {
            font-size: 0.78rem;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 6px;
            background: #fffbeb;
            color: #d97706;

            &.unconditional {
              background: #ecfdf5;
              color: #059669;
            }
          }
        }
      }
    }

    .offer-grid {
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

        .panel-icon { color: #2563eb; }
        h3 { font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0; }
      }

      .panel-body {
        display: flex;
        flex-direction: column;
        gap: 12px;

        .data-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.85rem;

          .data-label { color: #64748b; }
          .data-val {
            color: #0f172a;
            &.bold { font-weight: 600; }
          }
        }
      }
    }

    .letter-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
      display: flex;
      align-items: center;
      gap: 12px;

      .letter-icon { color: #2563eb; }
      .letter-meta {
        flex: 1;
        display: flex;
        flex-direction: column;
        strong { font-size: 0.84rem; color: #0f172a; }
        span { font-size: 0.74rem; color: #64748b; }
      }
    }

    .expiry-notice {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      border-radius: 6px;
      background: #eff6ff;
      color: #2563eb;
      font-size: 0.78rem;

      &.urgent {
        background: #fef2f2;
        color: #dc2626;
      }
    }

    .signed-letter-box {
      font-size: 0.82rem;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 6px;
      padding: 8px 12px;
      color: #166534;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .pay-badge {
      font-size: 0.74rem;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 9999px;

      &.paid { background: #ecfdf5; color: #059669; }
      &.unpaid { background: #fffbeb; color: #d97706; }
    }

    .scholarship-box {
      background: #fdf4ff;
      border: 1px solid #f0abfc;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 0.8rem;
      color: #86198f;
    }

    .rejection-box {
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 0.8rem;
      color: #991b1b;
      p { margin: 4px 0 0; }
    }

    .panel-card {
      padding: 0;
      overflow: hidden;

      .panel-header-row {
        padding: 16px 20px;
        border-bottom: 1px solid #f1f5f9;
        display: flex;
        align-items: center;
        justify-content: space-between;

        .panel-title-group {
          display: flex;
          align-items: center;
          gap: 10px;

          .panel-icon { color: #2563eb; }
          h3 { margin: 0; font-size: 1.02rem; font-weight: 700; color: #0f172a; }
        }
      }

      .panel-body { padding: 20px; }
    }

    .table-responsive { width: 100%; overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;

      th {
        padding: 10px 14px;
        background: #f8fafc;
        color: #64748b;
        font-weight: 600;
        font-size: 0.74rem;
        text-transform: uppercase;
        border-bottom: 1px solid #e2e8f0;
      }
      td {
        padding: 12px 14px;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: middle;
      }
    }

    .cond-pill {
      font-size: 0.72rem;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 9999px;

      &.cond-met { background: #ecfdf5; color: #059669; }
      &.cond-unmet { background: #fffbeb; color: #d97706; }
    }

    .btn-link {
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

      &.btn-primary { background: #2563eb; color: #ffffff; &:hover { background: #1d4ed8; } }
      &.btn-success { background: #059669; color: #ffffff; &:hover { background: #047857; } }
      &.btn-secondary { background: #ffffff; border: 1px solid #cbd5e1; color: #334155; &:hover { background: #f8fafc; } }
      &.btn-danger { background: #dc2626; color: #ffffff; &:hover { background: #b91c1c; } }
      &.btn-sm { padding: 5px 10px; font-size: 0.78rem; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }

    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 9999px;
      font-size: 0.72rem;
      font-weight: 600;

      &.badge-success { background: #ecfdf5; color: #059669; }
      &.badge-primary { background: #eff6ff; color: #2563eb; }
      &.badge-danger { background: #fef2f2; color: #dc2626; }
      &.badge-neutral { background: #f1f5f9; color: #475569; }
    }

    .empty-substate { padding: 24px; text-align: center; color: #64748b; font-size: 0.86rem; }
    .loading-state, .empty-state {
      padding: 60px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: #64748b;
    }
    .spinner {
      width: 24px; height: 24px; border: 3px solid #e2e8f0; border-top-color: #2563eb; border-radius: 50%; animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); z-index: 60;
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-card {
      width: 100%; max-width: 460px; background: #ffffff; border-radius: 12px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15); overflow: hidden;

      .modal-header {
        padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f1f5f9;
        h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }
        .modal-close-btn { background: transparent; border: none; cursor: pointer; color: #94a3b8; }
      }
      .modal-form, .modal-body {
        padding: 20px; display: flex; flex-direction: column; gap: 14px;
        p { margin: 0; font-size: 0.86rem; color: #334155; line-height: 1.45; }
        .checkbox-label {
          display: flex; align-items: center; gap: 8px; font-size: 0.86rem; cursor: pointer;
        }
        .form-group {
          display: flex; flex-direction: column; gap: 4px;
          .form-label { font-size: 0.8rem; font-weight: 600; color: #334155; &.required::after { content: ' *'; color: #ef4444; } }
          .form-control { width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; }
        }
      }
      .modal-actions {
        padding: 14px 20px; background: #f8fafc; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end; gap: 10px;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OfferDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly offerService = inject(AgencyOfferService);

  protected readonly offer = signal<ApplicationOffer | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly isActioning = signal(false);

  // Accept modal state
  protected readonly acceptModalOpen = signal(false);
  protected readonly acceptForm = new FormGroup({
    signed_offer_url: new FormControl('', [Validators.required]),
    remarks: new FormControl('Student signed admission acceptance letter')
  });

  // Record Deposit modal state
  protected readonly depositModalOpen = signal(false);
  protected readonly depositForm = new FormGroup({
    deposit_amount: new FormControl<number>(1000, [Validators.required]),
    payment_reference: new FormControl('', [Validators.required]),
    deposit_proof_url: new FormControl('')
  });

  // Condition modal state
  protected readonly conditionModalOpen = signal(false);
  protected readonly targetCondition = signal<OfferCondition | null>(null);
  protected readonly conditionForm = new FormGroup({
    is_met: new FormControl(true),
    proof_url: new FormControl('')
  });

  // Reject modal state
  protected readonly rejectModalOpen = signal(false);
  protected readonly rejectionReasonControl = new FormControl('');

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const offerId = params['offerId'];
      if (offerId) {
        this.loadOffer(offerId);
      }
    });
  }

  loadOffer(offerId: string): void {
    this.isLoading.set(true);
    this.offerService.getOfferById(offerId).subscribe({
      next: (res) => {
        if (res.data?.offer) {
          this.offer.set(res.data.offer);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  daysUntilExpiry(): number {
    const exp = this.offer()?.offer_letter?.expiry_date;
    if (!exp) return 30;
    const diff = new Date(exp).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  // Accept Offer flow
  openAcceptModal(): void {
    this.acceptModalOpen.set(true);
  }
  closeAcceptModal(): void {
    this.acceptModalOpen.set(false);
  }
  confirmAcceptOffer(): void {
    if (this.acceptForm.invalid || !this.offer()) return;
    this.isActioning.set(true);

    const val = this.acceptForm.getRawValue();

    this.offerService
      .acceptOffer(this.offer()!.offer_id, {
        signed_offer_url: val.signed_offer_url!.trim(),
        remarks: val.remarks?.trim()
      })
      .subscribe({
        next: (res) => {
          this.isActioning.set(false);
          this.closeAcceptModal();
          if (res.data?.offer) {
            this.offer.set(res.data.offer);
          }
        },
        error: () => {
          this.isActioning.set(false);
        }
      });
  }

  // Record Deposit flow
  openDepositModal(): void {
    this.depositModalOpen.set(true);
    if (this.offer()?.financials?.deposit_amount) {
      this.depositForm.patchValue({
        deposit_amount: this.offer()!.financials.deposit_amount
      });
    }
  }
  closeDepositModal(): void {
    this.depositModalOpen.set(false);
  }
  confirmRecordDeposit(): void {
    if (this.depositForm.invalid || !this.offer()) return;
    this.isActioning.set(true);

    const val = this.depositForm.getRawValue();

    this.offerService
      .recordDeposit(this.offer()!.offer_id, {
        deposit_amount: Number(val.deposit_amount) || 0,
        payment_reference: val.payment_reference!.trim(),
        deposit_proof_url: val.deposit_proof_url?.trim() || undefined
      })
      .subscribe({
        next: (res) => {
          this.isActioning.set(false);
          this.closeDepositModal();
          if (res.data?.offer) {
            this.offer.set(res.data.offer);
          }
        },
        error: () => {
          this.isActioning.set(false);
        }
      });
  }

  // Confirm Final Admission flow
  confirmFinalAdmission(): void {
    if (!this.offer()) return;
    this.isActioning.set(true);

    this.offerService
      .confirmAdmission(this.offer()!.offer_id, {
        remarks: 'Admission confirmed following deposit verification'
      })
      .subscribe({
        next: (res) => {
          this.isActioning.set(false);
          if (res.data?.offer) {
            this.offer.set(res.data.offer);
          }
        },
        error: () => {
          this.isActioning.set(false);
        }
      });
  }

  // Condition fulfillment flow
  openConditionModal(cond: OfferCondition): void {
    this.targetCondition.set(cond);
    this.conditionForm.patchValue({
      is_met: cond.is_met,
      proof_url: cond.proof_url || ''
    });
    this.conditionModalOpen.set(true);
  }
  closeConditionModal(): void {
    this.conditionModalOpen.set(false);
    this.targetCondition.set(null);
  }
  confirmUpdateCondition(): void {
    const cond = this.targetCondition();
    if (!cond || !this.offer()) return;
    this.isActioning.set(true);

    const val = this.conditionForm.getRawValue();

    this.offerService
      .updateConditionStatus(this.offer()!.offer_id, cond.condition_id, {
        is_met: Boolean(val.is_met),
        proof_url: val.proof_url?.trim() || undefined
      })
      .subscribe({
        next: (res) => {
          this.isActioning.set(false);
          this.closeConditionModal();
          if (res.data?.offer) {
            this.offer.set(res.data.offer);
          }
        },
        error: () => {
          this.isActioning.set(false);
        }
      });
  }

  // Reject Offer flow
  openRejectModal(): void {
    this.rejectModalOpen.set(true);
    this.rejectionReasonControl.setValue('');
  }
  closeRejectModal(): void {
    this.rejectModalOpen.set(false);
  }
  confirmRejectOffer(): void {
    if (!this.offer()) return;
    this.isActioning.set(true);

    const reason = this.rejectionReasonControl.value?.trim() || 'Declined by applicant';

    this.offerService
      .rejectOffer(this.offer()!.offer_id, { rejection_reason: reason })
      .subscribe({
        next: (res) => {
          this.isActioning.set(false);
          this.closeRejectModal();
          if (res.data?.offer) {
            this.offer.set(res.data.offer);
          }
        },
        error: () => {
          this.isActioning.set(false);
        }
      });
  }

  getStatusBadgeClass(status: OfferStatus): string {
    switch (status) {
      case 'confirmed':
      case 'accepted':
        return 'badge-success';
      case 'issued':
        return 'badge-primary';
      case 'rejected':
      case 'expired':
      case 'withdrawn':
        return 'badge-danger';
      default:
        return 'badge-neutral';
    }
  }
}
