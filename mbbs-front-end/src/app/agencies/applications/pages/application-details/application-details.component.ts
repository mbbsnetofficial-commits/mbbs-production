import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AgencyApplicationService } from '../../../services/agency-application.service';
import { AgencyTokenService } from '../../../services/agency-token.service';
import {
  ApplicationComment,
  ApplicationStatus,
  ChecklistDocument,
  ChecklistDocumentType,
  CommentVisibility,
  UniversityApplication
} from '../../../../shared/models/b2b-api.models';
import { Icon } from '../../../../shared/ui/icon/icon';

@Component({
  selector: 'app-application-details',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="app-details-page">
      <!-- Breadcrumb & Top Bar -->
      <div class="page-topbar">
        <div class="breadcrumb">
          <a routerLink="/agencies/applications" class="breadcrumb-link">Applications</a>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">{{ app()?.application_id || 'Dossier' }}</span>
        </div>

        <div class="topbar-actions">
          @if (app()?.status === 'documents_pending' || app()?.status === 'ready_to_submit' || app()?.status === 'under_internal_review') {
            <button
              type="button"
              class="btn btn-primary"
              (click)="openSubmitModal()"
            >
              <app-icon name="sparkles" [size]="16"></app-icon>
              <span>Submit Dossier to University</span>
            </button>
          }
        </div>
      </div>

      @if (isLoading()) {
        <div class="loading-state card">
          <span class="spinner"></span>
          <span>Loading university application dossier...</span>
        </div>
      } @else if (!app()) {
        <div class="empty-state card">
          <h3>Application Dossier Not Found</h3>
          <p>The requested application could not be found.</p>
          <a routerLink="/agencies/applications" class="btn btn-secondary">Return to Pipeline</a>
        </div>
      } @else {
        <!-- Hero Application Header Card -->
        <div class="card hero-card">
          <div class="hero-left">
            <div class="uni-avatar">
              <app-icon name="graduation-cap" [size]="28"></app-icon>
            </div>
            <div class="hero-info">
              <div class="title-row">
                <h1 class="uni-name">{{ app()!.university_name }}</h1>
                <span class="badge" [ngClass]="getStatusBadgeClass(app()!.status)">
                  {{ formatStatus(app()!.status) }}
                </span>
                <span class="mono-id">{{ app()!.application_id }}</span>
              </div>
              <div class="meta-row">
                <span>{{ app()!.course_name }}</span>
                <span>•</span>
                <span>{{ app()!.country }}</span>
                <span>•</span>
                <span>Intake: <strong>{{ app()!.intake }}</strong></span>
                <span>•</span>
                <span>Candidate Lead:
                  <a [routerLink]="['/agencies/leads', app()!.student_lead_id]" class="lead-link">
                    {{ app()!.student_lead_id }}
                  </a>
                </span>
              </div>
            </div>
          </div>

          <div class="hero-right">
            <div class="stat-pill">
              <span class="stat-label">Checklist Status</span>
              <span class="stat-value">{{ verifiedCount() }}/{{ checklist().length }} Verified</span>
            </div>
          </div>
        </div>

        <!-- Document Checklist Panel -->
        <div class="card panel-card">
          <div class="panel-header-row">
            <div class="panel-title-group">
              <app-icon name="bookmark" [size]="18" class="panel-icon"></app-icon>
              <h3>Application Document Checklist</h3>
              <span class="badge-count">{{ checklist().length }} items</span>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" (click)="openUploadModal()">
              <app-icon name="plus" [size]="14"></app-icon>
              <span>Upload Document</span>
            </button>
          </div>

          <div class="panel-body">
            @if (checklist().length === 0) {
              <div class="empty-substate">
                <p>No document requirements initialized. Click "Upload Document" to attach files.</p>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Category</th>
                      <th>File Status</th>
                      <th>Verification</th>
                      <th>Audit Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (doc of checklist(); track doc._id || doc.document_type) {
                      <tr>
                        <td>
                          <div class="doc-title-cell">
                            <strong>{{ doc.title }}</strong>
                            @if (doc.is_required) {
                              <span class="required-tag">Mandatory</span>
                            }
                          </div>
                        </td>
                        <td>
                          <span class="doc-type-code">{{ doc.document_type }}</span>
                        </td>
                        <td>
                          @if (doc.file_url) {
                            <a [href]="doc.file_url" target="_blank" class="file-view-link">
                              <app-icon name="bookmark" [size]="14"></app-icon>
                              <span>{{ doc.file_name || 'View File' }}</span>
                            </a>
                          } @else {
                            <span class="text-muted">Not uploaded yet</span>
                          }
                        </td>
                        <td>
                          <span
                            class="verif-badge"
                            [class.verif-verified]="doc.verification_status === 'verified'"
                            [class.verif-rejected]="doc.verification_status === 'rejected'"
                            [class.verif-pending]="doc.verification_status === 'pending'"
                          >
                            {{ doc.verification_status ? doc.verification_status.toUpperCase() : 'PENDING' }}
                          </span>
                          @if (doc.rejection_reason) {
                            <small class="rejection-text">Reason: {{ doc.rejection_reason }}</small>
                          }
                        </td>
                        <td>
                          <div class="audit-actions">
                            <button
                              type="button"
                              class="btn-audit btn-verify"
                              title="Mark Document Verified"
                              (click)="quickVerifyDoc(doc, 'verified')"
                            >
                              ✓ Verify
                            </button>
                            <button
                              type="button"
                              class="btn-audit btn-reject"
                              title="Reject Document with Reason"
                              (click)="openRejectDocModal(doc)"
                            >
                              ✗ Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>

        <!-- Threaded Comments / Communication Panel -->
        <div class="card panel-card">
          <div class="panel-header-row">
            <div class="panel-title-group">
              <app-icon name="chat" [size]="18" class="panel-icon"></app-icon>
              <h3>Threaded Dossier Communication</h3>
            </div>
            <!-- Visibility Filter Tabs -->
            <div class="visibility-tabs">
              <button
                type="button"
                class="vis-tab"
                [class.active]="commentVisibilityFilter() === 'all'"
                (click)="setCommentFilter('all')"
              >
                All ({{ comments().length }})
              </button>
              <button
                type="button"
                class="vis-tab"
                [class.active]="commentVisibilityFilter() === 'internal'"
                (click)="setCommentFilter('internal')"
              >
                Internal Desk
              </button>
              <button
                type="button"
                class="vis-tab"
                [class.active]="commentVisibilityFilter() === 'collaboration'"
                (click)="setCommentFilter('collaboration')"
              >
                Partner Agency
              </button>
            </div>
          </div>

          <div class="panel-body">
            <!-- Composer Form -->
            <form [formGroup]="commentForm" (ngSubmit)="submitComment()" class="comment-composer">
              <div class="composer-header">
                <label class="form-label">Post Threaded Note / Query</label>
                <select formControlName="visibility" class="select-vis">
                  <option value="collaboration">Bilateral / Partner Visible</option>
                  <option value="internal">Internal Only (Desk Private)</option>
                  <option value="student_visible">Student Visible</option>
                </select>
              </div>
              <textarea
                formControlName="content"
                class="composer-textarea"
                rows="3"
                placeholder="Write a status update, missing document notification, or processing remark..."
              ></textarea>
              <div class="composer-footer">
                <button
                  type="submit"
                  class="btn btn-primary btn-sm"
                  [disabled]="commentForm.invalid || isPostingComment()"
                >
                  {{ isPostingComment() ? 'Posting...' : 'Post Comment' }}
                </button>
              </div>
            </form>

            <!-- Comments Feed -->
            <div class="comments-feed">
              @for (comment of filteredComments(); track comment.comment_id || comment._id) {
                <div class="comment-item">
                  <div class="comment-header">
                    <div class="author-meta">
                      <strong>{{ comment.author_name }}</strong>
                      <span class="role-tag">{{ comment.author_role }}</span>
                      <span class="vis-tag" [class]="'vis-' + comment.visibility">
                        {{ comment.visibility.toUpperCase() }}
                      </span>
                    </div>
                    <span class="comment-time">{{ comment.created_at | date:'medium' }}</span>
                  </div>
                  <p class="comment-body">{{ comment.content }}</p>
                </div>
              }
            </div>
          </div>
        </div>
      }

      <!-- Upload Document Modal -->
      @if (uploadModalOpen()) {
        <div class="modal-backdrop" (click)="closeUploadModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Upload Checklist Document</h3>
              <button class="modal-close-btn" type="button" (click)="closeUploadModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <form [formGroup]="uploadForm" (ngSubmit)="submitUpload()" class="modal-form">
              <div class="form-group">
                <label class="form-label required">Document Type</label>
                <select formControlName="document_type" class="form-control">
                  <option value="PASSPORT">Passport</option>
                  <option value="10TH_MARKSHEET">10th Marksheet / Certificate</option>
                  <option value="12TH_PCB_MARKSHEET">12th PCB Marksheet</option>
                  <option value="NEET_SCORECARD">NEET Scorecard</option>
                  <option value="BIRTH_CERTIFICATE">Birth Certificate</option>
                  <option value="MEDICAL_FITNESS_CERTIFICATE">Medical Fitness Certificate</option>
                  <option value="PASSPORT_SIZE_PHOTO">Passport Size Photograph</option>
                  <option value="POLICE_CLEARANCE">Police Clearance Certificate</option>
                  <option value="BANK_STATEMENT">Bank Financial Statement</option>
                  <option value="OTHER">Other Academic Record</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label required">Document Title</label>
                <input
                  type="text"
                  formControlName="title"
                  class="form-control"
                  placeholder="e.g. 12th Senior Secondary Scorecard"
                />
              </div>

              <div class="form-group">
                <label class="form-label required">File URL / Storage Link</label>
                <input
                  type="url"
                  formControlName="file_url"
                  class="form-control"
                  placeholder="https://storage.mbbs.net/documents/..."
                />
              </div>

              <div class="form-group">
                <label class="form-label">File Name (Optional)</label>
                <input
                  type="text"
                  formControlName="file_name"
                  class="form-control"
                  placeholder="12th_pcb_marksheet.pdf"
                />
              </div>

              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" (click)="closeUploadModal()">Cancel</button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="uploadForm.invalid || isUploading()"
                >
                  {{ isUploading() ? 'Uploading...' : 'Save to Checklist' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Submit Dossier to University Modal -->
      @if (submitModalOpen()) {
        <div class="modal-backdrop" (click)="closeSubmitModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Submit Application to University</h3>
              <button class="modal-close-btn" type="button" (click)="closeSubmitModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <div class="modal-body">
              <p>
                You are about to transmit this student dossier to the official admissions office of
                <strong>{{ app()?.university_name }}</strong>.
              </p>
              <div class="form-group">
                <label class="form-label">External Submission Reference (Optional)</label>
                <input
                  type="text"
                  [formControl]="submissionRefControl"
                  class="form-control"
                  placeholder="e.g. TSMU-2026-ADM-0042"
                />
              </div>
              <div class="form-group">
                <label class="form-label">Submission Remarks</label>
                <input
                  type="text"
                  [formControl]="submissionRemarksControl"
                  class="form-control"
                  placeholder="Full document checklist verified and candidate consent confirmed"
                />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" (click)="closeSubmitModal()">Cancel</button>
              <button
                type="button"
                class="btn btn-primary"
                [disabled]="isSubmittingToUni()"
                (click)="confirmSubmitToUniversity()"
              >
                {{ isSubmittingToUni() ? 'Transmitting Dossier...' : 'Confirm University Submission' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Reject Document Modal -->
      @if (rejectDocModalOpen()) {
        <div class="modal-backdrop" (click)="closeRejectDocModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Reject Checklist Document</h3>
              <button class="modal-close-btn" type="button" (click)="closeRejectDocModal()">
                <app-icon name="close" [size]="18"></app-icon>
              </button>
            </div>
            <div class="modal-body">
              <p>Please specify why this document failed verification so the counsellor can re-upload:</p>
              <div class="form-group">
                <label class="form-label required">Rejection Reason</label>
                <input
                  type="text"
                  [formControl]="rejectionReasonControl"
                  class="form-control"
                  placeholder="Blurry scan / Missing signature / Incomplete marksheet"
                />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" (click)="closeRejectDocModal()">Cancel</button>
              <button
                type="button"
                class="btn btn-danger"
                [disabled]="!rejectionReasonControl.value?.trim() || isVerifyingDoc()"
                (click)="confirmRejectDoc()"
              >
                {{ isVerifyingDoc() ? 'Rejecting...' : 'Reject Document' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .app-details-page {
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

      .hero-left {
        display: flex;
        align-items: center;
        gap: 18px;

        .uni-avatar {
          width: 58px;
          height: 58px;
          border-radius: 12px;
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 6px 14px rgba(37, 99, 235, 0.25);
        }

        .hero-info {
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

      .hero-right {
        .stat-pill {
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 10px 16px;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;

          .stat-label {
            font-size: 0.72rem;
            font-weight: 600;
            text-transform: uppercase;
            color: #64748b;
          }

          .stat-value {
            font-size: 1.05rem;
            font-weight: 700;
            color: #059669;
          }
        }
      }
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
          .badge-count {
            font-size: 0.72rem;
            background: #f1f5f9;
            color: #64748b;
            padding: 2px 8px;
            border-radius: 9999px;
            font-weight: 600;
          }
        }
      }

      .panel-body {
        padding: 20px;
      }
    }

    .visibility-tabs {
      display: flex;
      gap: 4px;

      .vis-tab {
        padding: 6px 12px;
        background: transparent;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        font-size: 0.76rem;
        font-weight: 600;
        color: #64748b;
        cursor: pointer;

        &.active {
          background: #eff6ff;
          color: #2563eb;
          border-color: #bfdbfe;
        }
      }
    }

    .table-responsive { width: 100%; overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;

      th {
        padding: 10px 14px;
        background-color: #f8fafc;
        color: #64748b;
        font-weight: 600;
        font-size: 0.75rem;
        text-transform: uppercase;
        border-bottom: 1px solid #e2e8f0;
      }

      td {
        padding: 12px 14px;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: middle;
      }
    }

    .doc-title-cell {
      display: flex;
      align-items: center;
      gap: 8px;

      strong { color: #0f172a; font-weight: 600; }
      .required-tag {
        font-size: 0.68rem;
        background: #fee2e2;
        color: #dc2626;
        padding: 1px 6px;
        border-radius: 4px;
        font-weight: 600;
      }
    }

    .doc-type-code {
      font-size: 0.74rem;
      font-family: monospace;
      color: #64748b;
    }

    .file-view-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.8rem;
      color: #2563eb;
      text-decoration: none;
      font-weight: 500;
      &:hover { text-decoration: underline; }
    }

    .verif-badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 9999px;
      font-size: 0.7rem;
      font-weight: 600;

      &.verif-verified { background: #ecfdf5; color: #059669; }
      &.verif-rejected { background: #fef2f2; color: #dc2626; }
      &.verif-pending { background: #fffbeb; color: #d97706; }
    }

    .rejection-text {
      display: block;
      color: #dc2626;
      font-size: 0.72rem;
      margin-top: 2px;
    }

    .audit-actions {
      display: flex;
      align-items: center;
      gap: 6px;

      .btn-audit {
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 0.74rem;
        font-weight: 600;
        cursor: pointer;
        border: none;

        &.btn-verify {
          background: #ecfdf5;
          color: #059669;
          &:hover { background: #d1fae5; }
        }

        &.btn-reject {
          background: #fef2f2;
          color: #dc2626;
          &:hover { background: #fee2e2; }
        }
      }
    }

    /* Comment Section */
    .comment-composer {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 20px;
      padding: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;

      .composer-header {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .select-vis {
          padding: 4px 8px;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          font-size: 0.78rem;
          color: #334155;
          background: #ffffff;
        }
      }

      .composer-textarea {
        width: 100%;
        padding: 10px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.86rem;
        box-sizing: border-box;
        font-family: inherit;
        &:focus { outline: none; border-color: #2563eb; }
      }

      .composer-footer {
        display: flex;
        justify-content: flex-end;
      }
    }

    .comments-feed {
      display: flex;
      flex-direction: column;
      gap: 12px;

      .comment-item {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 6px;

        .comment-header {
          display: flex;
          justify-content: space-between;
          align-items: center;

          .author-meta {
            display: flex;
            align-items: center;
            gap: 8px;

            strong { font-size: 0.86rem; color: #0f172a; }
            .role-tag { font-size: 0.72rem; color: #64748b; }
            .vis-tag {
              font-size: 0.68rem;
              padding: 2px 6px;
              border-radius: 4px;
              font-weight: 600;

              &.vis-collaboration { background: #eff6ff; color: #2563eb; }
              &.vis-internal { background: #faf5ff; color: #9333ea; }
              &.vis-student_visible { background: #ecfdf5; color: #059669; }
            }
          }

          .comment-time { font-size: 0.75rem; color: #94a3b8; }
        }

        .comment-body {
          margin: 0;
          font-size: 0.86rem;
          color: #334155;
          line-height: 1.45;
        }
      }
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
      &.btn-secondary { background: #ffffff; border: 1px solid #cbd5e1; color: #334155; &:hover { background: #f8fafc; } }
      &.btn-danger { background: #dc2626; color: #ffffff; &:hover { background: #b91c1c; } }
      &.btn-sm { padding: 6px 10px; font-size: 0.78rem; }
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
      &.badge-warning { background: #fffbeb; color: #d97706; }
      &.badge-danger { background: #fef2f2; color: #dc2626; }
      &.badge-neutral { background: #f1f5f9; color: #475569; }
    }

    .empty-substate { padding: 24px; text-align: center; color: #64748b; font-size: 0.86rem; }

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
export class ApplicationDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly appService = inject(AgencyApplicationService);
  protected readonly tokenService = inject(AgencyTokenService);

  protected readonly app = signal<UniversityApplication | null>(null);
  protected readonly checklist = signal<ChecklistDocument[]>([]);
  protected readonly comments = signal<ApplicationComment[]>([]);
  protected readonly isLoading = signal(true);

  // Upload modal state
  protected readonly uploadModalOpen = signal(false);
  protected readonly isUploading = signal(false);
  protected readonly uploadForm = new FormGroup({
    document_type: new FormControl<ChecklistDocumentType>('12TH_PCB_MARKSHEET', [Validators.required]),
    title: new FormControl('', [Validators.required]),
    file_url: new FormControl('', [Validators.required]),
    file_name: new FormControl('')
  });

  // Submit to Uni modal state
  protected readonly submitModalOpen = signal(false);
  protected readonly isSubmittingToUni = signal(false);
  protected readonly submissionRefControl = new FormControl('');
  protected readonly submissionRemarksControl = new FormControl('Full dossier compiled and certified');

  // Reject doc modal state
  protected readonly rejectDocModalOpen = signal(false);
  protected readonly targetDocForReject = signal<ChecklistDocument | null>(null);
  protected readonly rejectionReasonControl = new FormControl('');
  protected readonly isVerifyingDoc = signal(false);

  // Comment composer state
  protected readonly isPostingComment = signal(false);
  protected readonly commentVisibilityFilter = signal<string>('all');
  protected readonly commentForm = new FormGroup({
    content: new FormControl('', [Validators.required]),
    visibility: new FormControl<CommentVisibility>('collaboration', [Validators.required])
  });

  protected readonly verifiedCount = computed(() => {
    return this.checklist().filter((d) => d.verification_status === 'verified').length;
  });

  protected readonly filteredComments = computed(() => {
    const filter = this.commentVisibilityFilter();
    const list = this.comments();
    if (filter === 'all') return list;
    return list.filter((c) => c.visibility === filter);
  });

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const appId = params['applicationId'];
      if (appId) {
        this.loadApplication(appId);
        this.loadComments(appId);
      }
    });
  }

  loadApplication(appId: string): void {
    this.isLoading.set(true);
    this.appService.getApplicationById(appId).subscribe({
      next: (res) => {
        if (res.data?.application) {
          this.app.set(res.data.application);
          this.checklist.set(res.data.application.document_checklist || []);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  loadComments(appId: string): void {
    this.appService.listComments(appId).subscribe({
      next: (res) => {
        if (res.data?.comments) {
          this.comments.set(res.data.comments);
        }
      },
      error: () => {}
    });
  }

  setCommentFilter(f: string): void {
    this.commentVisibilityFilter.set(f);
  }

  // Submit comment
  submitComment(): void {
    if (this.commentForm.invalid || !this.app()) return;
    this.isPostingComment.set(true);

    const val = this.commentForm.getRawValue();

    this.appService
      .addComment(this.app()!.application_id, {
        content: val.content!.trim(),
        visibility: val.visibility || 'collaboration'
      })
      .subscribe({
        next: (res) => {
          this.isPostingComment.set(false);
          this.commentForm.controls.content.reset();
          if (res.data?.comment) {
            this.comments.update((list) => [res.data!.comment, ...list]);
          }
        },
        error: () => {
          this.isPostingComment.set(false);
        }
      });
  }

  // Upload Document Modal
  openUploadModal(): void {
    this.uploadModalOpen.set(true);
    this.uploadForm.reset({
      document_type: '12TH_PCB_MARKSHEET',
      title: '12th PCB Marksheet'
    });
  }

  closeUploadModal(): void {
    this.uploadModalOpen.set(false);
  }

  submitUpload(): void {
    if (this.uploadForm.invalid || !this.app()) return;
    this.isUploading.set(true);

    const val = this.uploadForm.getRawValue();

    this.appService
      .uploadDocument(this.app()!.application_id, {
        document_type: val.document_type!,
        title: val.title!.trim(),
        file_url: val.file_url!.trim(),
        file_name: val.file_name?.trim() || undefined
      })
      .subscribe({
        next: (res) => {
          this.isUploading.set(false);
          this.closeUploadModal();
          if (res.data?.document_checklist) {
            this.checklist.set(res.data.document_checklist);
          }
        },
        error: () => {
          this.isUploading.set(false);
        }
      });
  }

  // Quick verify document
  quickVerifyDoc(doc: ChecklistDocument, status: 'verified' | 'rejected'): void {
    if (!this.app() || !doc.document_type) return;

    this.appService
      .verifyDocument(this.app()!.application_id, {
        document_type: doc.document_type,
        document_id: doc._id,
        verification_status: status
      })
      .subscribe({
        next: (res) => {
          if (res.data?.document_checklist) {
            this.checklist.set(res.data.document_checklist);
          }
        }
      });
  }

  // Reject doc modal
  openRejectDocModal(doc: ChecklistDocument): void {
    this.targetDocForReject.set(doc);
    this.rejectionReasonControl.setValue('');
    this.rejectDocModalOpen.set(true);
  }

  closeRejectDocModal(): void {
    this.rejectDocModalOpen.set(false);
    this.targetDocForReject.set(null);
  }

  confirmRejectDoc(): void {
    const doc = this.targetDocForReject();
    if (!doc || !doc.document_type || !this.app()) return;

    this.isVerifyingDoc.set(true);
    const reason = this.rejectionReasonControl.value?.trim() || 'Document quality unacceptable';

    this.appService
      .verifyDocument(this.app()!.application_id, {
        document_type: doc.document_type,
        document_id: doc._id,
        verification_status: 'rejected',
        rejection_reason: reason
      })
      .subscribe({
        next: (res) => {
          this.isVerifyingDoc.set(false);
          this.closeRejectDocModal();
          if (res.data?.document_checklist) {
            this.checklist.set(res.data.document_checklist);
          }
        },
        error: () => {
          this.isVerifyingDoc.set(false);
        }
      });
  }

  // Submit to University Modal
  openSubmitModal(): void {
    this.submitModalOpen.set(true);
  }

  closeSubmitModal(): void {
    this.submitModalOpen.set(false);
  }

  confirmSubmitToUniversity(): void {
    if (!this.app()) return;
    this.isSubmittingToUni.set(true);

    const ref = this.submissionRefControl.value?.trim() || undefined;
    const remarks = this.submissionRemarksControl.value?.trim() || undefined;

    this.appService
      .submitApplication(this.app()!.application_id, {
        submission_reference: ref,
        remarks
      })
      .subscribe({
        next: (res) => {
          this.isSubmittingToUni.set(false);
          this.closeSubmitModal();
          if (res.data?.application) {
            this.app.set(res.data.application);
            this.checklist.set(res.data.application.document_checklist || []);
          }
        },
        error: () => {
          this.isSubmittingToUni.set(false);
        }
      });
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
}
