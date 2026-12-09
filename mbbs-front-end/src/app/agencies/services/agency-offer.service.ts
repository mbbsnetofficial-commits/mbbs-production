import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  ApplicationOffer,
  OfferCondition,
  OfferFinancials,
  OfferLetter,
  OfferStatus,
  OfferType,
  PaginatedResult
} from '../../shared/models/b2b-api.models';

export interface IssueOfferPayload {
  application_id: string;
  student_lead_id: string;
  university_id: string;
  university_name: string;
  course_name?: string;
  degree_type?: string;
  intake: string;
  offer_type: OfferType;
  conditions?: Array<{
    condition_id: string;
    condition_text: string;
  }>;
  financials: Partial<OfferFinancials>;
  offer_letter: OfferLetter;
  collaboration_id?: string;
}

export interface UpdateConditionPayload {
  is_met: boolean;
  proof_url?: string;
}

export interface AcceptOfferPayload {
  signed_offer_url: string;
  remarks?: string;
}

export interface RejectOfferPayload {
  rejection_reason: string;
}

export interface RecordDepositPayload {
  deposit_amount: number;
  deposit_currency?: string;
  payment_reference: string;
  deposit_proof_url?: string;
}

export interface ConfirmAdmissionPayload {
  remarks?: string;
}

export interface OfferFilterParams {
  status?: string;
  student_lead_id?: string;
  application_id?: string;
  offer_type?: string;
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AgencyOfferService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl || '/api/v1'}/offers`;

  /**
   * 1. List admission offers
   * GET /api/v1/offers
   */
  listOffers(params?: OfferFilterParams): Observable<ApiResponse<PaginatedResult<ApplicationOffer>>> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.student_lead_id) httpParams = httpParams.set('student_lead_id', params.student_lead_id);
    if (params?.application_id) httpParams = httpParams.set('application_id', params.application_id);
    if (params?.offer_type) httpParams = httpParams.set('offer_type', params.offer_type);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.http.get<ApiResponse<PaginatedResult<ApplicationOffer>>>(this.baseUrl, {
      params: httpParams
    });
  }

  /**
   * 2. Get single offer details
   * GET /api/v1/offers/:offerId
   */
  getOfferById(offerId: string): Observable<ApiResponse<{ offer: ApplicationOffer }>> {
    return this.http.get<ApiResponse<{ offer: ApplicationOffer }>>(`${this.baseUrl}/${offerId}`);
  }

  /**
   * 3. Issue an admission offer letter
   * POST /api/v1/offers
   */
  issueOffer(payload: IssueOfferPayload): Observable<ApiResponse<{ offer: ApplicationOffer }>> {
    return this.http.post<ApiResponse<{ offer: ApplicationOffer }>>(this.baseUrl, payload);
  }

  /**
   * 4. Update condition status & proof
   * PATCH /api/v1/offers/:offerId/conditions/:conditionId
   */
  updateConditionStatus(
    offerId: string,
    conditionId: string,
    payload: UpdateConditionPayload
  ): Observable<ApiResponse<{ offer: ApplicationOffer }>> {
    return this.http.patch<ApiResponse<{ offer: ApplicationOffer }>>(
      `${this.baseUrl}/${offerId}/conditions/${conditionId}`,
      payload
    );
  }

  /**
   * 5. Accept offer (Upload signed acceptance letter)
   * POST /api/v1/offers/:offerId/accept
   */
  acceptOffer(offerId: string, payload: AcceptOfferPayload): Observable<ApiResponse<{ offer: ApplicationOffer }>> {
    return this.http.post<ApiResponse<{ offer: ApplicationOffer }>>(
      `${this.baseUrl}/${offerId}/accept`,
      payload
    );
  }

  /**
   * 6. Reject offer
   * POST /api/v1/offers/:offerId/reject
   */
  rejectOffer(offerId: string, payload: RejectOfferPayload): Observable<ApiResponse<{ offer: ApplicationOffer }>> {
    return this.http.post<ApiResponse<{ offer: ApplicationOffer }>>(
      `${this.baseUrl}/${offerId}/reject`,
      payload
    );
  }

  /**
   * 7. Record deposit payment
   * POST /api/v1/offers/:offerId/deposit
   */
  recordDeposit(offerId: string, payload: RecordDepositPayload): Observable<ApiResponse<{ offer: ApplicationOffer }>> {
    return this.http.post<ApiResponse<{ offer: ApplicationOffer }>>(
      `${this.baseUrl}/${offerId}/deposit`,
      payload
    );
  }

  /**
   * 8. Confirm final university admission
   * POST /api/v1/offers/:offerId/confirm-admission
   */
  confirmAdmission(
    offerId: string,
    payload: ConfirmAdmissionPayload = {}
  ): Observable<ApiResponse<{ offer: ApplicationOffer }>> {
    return this.http.post<ApiResponse<{ offer: ApplicationOffer }>>(
      `${this.baseUrl}/${offerId}/confirm-admission`,
      payload
    );
  }
}
