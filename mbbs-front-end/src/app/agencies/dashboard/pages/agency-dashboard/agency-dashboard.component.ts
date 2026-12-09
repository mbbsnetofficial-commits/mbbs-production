import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AgencyWorkspaceService } from '../../../services/agency-workspace.service';
import { AgencyLeadService } from '../../../services/agency-lead.service';
import { AgencyApplicationService } from '../../../services/agency-application.service';
import { AgencyOfferService } from '../../../services/agency-offer.service';
import { AgencyTokenService } from '../../../services/agency-token.service';
import {
  AgencyDashboardSummary,
  AgencyStudentLead,
  ApplicationOffer,
  UniversityApplication
} from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgencyAuthService } from '../../../services/agency-auth.service';

@Component({
  selector: 'app-agency-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, Icon],
  templateUrl: './agency-dashboard.component.html',
  styleUrl: './agency-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgencyDashboardComponent implements OnInit {
  private readonly workspaceService = inject(AgencyWorkspaceService);
  private readonly leadService = inject(AgencyLeadService);
  private readonly appService = inject(AgencyApplicationService);
  private readonly offerService = inject(AgencyOfferService);
  private readonly authService = inject(AgencyAuthService);
  protected readonly tokenService = inject(AgencyTokenService);

  protected readonly isLoading = signal(true);
  protected readonly summary = signal<AgencyDashboardSummary | null>(null);
  protected readonly recentLeads = signal<AgencyStudentLead[]>([]);
  protected readonly recentApplications = signal<UniversityApplication[]>([]);
  protected readonly offers = signal<ApplicationOffer[]>([]);

  // KPI counts
  protected readonly totalLeadsCount = signal(0);
  protected readonly activeAppsCount = signal(0);
  protected readonly issuedOffersCount = signal(0);
  protected readonly confirmedAdmissionsCount = signal(0);

  // Invite modal state
  protected readonly inviteModalOpen = signal(false);
  protected readonly inviteSubmitting = signal(false);
  protected readonly inviteSuccessMessage = signal<string | null>(null);
  protected readonly inviteErrorMessage = signal<string | null>(null);

  protected readonly inviteForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    full_name: new FormControl('', [Validators.required]),
    role: new FormControl('AGENCY_COUNSELOR', [Validators.required]),
    phone: new FormControl(''),
    designation: new FormControl('Education Counsellor')
  });

  protected readonly currentAgency = this.tokenService.currentAgency;
  protected readonly currentUser = this.tokenService.currentUser;

  protected readonly isOwnerOrAdmin = computed(() => {
    const role = this.currentUser()?.role;
    return role === 'AGENCY_OWNER' || role === 'AGENCY_ADMIN';
  });

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading.set(true);

    // 1. Fetch dashboard summary
    this.workspaceService.getDashboard().subscribe({
      next: (res) => {
        if (res.data?.dashboard) {
          this.summary.set(res.data.dashboard);
        }
      },
      error: () => {}
    });

    // 2. Fetch leads
    this.leadService.listLeads({ limit: 5 }).subscribe({
      next: (res) => {
        if (res.data) {
          this.totalLeadsCount.set(res.data.total);
          this.recentLeads.set(res.data.leads || []);
        }
      },
      error: () => {}
    });

    // 3. Fetch applications
    this.appService.listApplications({ limit: 5 }).subscribe({
      next: (res) => {
        if (res.data) {
          this.activeAppsCount.set(res.data.total);
          this.recentApplications.set(res.data.applications || []);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });

    // 4. Fetch offers
    this.offerService.listOffers({ limit: 10 }).subscribe({
      next: (res) => {
        if (res.data) {
          const list = res.data.offers || [];
          this.offers.set(list);
          this.issuedOffersCount.set(res.data.total);
          const confirmed = list.filter((o) => o.status === 'confirmed').length;
          this.confirmedAdmissionsCount.set(confirmed);
        }
      },
      error: () => {}
    });
  }

  openInviteModal(): void {
    this.inviteModalOpen.set(true);
    this.inviteSuccessMessage.set(null);
    this.inviteErrorMessage.set(null);
    this.inviteForm.reset({
      role: 'AGENCY_COUNSELOR',
      designation: 'Education Counsellor'
    });
  }

  closeInviteModal(): void {
    this.inviteModalOpen.set(false);
  }

  submitInvite(): void {
    if (this.inviteForm.invalid) {
      this.inviteForm.markAllAsTouched();
      return;
    }

    this.inviteSubmitting.set(true);
    this.inviteSuccessMessage.set(null);
    this.inviteErrorMessage.set(null);

    const val = this.inviteForm.getRawValue();

    this.authService
      .requestCredentials({
        email: val.email!.trim(),
        full_name: val.full_name!.trim(),
        role: val.role as any,
        phone: val.phone?.trim(),
        designation: val.designation?.trim()
      })
      .subscribe({
        next: (res) => {
          this.inviteSubmitting.set(false);
          this.inviteSuccessMessage.set(
            `Invitation generated for ${val.email}. Activation link: ${res.data?.invite_link || 'Dispatched via email.'}`
          );
        },
        error: (err) => {
          this.inviteSubmitting.set(false);
          this.inviteErrorMessage.set(err.error?.message || 'Failed to dispatch invitation.');
        }
      });
  }

  getStatusClass(status?: string): string {
    switch (status) {
      case 'admitted':
      case 'verified':
      case 'confirmed':
        return 'badge-success';
      case 'application_submitted':
      case 'submitted':
      case 'under_review':
        return 'badge-primary';
      case 'documents_pending':
      case 'counseling':
        return 'badge-warning';
      case 'rejected':
      case 'cancelled':
        return 'badge-danger';
      default:
        return 'badge-neutral';
    }
  }

  formatStatus(status?: string): string {
    if (!status) return 'Unknown';
    return status.replace(/_/g, ' ').toUpperCase();
  }
}
