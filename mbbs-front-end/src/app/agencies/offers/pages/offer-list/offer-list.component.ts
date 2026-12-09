import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AgencyOfferService } from '../../../services/agency-offer.service';
import { ApplicationOffer, OfferStatus } from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-offer-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="offers-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <h1 class="page-title">University Offers & Admissions</h1>
          <p class="page-subtitle">Manage issued admission letters, conditional requirements, signed acceptances, and seat confirmation deposits.</p>
        </div>
      </div>

      <!-- Filter Tabs -->
      <div class="filter-tabs">
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedStatus() === 'all'"
          (click)="onFilterChange('all')"
        >
          All Offers
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedStatus() === 'issued'"
          (click)="onFilterChange('issued')"
        >
          Awaiting Acceptance
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedStatus() === 'accepted'"
          (click)="onFilterChange('accepted')"
        >
          Accepted (Deposit Pending)
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="selectedStatus() === 'confirmed'"
          (click)="onFilterChange('confirmed')"
        >
          Confirmed Admissions
        </button>
      </div>

      <!-- Table Card -->
      <div class="card table-card">
        @if (isLoading()) {
          <div class="loading-state">
            <span class="spinner"></span>
            <span>Loading admission offers...</span>
          </div>
        } @else if (offers().length === 0) {
          <div class="empty-state">
            <app-icon name="sparkles" [size]="48" class="empty-icon"></app-icon>
            <h3>No admission offers found</h3>
            <p>University admission letters will appear here once issued by admissions desks.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Offer ID</th>
                  <th>Student Lead</th>
                  <th>University & Course</th>
                  <th>Offer Type</th>
                  <th>Annual Tuition</th>
                  <th>Expires In</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                @for (offer of offers(); track offer.offer_id) {
                  <tr>
                    <td>
                      <span class="mono-id">{{ offer.offer_id }}</span>
                    </td>
                    <td>
                      <a [routerLink]="['/agencies/leads', offer.student_lead_id]" class="lead-link">
                        {{ offer.student_lead_id }}
                      </a>
                    </td>
                    <td>
                      <div class="uni-cell">
                        <strong>{{ offer.university_name }}</strong>
                        <span class="subtext">{{ offer.course_name }} ({{ offer.intake }})</span>
                      </div>
                    </td>
                    <td>
                      <span
                        class="type-pill"
                        [class.type-unconditional]="offer.offer_type === 'unconditional'"
                      >
                        {{ offer.offer_type.toUpperCase() }}
                      </span>
                    </td>
                    <td>
                      <span class="tuition-text">
                        \${{ offer.financials.annual_tuition_fee || 0 }} {{ offer.financials.tuition_fee_currency || 'USD' }}
                      </span>
                    </td>
                    <td>
                      <span
                        class="expiry-pill"
                        [class.expired]="isExpired(offer.offer_letter.expiry_date)"
                      >
                        {{ formatExpiry(offer.offer_letter.expiry_date) }}
                      </span>
                    </td>
                    <td>
                      <span class="badge" [ngClass]="getStatusBadgeClass(offer.status)">
                        {{ offer.status.toUpperCase() }}
                      </span>
                    </td>
                    <td>
                      <a [routerLink]="['/agencies/offers', offer.offer_id]" class="btn-inspect">
                        Review Offer →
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
  `,
  styles: [`
    .offers-page {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header {
      display: flex;
      flex-direction: column;
      gap: 4px;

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

    .filter-tabs {
      display: flex;
      gap: 6px;
      overflow-x: auto;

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
        padding: 12px 18px;
        background: #f8fafc;
        color: #64748b;
        font-weight: 600;
        font-size: 0.76rem;
        text-transform: uppercase;
        border-bottom: 1px solid #e2e8f0;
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
      background: #f1f5f9;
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
      .subtext { font-size: 0.76rem; color: #64748b; }
    }

    .type-pill {
      font-size: 0.72rem;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 4px;
      background: #fffbeb;
      color: #d97706;

      &.type-unconditional {
        background: #ecfdf5;
        color: #059669;
      }
    }

    .tuition-text {
      font-weight: 600;
      color: #0f172a;
    }

    .expiry-pill {
      font-size: 0.74rem;
      padding: 2px 6px;
      border-radius: 4px;
      background: #eff6ff;
      color: #2563eb;
      font-weight: 500;

      &.expired {
        background: #fef2f2;
        color: #dc2626;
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
      &.badge-danger { background: #fef2f2; color: #dc2626; }
      &.badge-neutral { background: #f1f5f9; color: #475569; }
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
export class OfferListComponent implements OnInit {
  private readonly offerService = inject(AgencyOfferService);

  protected readonly offers = signal<ApplicationOffer[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly selectedStatus = signal<string>('all');

  ngOnInit(): void {
    this.fetchOffers();
  }

  onFilterChange(status: string): void {
    this.selectedStatus.set(status);
    this.fetchOffers();
  }

  fetchOffers(): void {
    this.isLoading.set(true);
    const statusParam = this.selectedStatus() === 'all' ? undefined : this.selectedStatus();

    this.offerService.listOffers({ status: statusParam, limit: 30 }).subscribe({
      next: (res) => {
        if (res.data?.offers) {
          this.offers.set(res.data.offers);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  isExpired(expiryDate?: string | Date): boolean {
    if (!expiryDate) return false;
    return new Date(expiryDate).getTime() < Date.now();
  }

  formatExpiry(expiryDate?: string | Date): string {
    if (!expiryDate) return 'No deadline';
    const exp = new Date(expiryDate);
    const diff = exp.getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return 'Expired';
    if (days === 0) return 'Expires today';
    return `${days} days left`;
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
