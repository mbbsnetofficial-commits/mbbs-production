import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AgencyCollaboration,
  ApiResponse,
  CollaborationStatus,
  PaginatedResult,
  PaymentMilestone
} from '../../shared/models/b2b-api.models';

export interface CreateCollaborationPayload {
  processing_agency_id: string;
  student_lead_id: string;
  partnership_id: string;
  university_id: string;
  university_name: string;
  course_id?: string;
  course_name?: string;
  intake: string;
  application_scope?: {
    responsibilities_source_agency?: string[];
    responsibilities_processing_agency?: string[];
    special_instructions?: string;
  };
  commercial_terms: {
    total_expected_commission_usd?: number;
    source_agency_share_percentage: number;
    processing_agency_share_percentage: number;
    service_fee_usd?: number;
    payment_milestone?: PaymentMilestone;
  };
}

export interface ProposeCounterOfferPayload {
  source_agency_share_percentage: number;
  processing_agency_share_percentage: number;
  service_fee_usd?: number;
  notes?: string;
}

export interface CollaborationFilterParams {
  direction?: 'all' | 'inbound' | 'outbound';
  status?: CollaborationStatus;
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AgencyCollaborationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl || '/api/v1'}/collaborations`;

  /**
   * 1. List collaborations
   * GET /api/v1/collaborations
   */
  listCollaborations(params?: CollaborationFilterParams): Observable<ApiResponse<PaginatedResult<AgencyCollaboration>>> {
    let httpParams = new HttpParams();
    if (params?.direction) httpParams = httpParams.set('direction', params.direction);
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.http.get<ApiResponse<PaginatedResult<AgencyCollaboration>>>(this.baseUrl, {
      params: httpParams
    });
  }

  /**
   * 2. Get collaboration details
   * GET /api/v1/collaborations/:collaborationId
   */
  getCollaborationById(collaborationId: string): Observable<ApiResponse<{ collaboration: AgencyCollaboration }>> {
    return this.http.get<ApiResponse<{ collaboration: AgencyCollaboration }>>(`${this.baseUrl}/${collaborationId}`);
  }

  /**
   * 3. Submit collaboration request
   * POST /api/v1/collaborations
   */
  createCollaboration(payload: CreateCollaborationPayload): Observable<ApiResponse<{ collaboration: AgencyCollaboration }>> {
    return this.http.post<ApiResponse<{ collaboration: AgencyCollaboration }>>(this.baseUrl, payload);
  }

  /**
   * 4. Propose counter-commercial terms
   * POST /api/v1/collaborations/:collaborationId/counter-offer
   */
  proposeCounterOffer(
    collaborationId: string,
    payload: ProposeCounterOfferPayload
  ): Observable<ApiResponse<{ collaboration: AgencyCollaboration }>> {
    return this.http.post<ApiResponse<{ collaboration: AgencyCollaboration }>>(
      `${this.baseUrl}/${collaborationId}/counter-offer`,
      payload
    );
  }

  /**
   * 5. Accept collaboration
   * POST /api/v1/collaborations/:collaborationId/accept
   */
  acceptCollaboration(collaborationId: string): Observable<ApiResponse<{ collaboration: AgencyCollaboration }>> {
    return this.http.post<ApiResponse<{ collaboration: AgencyCollaboration }>>(
      `${this.baseUrl}/${collaborationId}/accept`,
      {}
    );
  }

  /**
   * 6. Reject collaboration
   * POST /api/v1/collaborations/:collaborationId/reject
   */
  rejectCollaboration(
    collaborationId: string,
    reason: string
  ): Observable<ApiResponse<{ collaboration: AgencyCollaboration }>> {
    return this.http.post<ApiResponse<{ collaboration: AgencyCollaboration }>>(
      `${this.baseUrl}/${collaborationId}/reject`,
      { reason }
    );
  }

  /**
   * 7. Cancel collaboration
   * POST /api/v1/collaborations/:collaborationId/cancel
   */
  cancelCollaboration(
    collaborationId: string,
    reason: string
  ): Observable<ApiResponse<{ collaboration: AgencyCollaboration }>> {
    return this.http.post<ApiResponse<{ collaboration: AgencyCollaboration }>>(
      `${this.baseUrl}/${collaborationId}/cancel`,
      { reason }
    );
  }

  /**
   * 8. Complete collaboration
   * POST /api/v1/collaborations/:collaborationId/complete
   */
  completeCollaboration(
    collaborationId: string,
    payload: { remarks?: string } = {}
  ): Observable<ApiResponse<{ collaboration: AgencyCollaboration }>> {
    return this.http.post<ApiResponse<{ collaboration: AgencyCollaboration }>>(
      `${this.baseUrl}/${collaborationId}/complete`,
      payload
    );
  }
}
