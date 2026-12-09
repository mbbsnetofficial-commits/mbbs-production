import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AgencyCollaborationService } from '../../../services/agency-collaboration.service';
import { AgencyTokenService } from '../../../services/agency-token.service';
import {
  AgencyCollaboration,
  CollaborationStatus
} from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-collaboration-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="collab-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <h1 class="page-title">Bilateral Agency Collaborations</h1>
          <p class="page-subtitle">Partner with verified super-agents to process university applications with guaranteed commission splits.</p>
        </div>
      </div>

      <!-- Hub & Spoke Central Desk Notification -->
      <div class="hub-spoke-banner">
        <div class="banner-badge">HUB & SPOKE MODEL ACTIVE</div>
        <div class="banner-text">
          <strong>Direct University Fulfillment:</strong> MBBS.net operates as the central master partner. Third-party agency negotiations have been retired in favor of direct application submissions to the MBBS.net Central Admissions Desk.
        </div>
        <a routerLink="/agencies/applications/create" class="banner-link">
          Create Direct Application &rarr;
        </a>
      </div>

      <!-- Filter Tabs -->
      <div class="filter-tabs">
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedDirection() === 'all'"
          (click)="selectDirection('all')"
        >
          All Collaborations
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedDirection() === 'inbound'"
          (click)="selectDirection('inbound')"
        >
          Inbound Proposals
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedDirection() === 'outbound'"
          (click)="selectDirection('outbound')"
        >
          Outbound Requests
        </button>
      </div>

      <!-- Table Card -->
      <div class="card table-card">
        @if (isLoading()) {
          <div class="loading-state">
            <span class="spinner"></span>
            <span>Loading collaborations...</span>
          </div>
        } @else if (collaborations().length === 0) {
          <div class="empty-state">
            <app-icon name="globe" [size]="48" class="empty-icon"></app-icon>
            <h3>Direct Central Desk Fulfillment</h3>
            <p>External P2P bilateral agency negotiations are retired. All university applications are fulfilled directly through the MBBS.net Central Admissions Desk with verified institutional tie-ups.</p>
            <a routerLink="/agencies/applications/create" class="btn btn-primary" style="margin-top: 12px;">
              Create Direct Application
            </a>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Collaboration ID</th>
                  <th>Student Lead</th>
                  <th>Target University</th>
                  <th>Role</th>
                  <th>Commission Split</th>
                  <th>Milestone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (c of collaborations(); track c.collaboration_id) {
                  <tr>
                    <td>
                      <span class="mono-id">{{ c.collaboration_id }}</span>
                    </td>
                    <td>
                      <a [routerLink]="['/agencies/leads', c.student_lead_id]" class="lead-link">
                        {{ c.student_lead_id }}
                      </a>
                    </td>
                    <td>
                      <div class="uni-cell">
                        <strong>{{ c.university_name }}</strong>
                        <span class="subtext">{{ c.course_name }} ({{ c.intake }})</span>
                      </div>
                    </td>
                    <td>
                      @if (c.source_agency_id === currentAgencyId()) {
                        <span class="role-pill lead-owner">Lead Owner (Source)</span>
                      } @else {
                        <span class="role-pill processor">University Partner (Processing)</span>
                      }
                    </td>
                    <td>
                      <div class="split-cell">
                        <strong>{{ c.commercial_terms.source_agency_share_percentage }}% / {{ c.commercial_terms.processing_agency_share_percentage }}%</strong>
                        <span class="subtext">Expected: \${{ c.commercial_terms.total_expected_commission_usd || 0 }}</span>
                      </div>
                    </td>
                    <td>
                      <span class="milestone-text">{{ c.commercial_terms.payment_milestone }}</span>
                    </td>
                    <td>
                      <span class="badge" [ngClass]="getStatusBadgeClass(c.status)">
                        {{ c.status.toUpperCase() }}
                      </span>
                    </td>
                    <td>
                      <div class="action-buttons">
                        @if (c.status === 'requested' || c.status === 'under_review' || c.status === 'negotiation') {
                          <button
                            type="button"
                            class="btn-act btn-accept"
                            (click)="acceptCollab(c)"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            class="btn-act btn-counter"
                            (click)="openCounterModal(c)"
                          >
                            Counter
                          </button>
                          <button
                            type="button"
                            class="btn-act btn-reject"
                            (click)="openRejectModal(c)"
                          >
                            Reject
                          </button>
                        } @else if (c.status === 'active') {
                          <button
                            type="button"
                            class="btn-act btn-complete"
                            (click)="completeCollab(c)"
                          >
                            Complete
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Counter Proposal Modal -->
      @if (counterModalOpen()) {
        <div class="modal-backdrop" (click)="closeCounterModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Propose Counter Commercial Terms</h3>
              <button class="modal-close-btn" type="button" (click)="closeCounterModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <form [formGroup]="counterForm" (ngSubmit)="confirmCounterOffer()" class="modal-form">
              <div class="form-group">
                <label class="form-label required">Source Agency Share (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  formControlName="source_agency_share_percentage"
                  class="form-control"
                />
              </div>
              <div class="form-group">
                <label class="form-label required">Processing Agency Share (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  formControlName="processing_agency_share_percentage"
                  class="form-control"
                />
              </div>
              <div class="form-group">
                <label class="form-label">Special Negotiation Remarks</label>
                <input
                  type="text"
                  formControlName="notes"
                  class="form-control"
                  placeholder="e.g. Higher share proposed due to expedited visa assistance"
                />
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" (click)="closeCounterModal()">Cancel</button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="counterForm.invalid || isActioning()"
                >
                  {{ isActioning() ? 'Submitting...' : 'Submit Counter Offer' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Reject Collaboration Modal -->
      @if (rejectModalOpen()) {
        <div class="modal-backdrop" (click)="closeRejectModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Reject Collaboration Proposal</h3>
              <button class="modal-close-btn" type="button" (click)="closeRejectModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label required">Rejection Reason</label>
                <input
                  type="text"
                  [formControl]="rejectReasonControl"
                  class="form-control"
                  placeholder="Terms not feasible / Student intake quota fulfilled"
                />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" (click)="closeRejectModal()">Cancel</button>
              <button
                type="button"
                class="btn btn-danger"
                [disabled]="!rejectReasonControl.value?.trim() || isActioning()"
                (click)="confirmRejectCollab()"
              >
                {{ isActioning() ? 'Rejecting...' : 'Reject Proposal' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .collab-page {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header {
      display: flex;
      flex-direction: column;
      gap: 4px;
      .page-title { font-size: 1.55rem; font-weight: 700; color: #0f172a; margin: 0; }
      .page-subtitle { font-size: 0.88rem; color: #64748b; margin: 0; }
    }

    .hub-spoke-banner {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 18px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 10px;
      font-size: 0.85rem;
      color: #1e40af;
      flex-wrap: wrap;

      .banner-badge {
        font-size: 0.7rem;
        font-weight: 700;
        padding: 3px 8px;
        background: #2563eb;
        color: #ffffff;
        border-radius: 4px;
        letter-spacing: 0.5px;
      }

      .banner-text {
        flex: 1;
        min-width: 260px;
      }

      .banner-link {
        font-weight: 600;
        color: #1d4ed8;
        text-decoration: none;
        white-space: nowrap;
        &:hover { text-decoration: underline; }
      }
    }

    .filter-tabs {
      display: flex;
      gap: 6px;
      .tab-btn {
        padding: 8px 14px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;
        font-size: 0.82rem; font-weight: 600; color: #64748b; cursor: pointer;
        &:hover { background: #f8fafc; color: #0f172a; }
        &.active { background: #2563eb; color: #ffffff; border-color: #2563eb; box-shadow: 0 2px 6px rgba(37, 99, 235, 0.25); }
      }
    }

    .card { background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03); }
    .table-card { padding: 0; overflow: hidden; }
    .table-responsive { width: 100%; overflow-x: auto; }

    .data-table {
      width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem;
      th { padding: 12px 18px; background: #f8fafc; color: #64748b; font-weight: 600; font-size: 0.76rem; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; }
      td { padding: 14px 18px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
      tr:hover td { background-color: #f8fafc; }
    }

    .mono-id { font-family: monospace; font-size: 0.78rem; background: #f1f5f9; color: #334155; padding: 2px 6px; border-radius: 4px; }
    .lead-link { font-family: monospace; font-size: 0.8rem; color: #2563eb; font-weight: 600; text-decoration: none; &:hover { text-decoration: underline; } }

    .uni-cell {
      display: flex; flex-direction: column;
      strong { color: #0f172a; font-weight: 600; }
      .subtext { font-size: 0.76rem; color: #64748b; }
    }

    .role-pill {
      font-size: 0.72rem; font-weight: 600; padding: 3px 8px; border-radius: 4px;
      &.lead-owner { background: #eff6ff; color: #2563eb; }
      &.processor { background: #faf5ff; color: #9333ea; }
    }

    .split-cell {
      display: flex; flex-direction: column;
      strong { color: #0f172a; font-weight: 700; }
      .subtext { font-size: 0.74rem; color: #64748b; }
    }

    .milestone-text { font-size: 0.76rem; color: #475569; font-weight: 500; }

    .badge {
      display: inline-block; padding: 3px 8px; border-radius: 9999px; font-size: 0.72rem; font-weight: 600;
      &.badge-success { background: #ecfdf5; color: #059669; }
      &.badge-primary { background: #eff6ff; color: #2563eb; }
      &.badge-warning { background: #fffbeb; color: #d97706; }
      &.badge-danger { background: #fef2f2; color: #dc2626; }
      &.badge-neutral { background: #f1f5f9; color: #475569; }
    }

    .action-buttons {
      display: flex; align-items: center; gap: 6px;
      .btn-act {
        padding: 4px 8px; border-radius: 4px; font-size: 0.76rem; font-weight: 600; cursor: pointer; border: none;
        &.btn-accept { background: #ecfdf5; color: #059669; &:hover { background: #d1fae5; } }
        &.btn-counter { background: #eff6ff; color: #2563eb; &:hover { background: #dbeafe; } }
        &.btn-reject { background: #fef2f2; color: #dc2626; &:hover { background: #fee2e2; } }
        &.btn-complete { background: #059669; color: #ffffff; &:hover { background: #047857; } }
      }
    }

    .loading-state, .empty-state {
      padding: 60px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: #64748b;
      .empty-icon { color: #cbd5e1; }
      h3 { margin: 0; color: #0f172a; }
      p { margin: 0; font-size: 0.88rem; }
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
      width: 100%; max-width: 440px; background: #ffffff; border-radius: 12px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15); overflow: hidden;

      .modal-header {
        padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f1f5f9;
        h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }
        .modal-close-btn { background: transparent; border: none; cursor: pointer; color: #94a3b8; }
      }
      .modal-form, .modal-body {
        padding: 20px; display: flex; flex-direction: column; gap: 14px;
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

    .btn {
      display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 6px; font-size: 0.84rem; font-weight: 600; cursor: pointer; border: none;
      &.btn-primary { background: #2563eb; color: #ffffff; &:hover { background: #1d4ed8; } }
      &.btn-secondary { background: #ffffff; border: 1px solid #cbd5e1; color: #334155; &:hover { background: #f8fafc; } }
      &.btn-danger { background: #dc2626; color: #ffffff; &:hover { background: #b91c1c; } }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CollaborationListComponent implements OnInit {
  private readonly collabService = inject(AgencyCollaborationService);
  protected readonly tokenService = inject(AgencyTokenService);

  protected readonly collaborations = signal<AgencyCollaboration[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly isActioning = signal(false);
  protected readonly selectedDirection = signal<'all' | 'inbound' | 'outbound'>('all');

  protected readonly currentAgencyId = () => this.tokenService.currentUser()?.agency_id || '';

  // Counter offer modal
  protected readonly counterModalOpen = signal(false);
  protected readonly targetCollabForCounter = signal<AgencyCollaboration | null>(null);
  protected readonly counterForm = new FormGroup({
    source_agency_share_percentage: new FormControl<number>(60, [Validators.required]),
    processing_agency_share_percentage: new FormControl<number>(40, [Validators.required]),
    notes: new FormControl('')
  });

  // Reject modal
  protected readonly rejectModalOpen = signal(false);
  protected readonly targetCollabForReject = signal<AgencyCollaboration | null>(null);
  protected readonly rejectReasonControl = new FormControl('');

  ngOnInit(): void {
    this.fetchCollaborations();
  }

  selectDirection(dir: 'all' | 'inbound' | 'outbound'): void {
    this.selectedDirection.set(dir);
    this.fetchCollaborations();
  }

  fetchCollaborations(): void {
    this.isLoading.set(true);

    this.collabService
      .listCollaborations({ direction: this.selectedDirection() })
      .subscribe({
        next: (res) => {
          if (res.data?.collaborations) {
            this.collaborations.set(res.data.collaborations);
          }
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
  }

  acceptCollab(collab: AgencyCollaboration): void {
    this.collabService.acceptCollaboration(collab.collaboration_id).subscribe({
      next: (res) => {
        if (res.data?.collaboration) {
          this.fetchCollaborations();
        }
      }
    });
  }

  completeCollab(collab: AgencyCollaboration): void {
    this.collabService.completeCollaboration(collab.collaboration_id).subscribe({
      next: () => this.fetchCollaborations()
    });
  }

  openCounterModal(collab: AgencyCollaboration): void {
    this.targetCollabForCounter.set(collab);
    this.counterForm.patchValue({
      source_agency_share_percentage: collab.commercial_terms.source_agency_share_percentage,
      processing_agency_share_percentage: collab.commercial_terms.processing_agency_share_percentage,
      notes: ''
    });
    this.counterModalOpen.set(true);
  }

  closeCounterModal(): void {
    this.counterModalOpen.set(false);
    this.targetCollabForCounter.set(null);
  }

  confirmCounterOffer(): void {
    const collab = this.targetCollabForCounter();
    if (!collab || this.counterForm.invalid) return;
    this.isActioning.set(true);

    const val = this.counterForm.getRawValue();

    this.collabService
      .proposeCounterOffer(collab.collaboration_id, {
        source_agency_share_percentage: Number(val.source_agency_share_percentage) || 60,
        processing_agency_share_percentage: Number(val.processing_agency_share_percentage) || 40,
        notes: val.notes?.trim() || undefined
      })
      .subscribe({
        next: () => {
          this.isActioning.set(false);
          this.closeCounterModal();
          this.fetchCollaborations();
        },
        error: () => {
          this.isActioning.set(false);
        }
      });
  }

  openRejectModal(collab: AgencyCollaboration): void {
    this.targetCollabForReject.set(collab);
    this.rejectReasonControl.setValue('');
    this.rejectModalOpen.set(true);
  }

  closeRejectModal(): void {
    this.rejectModalOpen.set(false);
    this.targetCollabForReject.set(null);
  }

  confirmRejectCollab(): void {
    const collab = this.targetCollabForReject();
    if (!collab) return;
    this.isActioning.set(true);

    const reason = this.rejectReasonControl.value?.trim() || 'Rejected by agency';

    this.collabService.rejectCollaboration(collab.collaboration_id, reason).subscribe({
      next: () => {
        this.isActioning.set(false);
        this.closeRejectModal();
        this.fetchCollaborations();
      },
      error: () => {
        this.isActioning.set(false);
      }
    });
  }

  getStatusBadgeClass(status: CollaborationStatus): string {
    switch (status) {
      case 'active':
      case 'completed':
      case 'accepted':
        return 'badge-success';
      case 'requested':
      case 'under_review':
      case 'negotiation':
        return 'badge-primary';
      case 'agreement_pending':
        return 'badge-warning';
      case 'rejected':
      case 'cancelled':
      case 'disputed':
        return 'badge-danger';
      default:
        return 'badge-neutral';
    }
  }
}
