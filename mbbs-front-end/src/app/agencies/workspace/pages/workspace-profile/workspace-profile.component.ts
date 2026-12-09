import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgencyWorkspaceService } from '../../../services/agency-workspace.service';
import { AgencyTokenService } from '../../../services/agency-token.service';
import { AgencyProfile, KycDocument, KycDocumentType } from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-workspace-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Icon],
  template: `
    <div class="workspace-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <h1 class="page-title">Agency Workspace & KYC Verification</h1>
          <p class="page-subtitle">Verify business registration credentials, manage corporate legal profile, and view KYC audit status.</p>
        </div>
        <div class="header-actions">
          <button type="button" class="btn btn-primary" (click)="openUploadModal()">
            <app-icon name="plus" [size]="16"></app-icon>
            <span>Upload KYC Document</span>
          </button>
        </div>
      </div>

      @if (isLoading()) {
        <div class="loading-state card">
          <span class="spinner"></span>
          <span>Loading agency workspace profile...</span>
        </div>
      } @else if (agency()) {
        <!-- Verification Banner -->
        <div
          class="kyc-banner"
          [class.verified]="agency()!.verification_status === 'verified'"
          [class.under-review]="agency()!.verification_status === 'under_review'"
          [class.pending]="agency()!.verification_status === 'pending_verification'"
        >
          <div class="banner-icon">
            <app-icon
              [name]="agency()!.verification_status === 'verified' ? 'check' : 'clock'"
              [size]="24"
            ></app-icon>
          </div>
          <div class="banner-body">
            <h3>Verification Status: {{ agency()!.verification_status ? agency()!.verification_status.toUpperCase() : 'PENDING' }}</h3>
            <p>
              @if (agency()!.verification_status === 'verified') {
                Your agency account is fully verified. You can submit student dossiers to universities and participate in bilateral commission agreements.
              } @else if (agency()!.verification_status === 'under_review') {
                Our compliance team is reviewing your uploaded business documents. Verification will complete within 24-48 business hours.
              } @else {
                Upload your Business License, Incorporation Certificate, or Director ID to unlock university collaborations.
              }
            </p>
          </div>
        </div>

        <!-- 2-Column Info Grid -->
        <div class="profile-grid">
          <!-- Corporate Profile Card -->
          <div class="card profile-panel">
            <div class="panel-header">
              <app-icon name="categories" [size]="18" class="panel-icon"></app-icon>
              <h3>Corporate Entity Information</h3>
            </div>
            <div class="panel-body">
              <div class="info-row">
                <span class="lbl">Legal Business Name</span>
                <span class="val">{{ agency()!.legal_business_name }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Brand / Trading Name</span>
                <span class="val highlight">{{ agency()!.brand_name }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Agency ID</span>
                <span class="val font-mono">{{ agency()!.agency_id }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Registration / CIN Number</span>
                <span class="val">{{ agency()!.registration_number || 'Not provided' }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Tax ID / GST / VAT</span>
                <span class="val">{{ agency()!.tax_id || 'Not provided' }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Jurisdiction</span>
                <span class="val">{{ agency()!.city }}, {{ agency()!.country }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Registered Office Address</span>
                <span class="val">{{ agency()!.address || 'Not specified' }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Official Website</span>
                <span class="val">
                  @if (agency()!.website) {
                    <a [href]="agency()!.website" target="_blank" class="web-link">{{ agency()!.website }}</a>
                  } @else {
                    Not specified
                  }
                </span>
              </div>
            </div>
          </div>

          <!-- Primary Contact Card -->
          <div class="card profile-panel">
            <div class="panel-header">
              <app-icon name="authors" [size]="18" class="panel-icon"></app-icon>
              <h3>Primary Contact / Agency Director</h3>
            </div>
            <div class="panel-body">
              <div class="info-row">
                <span class="lbl">Director / Contact Name</span>
                <span class="val">{{ agency()!.primary_contact.name }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Official Work Email</span>
                <span class="val">{{ agency()!.primary_contact.email }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Direct Phone</span>
                <span class="val">{{ agency()!.primary_contact.phone }}</span>
              </div>
              <div class="info-row">
                <span class="lbl">Designation</span>
                <span class="val">{{ agency()!.primary_contact.designation || 'Director / Founder' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- KYC Documents Table Card -->
        <div class="card panel-card">
          <div class="panel-header-row">
            <div class="panel-title-group">
              <app-icon name="bookmark" [size]="18" class="panel-icon"></app-icon>
              <h3>Uploaded KYC Compliance Documents ({{ kycDocs().length }})</h3>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" (click)="openUploadModal()">
              <app-icon name="plus" [size]="14"></app-icon>
              <span>Add Document</span>
            </button>
          </div>

          <div class="panel-body">
            @if (kycDocs().length === 0) {
              <div class="empty-substate">
                <p>No KYC documents uploaded yet. Upload corporate registration files for account verification.</p>
                <button type="button" class="btn btn-sm btn-primary" (click)="openUploadModal()">Upload First Document</button>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Document Title</th>
                      <th>Category</th>
                      <th>Uploaded On</th>
                      <th>Verification Status</th>
                      <th>File Link</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (doc of kycDocs(); track doc._id || doc.file_url) {
                      <tr>
                        <td><strong>{{ doc.title }}</strong></td>
                        <td><span class="doc-pill">{{ doc.document_type }}</span></td>
                        <td>{{ doc.uploaded_at | date:'mediumDate' }}</td>
                        <td>
                          <span
                            class="badge"
                            [class.badge-success]="doc.verified_at"
                            [class.badge-warning]="!doc.verified_at"
                          >
                            {{ doc.verified_at ? 'VERIFIED' : 'UNDER REVIEW' }}
                          </span>
                        </td>
                        <td>
                          <a [href]="doc.file_url" target="_blank" class="file-link">
                            View Document ↗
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
      }

      <!-- Upload KYC Modal -->
      @if (uploadModalOpen()) {
        <div class="modal-backdrop" (click)="closeUploadModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Upload KYC Compliance Document</h3>
              <button class="modal-close-btn" type="button" (click)="closeUploadModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <form [formGroup]="uploadForm" (ngSubmit)="submitKyc()" class="modal-form">
              <div class="form-group">
                <label class="form-label required">Document Classification</label>
                <select formControlName="document_type" class="form-control">
                  <option value="BUSINESS_LICENSE">Business Registration License</option>
                  <option value="CERTIFICATE_OF_INCORPORATION">Certificate of Incorporation (COI)</option>
                  <option value="TAX_REGISTRATION">Tax Registration Certificate (GST/VAT)</option>
                  <option value="DIRECTOR_ID">Authorized Director ID / Passport</option>
                  <option value="ACCREDITATION_CERTIFICATE">Educational Accreditation Certificate</option>
                  <option value="OTHER">Other Proof Document</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label required">Document Title</label>
                <input
                  type="text"
                  formControlName="title"
                  class="form-control"
                  placeholder="e.g. Certificate of Incorporation 2026"
                />
              </div>

              <div class="form-group">
                <label class="form-label required">Document File URL</label>
                <input
                  type="url"
                  formControlName="file_url"
                  class="form-control"
                  placeholder="https://storage.mbbs.net/kyc/..."
                />
              </div>

              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" (click)="closeUploadModal()">Cancel</button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="uploadForm.invalid || isUploading()"
                >
                  {{ isUploading() ? 'Submitting...' : 'Submit for Verification' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .workspace-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header {
      display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px;
      .page-title { font-size: 1.55rem; font-weight: 700; color: #0f172a; margin: 0; }
      .page-subtitle { font-size: 0.88rem; color: #64748b; margin: 0; }
    }

    .kyc-banner {
      display: flex; align-items: flex-start; gap: 14px; padding: 18px 20px; border-radius: 12px;
      &.verified { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; .banner-icon { color: #059669; } }
      &.under-review { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; .banner-icon { color: #2563eb; } }
      &.pending { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; .banner-icon { color: #d97706; } }

      .banner-body {
        h3 { margin: 0 0 4px; font-size: 1rem; font-weight: 700; }
        p { margin: 0; font-size: 0.86rem; line-height: 1.45; }
      }
    }

    .card { background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03); }

    .profile-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 18px;
      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    .profile-panel {
      padding: 20px; display: flex; flex-direction: column; gap: 14px;
      .panel-header {
        display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #f1f5f9; padding-bottom: 10px;
        .panel-icon { color: #2563eb; }
        h3 { font-size: 0.98rem; font-weight: 700; color: #0f172a; margin: 0; }
      }
      .panel-body {
        display: flex; flex-direction: column; gap: 12px;
        .info-row {
          display: flex; justify-content: space-between; align-items: center; font-size: 0.85rem;
          .lbl { color: #64748b; }
          .val {
            color: #0f172a; font-weight: 600;
            &.highlight { color: #2563eb; }
            &.font-mono { font-family: monospace; font-size: 0.8rem; }
          }
        }
      }
    }

    .panel-card {
      padding: 0; overflow: hidden;
      .panel-header-row {
        padding: 16px 20px; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; justify-content: space-between;
        .panel-title-group {
          display: flex; align-items: center; gap: 8px;
          .panel-icon { color: #2563eb; }
          h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }
        }
      }
      .panel-body { padding: 20px; }
    }

    .table-responsive { width: 100%; overflow-x: auto; }
    .data-table {
      width: 100%; border-collapse: collapse; font-size: 0.85rem;
      th { padding: 10px 14px; background: #f8fafc; color: #64748b; font-size: 0.75rem; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; }
      td { padding: 12px 14px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    }

    .doc-pill { font-size: 0.72rem; font-family: monospace; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; color: #475569; }
    .file-link { font-size: 0.8rem; color: #2563eb; font-weight: 600; text-decoration: none; &:hover { text-decoration: underline; } }
    .web-link { color: #2563eb; text-decoration: none; &:hover { text-decoration: underline; } }

    .badge {
      display: inline-block; padding: 3px 8px; border-radius: 9999px; font-size: 0.72rem; font-weight: 600;
      &.badge-success { background: #ecfdf5; color: #059669; }
      &.badge-warning { background: #fffbeb; color: #d97706; }
    }

    .btn {
      display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 6px; font-size: 0.84rem; font-weight: 600; cursor: pointer; border: none;
      &.btn-primary { background: #2563eb; color: #ffffff; &:hover { background: #1d4ed8; } }
      &.btn-secondary { background: #ffffff; border: 1px solid #cbd5e1; color: #334155; &:hover { background: #f8fafc; } }
      &.btn-sm { padding: 5px 10px; font-size: 0.78rem; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }

    .empty-substate { padding: 30px; text-align: center; color: #64748b; font-size: 0.86rem; display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .loading-state { padding: 60px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: #64748b; }
    .spinner { width: 24px; height: 24px; border: 3px solid #e2e8f0; border-top-color: #2563eb; border-radius: 50%; animation: spin 0.8s linear infinite; }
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
      .modal-form {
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
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkspaceProfileComponent implements OnInit {
  private readonly workspaceService = inject(AgencyWorkspaceService);
  protected readonly tokenService = inject(AgencyTokenService);

  protected readonly agency = signal<AgencyProfile | null>(null);
  protected readonly kycDocs = signal<KycDocument[]>([]);
  protected readonly isLoading = signal(true);

  // Upload modal
  protected readonly uploadModalOpen = signal(false);
  protected readonly isUploading = signal(false);
  protected readonly uploadForm = new FormGroup({
    document_type: new FormControl<KycDocumentType>('BUSINESS_LICENSE', [Validators.required]),
    title: new FormControl('', [Validators.required]),
    file_url: new FormControl('', [Validators.required])
  });

  ngOnInit(): void {
    this.fetchProfile();
  }

  fetchProfile(): void {
    this.isLoading.set(true);
    this.workspaceService.getProfile().subscribe({
      next: (res) => {
        if (res.data?.agency) {
          this.agency.set(res.data.agency);
          this.kycDocs.set(res.data.agency.kyc_documents || []);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  openUploadModal(): void {
    this.uploadForm.reset({
      document_type: 'BUSINESS_LICENSE',
      title: 'Business Registration Certificate'
    });
    this.uploadModalOpen.set(true);
  }

  closeUploadModal(): void {
    this.uploadModalOpen.set(false);
  }

  submitKyc(): void {
    if (this.uploadForm.invalid) return;
    this.isUploading.set(true);

    const val = this.uploadForm.getRawValue();

    this.workspaceService
      .uploadKycDocument({
        document_type: val.document_type!,
        title: val.title!.trim(),
        file_url: val.file_url!.trim()
      })
      .subscribe({
        next: (res) => {
          this.isUploading.set(false);
          this.closeUploadModal();
          if (res.data?.agency) {
            this.agency.set(res.data.agency);
            this.kycDocs.set(res.data.agency.kyc_documents || []);
          }
        },
        error: () => {
          this.isUploading.set(false);
        }
      });
  }
}
