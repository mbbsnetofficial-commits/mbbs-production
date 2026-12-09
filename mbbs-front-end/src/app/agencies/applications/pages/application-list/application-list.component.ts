import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { AgencyApplicationService } from '../../../services/agency-application.service';
import { ApplicationStatus, UniversityApplication } from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-application-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="application-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <h1 class="page-title">University Applications Pipeline</h1>
          <p class="page-subtitle">Track student admissions dossiers from checklist compilation to university submission and offer receipt.</p>
        </div>
        <div class="header-actions">
          <a routerLink="/agencies/applications/create" class="btn btn-primary">
            <app-icon name="plus" [size]="16"></app-icon>
            <span>New Application</span>
          </a>
        </div>
      </div>

      <!-- Pipeline Tabs -->
      <div class="pipeline-tabs">
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedTab() === 'all'"
          (click)="selectTab('all')"
        >
          All Applications
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedTab() === 'documents_pending'"
          (click)="selectTab('documents_pending')"
        >
          Documents Pending
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedTab() === 'under_internal_review'"
          (click)="selectTab('under_internal_review')"
        >
          Under Review
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedTab() === 'submitted'"
          (click)="selectTab('submitted')"
        >
          Submitted to University
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedTab() === 'offer_received'"
          (click)="selectTab('offer_received')"
        >
          Offers Issued
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedTab() === 'admission_confirmed'"
          (click)="selectTab('admission_confirmed')"
        >
          Confirmed Admissions
        </button>
      </div>

      <!-- Search Toolbar -->
      <div class="filter-toolbar card">
        <div class="search-box">
          <app-icon name="search" [size]="18" class="search-icon"></app-icon>
          <input
            type="text"
            [formControl]="searchControl"
            placeholder="Search by university name, application ID, or student lead ID..."
            class="search-input"
          />
        </div>
      </div>

      <!-- Applications Table Card -->
      <div class="card table-card">
        @if (isLoading()) {
          <div class="loading-state">
            <span class="spinner"></span>
            <span>Loading application pipeline dossiers...</span>
          </div>
        } @else if (applications().length === 0) {
          <div class="empty-state">
            <app-icon name="graduation-cap" [size]="48" class="empty-icon"></app-icon>
            <h3>No applications in this stage</h3>
            <p>You can create a new university application for any registered candidate.</p>
            <a routerLink="/agencies/applications/create" class="btn btn-primary">Create Application</a>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Student Dossier</th>
                  <th>University & Program</th>
                  <th>Target Intake</th>
                  <th>Checklist Progress</th>
                  <th>Stage</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                @for (app of applications(); track app.application_id) {
                  <tr>
                    <td>
                      <span class="mono-id">{{ app.application_id }}</span>
                    </td>
                    <td>
                      <div class="student-cell">
                        <a [routerLink]="['/agencies/leads', app.student_lead_id]" class="lead-link">
                          {{ app.student_lead_id }}
                        </a>
                      </div>
                    </td>
                    <td>
                      <div class="uni-cell">
                        <strong>{{ app.university_name }}</strong>
                        <span class="course-text">{{ app.course_name }} ({{ app.country }})</span>
                      </div>
                    </td>
                    <td>{{ app.intake }}</td>
                    <td>
                      <div class="progress-cell">
                        <div class="progress-bar-bg">
                          <div
                            class="progress-bar-fill"
                            [style.width.%]="getChecklistProgress(app)"
                          ></div>
                        </div>
                        <span class="progress-text">
                          {{ getVerifiedDocsCount(app) }}/{{ app.document_checklist.length }} verified
                        </span>
                      </div>
                    </td>
                    <td>
                      <span class="badge" [ngClass]="getStatusBadgeClass(app.status)">
                        {{ formatStatus(app.status) }}
                      </span>
                    </td>
                    <td>
                      <a [routerLink]="['/agencies/applications', app.application_id]" class="btn-inspect">
                        Manage Dossier →
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination Bar -->
          <div class="pagination-bar">
            <span class="page-info">
              Showing {{ (currentPage() - 1) * limit() + 1 }} to {{ getMin(currentPage() * limit(), total()) }} of {{ total() }} applications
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
    .application-page {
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

    .pipeline-tabs {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 2px;

      .tab-btn {
        padding: 8px 14px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        font-size: 0.82rem;
        font-weight: 600;
        color: #64748b;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.15s ease;

        &:hover {
          background-color: #f8fafc;
          color: #0f172a;
        }

        &.active {
          background: #2563eb;
          color: #ffffff;
          border-color: #2563eb;
          box-shadow: 0 2px 6px rgba(37, 99, 235, 0.25);
        }
      }
    }

    .card {
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
    }

    .filter-toolbar {
      padding: 12px 18px;

      .search-box {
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
    }

    .table-card {
      padding: 0;
      overflow: hidden;
    }

    .table-responsive { width: 100%; overflow-x: auto; }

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

      tr:hover td { background-color: #f8fafc; }
    }

    .mono-id {
      font-family: monospace;
      font-size: 0.78rem;
      background-color: #f1f5f9;
      color: #334155;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .lead-link {
      font-family: monospace;
      font-size: 0.8rem;
      color: #2563eb;
      font-weight: 600;
      text-decoration: none;
      &:hover { text-decoration: underline; }
    }

    .uni-cell {
      display: flex;
      flex-direction: column;
      strong { color: #0f172a; font-weight: 600; }
      .course-text { font-size: 0.76rem; color: #64748b; }
    }

    .progress-cell {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: 120px;

      .progress-bar-bg {
        height: 6px;
        background-color: #e2e8f0;
        border-radius: 9999px;
        overflow: hidden;

        .progress-bar-fill {
          height: 100%;
          background: #10b981;
          border-radius: 9999px;
        }
      }

      .progress-text {
        font-size: 0.72rem;
        color: #64748b;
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

    .btn-inspect {
      font-size: 0.8rem;
      color: #2563eb;
      text-decoration: none;
      font-weight: 600;
      padding: 5px 10px;
      background: #eff6ff;
      border-radius: 6px;
      &:hover { background: #dbeafe; }
    }

    .pagination-bar {
      padding: 14px 20px;
      border-top: 1px solid #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: space-between;

      .page-info { font-size: 0.82rem; color: #64748b; }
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
          &:disabled { opacity: 0.5; cursor: not-allowed; }
        }
        .current-page-badge { font-size: 0.82rem; font-weight: 600; color: #1e293b; }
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

      &.btn-primary {
        background: linear-gradient(135deg, #2563eb, #1d4ed8);
        color: #ffffff;
        box-shadow: 0 2px 8px rgba(37, 99, 235, 0.25);
        &:hover { filter: brightness(1.05); }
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
      .empty-icon { color: #cbd5e1; }
      h3 { margin: 0; color: #0f172a; }
      p { margin: 0; font-size: 0.88rem; }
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
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ApplicationListComponent implements OnInit {
  private readonly appService = inject(AgencyApplicationService);

  protected readonly applications = signal<UniversityApplication[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly selectedTab = signal<string>('all');

  // Pagination
  protected readonly currentPage = signal(1);
  protected readonly limit = signal(15);
  protected readonly total = signal(0);
  protected readonly totalPages = signal(1);

  // Search
  protected readonly searchControl = new FormControl('');

  ngOnInit(): void {
    this.searchControl.valueChanges
      .pipe(debounceTime(350), distinctUntilChanged())
      .subscribe(() => {
        this.currentPage.set(1);
        this.fetchApplications();
      });

    this.fetchApplications();
  }

  selectTab(tab: string): void {
    this.selectedTab.set(tab);
    this.currentPage.set(1);
    this.fetchApplications();
  }

  fetchApplications(): void {
    this.isLoading.set(true);

    const statusParam = this.selectedTab() === 'all' ? undefined : this.selectedTab();
    const params = {
      page: this.currentPage(),
      limit: this.limit(),
      search: this.searchControl.value?.trim() || undefined,
      status: statusParam
    };

    this.appService.listApplications(params).subscribe({
      next: (res) => {
        if (res.data) {
          this.applications.set(res.data.applications || []);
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
    this.fetchApplications();
  }

  getVerifiedDocsCount(app: UniversityApplication): number {
    return app.document_checklist?.filter((d) => d.verification_status === 'verified').length || 0;
  }

  getChecklistProgress(app: UniversityApplication): number {
    if (!app.document_checklist || app.document_checklist.length === 0) return 0;
    const verified = this.getVerifiedDocsCount(app);
    return Math.round((verified / app.document_checklist.length) * 100);
  }

  getStatusBadgeClass(status?: string): string {
    switch (status) {
      case 'admission_confirmed':
      case 'offer_accepted':
        return 'badge-success';
      case 'submitted':
      case 'university_acknowledged':
      case 'conditional_offer':
      case 'offer_received':
        return 'badge-primary';
      case 'documents_pending':
      case 'under_internal_review':
        return 'badge-warning';
      case 'rejected':
      case 'cancelled':
        return 'badge-danger';
      default:
        return 'badge-neutral';
    }
  }

  formatStatus(status?: string): string {
    if (!status) return 'DRAFT';
    return status.replace(/_/g, ' ').toUpperCase();
  }

  getMin(a: number, b: number): number {
    return Math.min(a, b);
  }
}
