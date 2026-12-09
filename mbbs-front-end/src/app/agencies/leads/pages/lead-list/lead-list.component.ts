import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { AgencyLeadService } from '../../../services/agency-lead.service';
import { AgencyCounsellorService } from '../../../services/agency-counsellor.service';
import { AgencyTokenService } from '../../../services/agency-token.service';
import {
  AgencyStudentLead,
  CounsellorWorkloadItem,
  LeadStatus
} from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-lead-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="lead-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <h1 class="page-title">Student Leads Intake</h1>
          <p class="page-subtitle">Manage student candidate profiles, academic eligibility, and representation consent.</p>
        </div>
        <div class="header-actions">
          <a routerLink="/agencies/leads/create" class="btn btn-primary">
            <app-icon name="plus" [size]="16"></app-icon>
            <span>Register New Student</span>
          </a>
        </div>
      </div>

      <!-- Filters & Search Toolbar -->
      <div class="filter-toolbar card">
        <div class="search-box">
          <app-icon name="search" [size]="18" class="search-icon"></app-icon>
          <input
            type="text"
            [formControl]="searchControl"
            placeholder="Search student by name, email, phone, or Lead ID..."
            class="search-input"
          />
        </div>

        <div class="toolbar-selects">
          <!-- Status Filter -->
          <select [formControl]="statusControl" class="select-control">
            <option value="">All Lead Stages</option>
            <option value="new_lead">New Lead</option>
            <option value="counseling">Counseling</option>
            <option value="documents_pending">Documents Pending</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="application_submitted">Application Submitted</option>
            <option value="admitted">Admitted</option>
            <option value="inactive">Inactive</option>
          </select>

          <!-- Counsellor filter (for Admin / Owner) -->
          @if (tokenService.isOwnerOrAdmin()) {
            <select [formControl]="counsellorControl" class="select-control">
              <option value="">All Counsellors</option>
              @for (c of counsellors(); track c._id) {
                <option [value]="c._id">{{ c.full_name }} ({{ c.workload.active_leads || 0 }} leads)</option>
              }
            </select>
          }
        </div>
      </div>

      <!-- Leads Table Card -->
      <div class="card table-card">
        @if (isLoading()) {
          <div class="loading-state">
            <span class="spinner"></span>
            <span>Loading student lead dossiers...</span>
          </div>
        } @else if (leads().length === 0) {
          <div class="empty-state">
            <app-icon name="authors" [size]="48" class="empty-icon"></app-icon>
            <h3>No student leads found</h3>
            <p>Try adjusting your search query or stage filters, or intake a new student lead.</p>
            <a routerLink="/agencies/leads/create" class="btn btn-primary">Register New Student</a>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Lead ID</th>
                  <th>NEET & Academics</th>
                  <th>Preferred Countries</th>
                  <th>Consent</th>
                  <th>Stage</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (lead of leads(); track lead.lead_id) {
                  <tr>
                    <td>
                      <div class="name-cell">
                        <strong>{{ lead.first_name }} {{ lead.last_name }}</strong>
                        <span class="subtext">{{ lead.email }} • {{ lead.phone }}</span>
                      </div>
                    </td>
                    <td>
                      <span class="mono-id">{{ lead.lead_id }}</span>
                    </td>
                    <td>
                      <div class="academic-cell">
                        <span
                          class="neet-badge"
                          [class.neet-qualified]="lead.academic_profile.neet_status === 'QUALIFIED'"
                          [class.neet-appearing]="lead.academic_profile.neet_status === 'APPEARING'"
                        >
                          NEET: {{ lead.academic_profile.neet_status || 'N/A' }}
                          @if (lead.academic_profile.neet_score) {
                            ({{ lead.academic_profile.neet_score }})
                          }
                        </span>
                        <span class="pcb-subtext">
                          12th PCB: {{ lead.academic_profile.twelfth_pcb_percentage ?? '—' }}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <div class="countries-cell">
                        @for (country of lead.target_preferences.preferred_countries.slice(0, 2); track country) {
                          <span class="country-pill">{{ country }}</span>
                        }
                        @if (lead.target_preferences.preferred_countries.length > 2) {
                          <span class="country-pill-more">+{{ lead.target_preferences.preferred_countries.length - 2 }}</span>
                        }
                      </div>
                    </td>
                    <td>
                      @if (lead.student_consent.is_consented) {
                        <span class="consent-pill consent-active" title="Representation consent signed">
                          ✓ Consented
                        </span>
                      } @else {
                        <span class="consent-pill consent-revoked" title="Consent revoked">
                          ✗ Revoked
                        </span>
                      }
                    </td>
                    <td>
                      <span class="badge" [ngClass]="getStatusBadgeClass(lead.lead_status)">
                        {{ formatStatus(lead.lead_status) }}
                      </span>
                    </td>
                    <td>
                      <div class="actions-cell">
                        <a [routerLink]="['/agencies/leads', lead.lead_id]" class="btn-action" title="View Dossier">
                          View Dossier
                        </a>
                        <a
                          [routerLink]="['/agencies/applications/create']"
                          [queryParams]="{ leadId: lead.lead_id }"
                          class="btn-action-primary"
                          title="Apply to University"
                        >
                          Apply
                        </a>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination Bar -->
          <div class="pagination-bar">
            <span class="page-info">
              Showing {{ (currentPage() - 1) * limit() + 1 }} to {{ getMin(currentPage() * limit(), total()) }} of {{ total() }} student leads
            </span>
            <div class="page-buttons">
              <button
                class="btn-page"
                [disabled]="currentPage() === 1"
                (click)="onPageChange(currentPage() - 1)"
              >
                Previous
              </button>
              <span class="current-page-badge">Page {{ currentPage() }} of {{ totalPages() }}</span>
              <button
                class="btn-page"
                [disabled]="currentPage() >= totalPages()"
                (click)="onPageChange(currentPage() + 1)"
              >
                Next
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .lead-page {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 16px;

      .page-title {
        font-size: 1.55rem;
        font-weight: 700;
        color: #0f172a;
        margin: 0 0 4px;
      }

      .page-subtitle {
        font-size: 0.88rem;
        color: #64748b;
        margin: 0;
      }
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 16px;
      border-radius: 8px;
      font-size: 0.86rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: none;
      transition: all 0.15s ease;

      &.btn-primary {
        background: linear-gradient(135deg, #2563eb, #1d4ed8);
        color: #ffffff;
        box-shadow: 0 2px 8px rgba(37, 99, 235, 0.25);
        &:hover { filter: brightness(1.05); }
      }
    }

    .card {
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
    }

    .filter-toolbar {
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;

      .search-box {
        flex: 1;
        min-width: 280px;
        position: relative;
        display: flex;
        align-items: center;

        .search-icon {
          position: absolute;
          left: 12px;
          color: #94a3b8;
        }

        .search-input {
          width: 100%;
          padding: 9px 12px 9px 38px;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          font-size: 0.88rem;
          box-sizing: border-box;

          &:focus {
            outline: none;
            border-color: #2563eb;
            box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
          }
        }
      }

      .toolbar-selects {
        display: flex;
        align-items: center;
        gap: 10px;

        .select-control {
          padding: 9px 14px;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          font-size: 0.86rem;
          color: #334155;
          background-color: #ffffff;
          &:focus {
            outline: none;
            border-color: #2563eb;
          }
        }
      }
    }

    .table-card {
      padding: 0;
      overflow: hidden;
    }

    .table-responsive {
      width: 100%;
      overflow-x: auto;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.86rem;

      th {
        background-color: #f8fafc;
        color: #64748b;
        font-weight: 600;
        padding: 12px 18px;
        border-bottom: 1px solid #e2e8f0;
        font-size: 0.76rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      td {
        padding: 14px 18px;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: middle;
      }

      tr:hover td {
        background-color: #f8fafc;
      }
    }

    .name-cell {
      display: flex;
      flex-direction: column;
      strong { color: #0f172a; font-weight: 600; }
      .subtext { font-size: 0.76rem; color: #64748b; }
    }

    .mono-id {
      font-family: monospace;
      font-size: 0.78rem;
      background-color: #f1f5f9;
      color: #334155;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .academic-cell {
      display: flex;
      flex-direction: column;
      gap: 3px;

      .neet-badge {
        display: inline-block;
        font-size: 0.72rem;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 4px;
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

      .pcb-subtext {
        font-size: 0.74rem;
        color: #64748b;
      }
    }

    .countries-cell {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;

      .country-pill {
        font-size: 0.72rem;
        background-color: #f1f5f9;
        color: #334155;
        padding: 2px 6px;
        border-radius: 4px;
      }
      .country-pill-more {
        font-size: 0.72rem;
        color: #64748b;
      }
    }

    .consent-pill {
      font-size: 0.72rem;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 9999px;

      &.consent-active {
        background-color: #ecfdf5;
        color: #059669;
        border: 1px solid #a7f3d0;
      }

      &.consent-revoked {
        background-color: #fef2f2;
        color: #dc2626;
        border: 1px solid #fecaca;
      }
    }

    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 9999px;
      font-size: 0.72rem;
      font-weight: 600;

      &.badge-success { background-color: #ecfdf5; color: #059669; }
      &.badge-primary { background-color: #eff6ff; color: #2563eb; }
      &.badge-warning { background-color: #fffbeb; color: #d97706; }
      &.badge-danger { background-color: #fef2f2; color: #dc2626; }
      &.badge-neutral { background-color: #f1f5f9; color: #475569; }
    }

    .actions-cell {
      display: flex;
      align-items: center;
      gap: 8px;

      .btn-action {
        font-size: 0.8rem;
        color: #2563eb;
        text-decoration: none;
        font-weight: 600;
        padding: 4px 8px;
        border-radius: 6px;
        background-color: #eff6ff;
        &:hover { background-color: #dbeafe; }
      }

      .btn-action-primary {
        font-size: 0.8rem;
        color: #ffffff;
        background: #2563eb;
        text-decoration: none;
        font-weight: 600;
        padding: 4px 10px;
        border-radius: 6px;
        &:hover { background: #1d4ed8; }
      }
    }

    .pagination-bar {
      padding: 14px 20px;
      border-top: 1px solid #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: space-between;

      .page-info {
        font-size: 0.82rem;
        color: #64748b;
      }

      .page-buttons {
        display: flex;
        align-items: center;
        gap: 8px;

        .btn-page {
          padding: 6px 12px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          border-radius: 6px;
          font-size: 0.82rem;
          color: #334155;
          cursor: pointer;

          &:hover:not(:disabled) {
            background-color: #f8fafc;
          }

          &:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
        }

        .current-page-badge {
          font-size: 0.82rem;
          font-weight: 600;
          color: #1e293b;
        }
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

      .empty-icon {
        color: #cbd5e1;
      }

      h3 {
        color: #0f172a;
        margin: 0;
      }

      p {
        margin: 0;
        font-size: 0.88rem;
      }
    }

    .spinner {
      width: 24px;
      height: 24px;
      border: 3px solid #e2e8f0;
      border-top-color: #2563eb;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LeadListComponent implements OnInit {
  private readonly leadService = inject(AgencyLeadService);
  private readonly counsellorService = inject(AgencyCounsellorService);
  protected readonly tokenService = inject(AgencyTokenService);

  protected readonly leads = signal<AgencyStudentLead[]>([]);
  protected readonly counsellors = signal<CounsellorWorkloadItem[]>([]);
  protected readonly isLoading = signal(true);

  // Pagination
  protected readonly currentPage = signal(1);
  protected readonly limit = signal(15);
  protected readonly total = signal(0);
  protected readonly totalPages = signal(1);

  // Filters
  protected readonly searchControl = new FormControl('');
  protected readonly statusControl = new FormControl('');
  protected readonly counsellorControl = new FormControl('');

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

    // Subscribe to filter changes
    this.searchControl.valueChanges
      .pipe(debounceTime(350), distinctUntilChanged())
      .subscribe(() => {
        this.currentPage.set(1);
        this.fetchLeads();
      });

    this.statusControl.valueChanges.subscribe(() => {
      this.currentPage.set(1);
      this.fetchLeads();
    });

    this.counsellorControl.valueChanges.subscribe(() => {
      this.currentPage.set(1);
      this.fetchLeads();
    });

    this.fetchLeads();
  }

  fetchLeads(): void {
    this.isLoading.set(true);

    const params = {
      page: this.currentPage(),
      limit: this.limit(),
      search: this.searchControl.value?.trim() || undefined,
      lead_status: this.statusControl.value || undefined,
      counsellor_id: this.counsellorControl.value || undefined
    };

    this.leadService.listLeads(params).subscribe({
      next: (res) => {
        if (res.data) {
          this.leads.set(res.data.leads || []);
          this.total.set(res.data.total);
          this.totalPages.set(res.data.totalPages || 1);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.fetchLeads();
  }

  getStatusBadgeClass(status?: string): string {
    switch (status) {
      case 'admitted':
        return 'badge-success';
      case 'application_submitted':
      case 'shortlisted':
        return 'badge-primary';
      case 'counseling':
      case 'documents_pending':
        return 'badge-warning';
      case 'inactive':
        return 'badge-danger';
      default:
        return 'badge-neutral';
    }
  }

  formatStatus(status?: string): string {
    if (!status) return 'NEW';
    return status.replace(/_/g, ' ').toUpperCase();
  }

  getMin(a: number, b: number): number {
    return Math.min(a, b);
  }
}
