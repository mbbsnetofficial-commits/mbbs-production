import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgencyCounsellorService } from '../../../services/agency-counsellor.service';
import { AgencyAuthService } from '../../../services/agency-auth.service';
import { AgencyTokenService } from '../../../services/agency-token.service';
import {
  CounsellorPerformanceMetrics,
  CounsellorWorkloadItem
} from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-team-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Icon],
  template: `
    <div class="team-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <h1 class="page-title">Agency Counsellors & Team Management</h1>
          <p class="page-subtitle">Track counsellor student caseloads, performance metrics, and invite team members to your agency.</p>
        </div>
        <div class="header-actions">
          @if (tokenService.isOwnerOrAdmin()) {
            <button type="button" class="btn btn-primary" (click)="openInviteModal()">
              <app-icon name="plus" [size]="16"></app-icon>
              <span>Invite New Counsellor</span>
            </button>
          }
        </div>
      </div>

      <!-- Team Members Grid -->
      @if (isLoading()) {
        <div class="loading-state card">
          <span class="spinner"></span>
          <span>Loading agency team members...</span>
        </div>
      } @else if (counsellors().length === 0) {
        <div class="empty-state card">
          <app-icon name="authors" [size]="48" class="empty-icon"></app-icon>
          <h3>No team members found</h3>
          <p>Invite education counsellors to start managing student dossiers.</p>
        </div>
      } @else {
        <div class="counsellor-grid">
          @for (c of counsellors(); track c._id) {
            <div class="card counsellor-card" [class.inactive]="!c.is_active">
              <div class="card-top">
                <div class="counsellor-avatar">
                  {{ getInitials(c.full_name) }}
                </div>
                <div class="counsellor-info">
                  <h3 class="counsellor-name">{{ c.full_name }}</h3>
                  <span class="counsellor-role">{{ c.designation || 'Education Counsellor' }}</span>
                  <span class="counsellor-email">{{ c.email }}</span>
                </div>
                <div class="status-indicator" [class.active]="c.is_active" [class.inactive]="!c.is_active">
                  {{ c.is_active ? 'Active' : 'Inactive' }}
                </div>
              </div>

              <!-- Caseload Workload Stats -->
              <div class="workload-box">
                <div class="stat-col">
                  <span class="stat-num">{{ c.workload.active_leads || 0 }}</span>
                  <span class="stat-lbl">Active Leads</span>
                </div>
                <div class="stat-divider"></div>
                <div class="stat-col">
                  <span class="stat-num">{{ c.workload.total_leads || 0 }}</span>
                  <span class="stat-lbl">Total Students</span>
                </div>
              </div>

              <!-- Actions -->
              <div class="card-actions">
                <button
                  type="button"
                  class="btn-sm btn-secondary"
                  (click)="viewPerformance(c)"
                >
                  <app-icon name="chart" [size]="14"></app-icon>
                  <span>Performance</span>
                </button>

                @if (tokenService.isOwnerOrAdmin()) {
                  <button
                    type="button"
                    class="btn-sm"
                    [ngClass]="c.is_active ? 'btn-danger-outline' : 'btn-success-outline'"
                    (click)="toggleStatus(c)"
                  >
                    {{ c.is_active ? 'Deactivate' : 'Activate' }}
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- Performance Metrics Modal -->
      @if (performanceModalOpen()) {
        <div class="modal-backdrop" (click)="closePerformanceModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Counsellor Performance Metrics</h3>
              <button class="modal-close-btn" type="button" (click)="closePerformanceModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <div class="modal-body">
              <div class="perf-header">
                <strong>{{ targetCounsellor()?.full_name }}</strong>
                <span>{{ targetCounsellor()?.email }}</span>
              </div>

              @if (perfLoading()) {
                <div class="loading-state">
                  <span class="spinner"></span>
                </div>
              } @else if (perfMetrics()) {
                <div class="perf-stats-grid">
                  <div class="perf-stat-item">
                    <span class="lbl">Total Assigned</span>
                    <span class="val">{{ perfMetrics()!.total_students }}</span>
                  </div>
                  <div class="perf-stat-item">
                    <span class="lbl">New Leads</span>
                    <span class="val">{{ perfMetrics()!.new_leads }}</span>
                  </div>
                  <div class="perf-stat-item">
                    <span class="lbl">In Counseling</span>
                    <span class="val">{{ perfMetrics()!.in_counseling }}</span>
                  </div>
                  <div class="perf-stat-item">
                    <span class="lbl">Documents Pending</span>
                    <span class="val">{{ perfMetrics()!.documents_pending }}</span>
                  </div>
                  <div class="perf-stat-item">
                    <span class="lbl">Shortlisted</span>
                    <span class="val">{{ perfMetrics()!.shortlisted }}</span>
                  </div>
                  <div class="perf-stat-item">
                    <span class="lbl">Applications Submitted</span>
                    <span class="val">{{ perfMetrics()!.application_submitted }}</span>
                  </div>
                  <div class="perf-stat-item highlight">
                    <span class="lbl">Admitted</span>
                    <span class="val">{{ perfMetrics()!.admitted }}</span>
                  </div>
                </div>
              }
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" (click)="closePerformanceModal()">Close</button>
            </div>
          </div>
        </div>
      }

      <!-- Invite Modal -->
      @if (inviteModalOpen()) {
        <div class="modal-backdrop" (click)="closeInviteModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Invite New Team Member</h3>
              <button class="modal-close-btn" type="button" (click)="closeInviteModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>

            @if (inviteSuccess()) {
              <div class="modal-alert alert-success">
                <app-icon name="check" [size]="18"></app-icon>
                <span>{{ inviteSuccess() }}</span>
              </div>
            }

            @if (!inviteSuccess()) {
              <form [formGroup]="inviteForm" (ngSubmit)="submitInvite()" class="modal-form">
                <div class="form-group">
                  <label class="form-label required">Full Name</label>
                  <input type="text" formControlName="full_name" class="form-control" placeholder="Rohan Mehra" />
                </div>
                <div class="form-group">
                  <label class="form-label required">Email</label>
                  <input type="email" formControlName="email" class="form-control" placeholder="rohan@agency.com" />
                </div>
                <div class="form-group">
                  <label class="form-label required">Role</label>
                  <select formControlName="role" class="form-control">
                    <option value="AGENCY_COUNSELOR">Counsellor (Lead & Student Portfolio)</option>
                    <option value="AGENCY_ADMIN">Admin (Agency-wide Management)</option>
                    <option value="AGENCY_PROCESSOR">Processor (Checklist Auditing)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Designation</label>
                  <input type="text" formControlName="designation" class="form-control" placeholder="Senior Admissions Counsellor" />
                </div>
                <div class="modal-actions">
                  <button type="button" class="btn btn-secondary" (click)="closeInviteModal()">Cancel</button>
                  <button
                    type="submit"
                    class="btn btn-primary"
                    [disabled]="inviteForm.invalid || isInviting()"
                  >
                    {{ isInviting() ? 'Sending...' : 'Send Invitation' }}
                  </button>
                </div>
              </form>
            } @else {
              <div class="modal-actions">
                <button type="button" class="btn btn-primary" (click)="closeInviteModal()">Done</button>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .team-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header {
      display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px;
      .page-title { font-size: 1.55rem; font-weight: 700; color: #0f172a; margin: 0; }
      .page-subtitle { font-size: 0.88rem; color: #64748b; margin: 0; }
    }

    .card { background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03); }

    .counsellor-grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px;
      @media (max-width: 1024px) { grid-template-columns: repeat(2, 1fr); }
      @media (max-width: 640px) { grid-template-columns: 1fr; }
    }

    .counsellor-card {
      padding: 20px; display: flex; flex-direction: column; gap: 16px;
      &.inactive { opacity: 0.7; filter: grayscale(0.2); }

      .card-top {
        display: flex; align-items: flex-start; gap: 12px;
        .counsellor-avatar {
          width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, #3b82f6, #6366f1);
          color: #ffffff; font-size: 0.95rem; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .counsellor-info {
          flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px;
          .counsellor-name { font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .counsellor-role { font-size: 0.76rem; color: #64748b; }
          .counsellor-email { font-size: 0.74rem; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        }
        .status-indicator {
          font-size: 0.68rem; font-weight: 600; padding: 2px 6px; border-radius: 4px;
          &.active { background: #ecfdf5; color: #059669; }
          &.inactive { background: #fef2f2; color: #dc2626; }
        }
      }

      .workload-box {
        display: flex; align-items: center; justify-content: space-around; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px;
        .stat-col { display: flex; flex-direction: column; align-items: center; gap: 2px;
          .stat-num { font-size: 1.15rem; font-weight: 700; color: #0f172a; }
          .stat-lbl { font-size: 0.72rem; color: #64748b; text-transform: uppercase; }
        }
        .stat-divider { width: 1px; height: 28px; background: #e2e8f0; }
      }

      .card-actions {
        display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-top: auto;
      }
    }

    .btn {
      display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 6px; font-size: 0.84rem; font-weight: 600; cursor: pointer; border: none;
      &.btn-primary { background: #2563eb; color: #ffffff; &:hover { background: #1d4ed8; } }
      &.btn-secondary { background: #ffffff; border: 1px solid #cbd5e1; color: #334155; &:hover { background: #f8fafc; } }
      &.btn-danger-outline { background: transparent; border: 1px solid #fecaca; color: #dc2626; &:hover { background: #fef2f2; } }
      &.btn-success-outline { background: transparent; border: 1px solid #bbf7d0; color: #059669; &:hover { background: #f0fdf4; } }
      &.btn-sm { padding: 5px 10px; font-size: 0.78rem; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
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
      width: 100%; max-width: 480px; background: #ffffff; border-radius: 12px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15); overflow: hidden;
      .modal-header {
        padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f1f5f9;
        h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }
        .modal-close-btn { background: transparent; border: none; cursor: pointer; color: #94a3b8; }
      }
      .modal-body, .modal-form {
        padding: 20px; display: flex; flex-direction: column; gap: 14px;
        .perf-header { display: flex; flex-direction: column; gap: 2px; strong { font-size: 1rem; color: #0f172a; } span { font-size: 0.8rem; color: #64748b; } }
        .perf-stats-grid {
          display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;
          .perf-stat-item {
            background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 2px;
            .lbl { font-size: 0.72rem; color: #64748b; text-transform: uppercase; }
            .val { font-size: 1.15rem; font-weight: 700; color: #0f172a; }
            &.highlight { background: #ecfdf5; border-color: #a7f3d0; .val { color: #059669; } }
          }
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
      .modal-alert {
        margin: 16px 20px 0; padding: 10px 14px; border-radius: 8px; font-size: 0.82rem; display: flex; align-items: center; gap: 8px;
        &.alert-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TeamListComponent implements OnInit {
  private readonly counsellorService = inject(AgencyCounsellorService);
  private readonly authService = inject(AgencyAuthService);
  protected readonly tokenService = inject(AgencyTokenService);

  protected readonly counsellors = signal<CounsellorWorkloadItem[]>([]);
  protected readonly isLoading = signal(true);

  // Performance modal
  protected readonly performanceModalOpen = signal(false);
  protected readonly targetCounsellor = signal<CounsellorWorkloadItem | null>(null);
  protected readonly perfMetrics = signal<CounsellorPerformanceMetrics | null>(null);
  protected readonly perfLoading = signal(false);

  // Invite modal
  protected readonly inviteModalOpen = signal(false);
  protected readonly isInviting = signal(false);
  protected readonly inviteSuccess = signal<string | null>(null);
  protected readonly inviteForm = new FormGroup({
    full_name: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
    role: new FormControl('AGENCY_COUNSELOR', [Validators.required]),
    designation: new FormControl('Education Counsellor')
  });

  ngOnInit(): void {
    this.fetchTeam();
  }

  fetchTeam(): void {
    this.isLoading.set(true);
    this.counsellorService.listCounsellors().subscribe({
      next: (res) => {
        if (res.data?.counsellors) {
          this.counsellors.set(res.data.counsellors);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  toggleStatus(c: CounsellorWorkloadItem): void {
    if (!c._id) return;
    const newStatus = !c.is_active;

    this.counsellorService.updateCounsellorStatus(c._id, newStatus).subscribe({
      next: () => this.fetchTeam()
    });
  }

  viewPerformance(c: CounsellorWorkloadItem): void {
    if (!c._id) return;
    this.targetCounsellor.set(c);
    this.perfMetrics.set(null);
    this.perfLoading.set(true);
    this.performanceModalOpen.set(true);

    this.counsellorService.getCounsellorPerformance(c._id).subscribe({
      next: (res) => {
        if (res.data?.performance) {
          this.perfMetrics.set(res.data.performance);
        }
        this.perfLoading.set(false);
      },
      error: () => {
        this.perfLoading.set(false);
      }
    });
  }

  closePerformanceModal(): void {
    this.performanceModalOpen.set(false);
    this.targetCounsellor.set(null);
  }

  openInviteModal(): void {
    this.inviteSuccess.set(null);
    this.inviteForm.reset({
      role: 'AGENCY_COUNSELOR',
      designation: 'Education Counsellor'
    });
    this.inviteModalOpen.set(true);
  }

  closeInviteModal(): void {
    this.inviteModalOpen.set(false);
  }

  submitInvite(): void {
    if (this.inviteForm.invalid) return;
    this.isInviting.set(true);
    this.inviteSuccess.set(null);

    const val = this.inviteForm.getRawValue();

    this.authService
      .requestCredentials({
        email: val.email!.trim(),
        full_name: val.full_name!.trim(),
        role: val.role as any,
        designation: val.designation?.trim()
      })
      .subscribe({
        next: (res) => {
          this.isInviting.set(false);
          this.inviteSuccess.set(`Invitation created! Activation link: ${res.data?.invite_link}`);
          this.fetchTeam();
        },
        error: () => {
          this.isInviting.set(false);
        }
      });
  }

  getInitials(name?: string): string {
    if (!name) return 'TM';
    return name.split(/\s+/).slice(0, 2).map((n) => n[0]?.toUpperCase()).join('');
  }
}
