import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  ApplicationComment,
  ApplicationFinancials,
  ApplicationStatus,
  ChecklistDocument,
  ChecklistDocumentType,
  CommentVisibility,
  PaginatedResult,
  UniversityApplication
} from '../../shared/models/b2b-api.models';

export interface CreateApplicationPayload {
  student_lead_id: string;
  university_id: string;
  university_name: string;
  intake: string;
  country?: string;
  course_id?: string;
  course_name?: string;
  degree_type?: string;
  collaboration_id?: string;
  processing_agency_id?: string;
  financials?: Partial<ApplicationFinancials>;
}

export interface UploadDocumentPayload {
  document_type: ChecklistDocumentType;
  title: string;
  file_url: string;
  file_name?: string;
}

export interface VerifyDocumentPayload {
  document_type: string;
  document_id?: string;
  verification_status: 'verified' | 'rejected';
  rejection_reason?: string;
}

export interface SubmitApplicationPayload {
  submission_reference?: string;
  remarks?: string;
}

export interface UpdateApplicationStatusPayload {
  status: ApplicationStatus;
  remarks?: string;
}

export interface AddCommentPayload {
  content: string;
  visibility?: CommentVisibility;
  attachments?: Array<{ file_url: string; file_name: string }>;
}

export interface ApplicationFilterParams {
  status?: string;
  student_lead_id?: string;
  university_id?: string;
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AgencyApplicationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl || '/api/v1'}/applications`;

  /**
   * 1. List applications
   * GET /api/v1/applications
   */
  listApplications(params?: ApplicationFilterParams): Observable<ApiResponse<PaginatedResult<UniversityApplication>>> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.student_lead_id) httpParams = httpParams.set('student_lead_id', params.student_lead_id);
    if (params?.university_id) httpParams = httpParams.set('university_id', params.university_id);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.http.get<ApiResponse<PaginatedResult<UniversityApplication>>>(this.baseUrl, {
      params: httpParams
    });
  }

  /**
   * 2. Get application details
   * GET /api/v1/applications/:applicationId
   */
  getApplicationById(applicationId: string): Observable<ApiResponse<{ application: UniversityApplication }>> {
    return this.http.get<ApiResponse<{ application: UniversityApplication }>>(`${this.baseUrl}/${applicationId}`);
  }

  /**
   * 3. Create a new university application
   * POST /api/v1/applications
   */
  createApplication(payload: CreateApplicationPayload): Observable<ApiResponse<{ application: UniversityApplication }>> {
    return this.http.post<ApiResponse<{ application: UniversityApplication }>>(this.baseUrl, payload);
  }

  /**
   * 4. Upload checklist document
   * POST /api/v1/applications/:applicationId/documents
   */
  uploadDocument(
    applicationId: string,
    payload: UploadDocumentPayload
  ): Observable<ApiResponse<{ document_checklist: ChecklistDocument[] }>> {
    return this.http.post<ApiResponse<{ document_checklist: ChecklistDocument[] }>>(
      `${this.baseUrl}/${applicationId}/documents`,
      payload
    );
  }

  /**
   * 5. Verify checklist document
   * PATCH /api/v1/applications/:applicationId/documents/verify
   */
  verifyDocument(
    applicationId: string,
    payload: VerifyDocumentPayload
  ): Observable<ApiResponse<{ document_checklist: ChecklistDocument[] }>> {
    return this.http.patch<ApiResponse<{ document_checklist: ChecklistDocument[] }>>(
      `${this.baseUrl}/${applicationId}/documents/verify`,
      payload
    );
  }

  /**
   * 6. Submit dossier to university
   * POST /api/v1/applications/:applicationId/submit
   */
  submitApplication(
    applicationId: string,
    payload: SubmitApplicationPayload = {}
  ): Observable<ApiResponse<{ application: UniversityApplication }>> {
    return this.http.post<ApiResponse<{ application: UniversityApplication }>>(
      `${this.baseUrl}/${applicationId}/submit`,
      payload
    );
  }

  /**
   * 7. Update application status
   * PATCH /api/v1/applications/:applicationId/status
   */
  updateStatus(
    applicationId: string,
    payload: UpdateApplicationStatusPayload
  ): Observable<ApiResponse<{ application: UniversityApplication }>> {
    return this.http.patch<ApiResponse<{ application: UniversityApplication }>>(
      `${this.baseUrl}/${applicationId}/status`,
      payload
    );
  }

  /**
   * 8. Add threaded comment
   * POST /api/v1/applications/:applicationId/comments
   */
  addComment(
    applicationId: string,
    payload: AddCommentPayload
  ): Observable<ApiResponse<{ comment: ApplicationComment }>> {
    return this.http.post<ApiResponse<{ comment: ApplicationComment }>>(
      `${this.baseUrl}/${applicationId}/comments`,
      payload
    );
  }

  /**
   * 9. List comments
   * GET /api/v1/applications/:applicationId/comments
   */
  listComments(applicationId: string): Observable<ApiResponse<{ total: number; comments: ApplicationComment[] }>> {
    return this.http.get<ApiResponse<{ total: number; comments: ApplicationComment[] }>>(
      `${this.baseUrl}/${applicationId}/comments`
    );
  }
}
