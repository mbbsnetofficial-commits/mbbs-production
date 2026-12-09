import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { InternalOpsDeskService } from './internal-ops-desk.service';
import { environment } from '../../../environments/environment';
import {
  CentralQueueItem,
  CentralQueueResponse,
  InternalOpsStaff,
  UniversityApplication,
  ApplicationOffer
} from '../../shared/models/b2b-api.models';

describe('InternalOpsDeskService', () => {
  let service: InternalOpsDeskService;
  let httpTestingController: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl || '/api/v1'}/internal/ops`;

  const mockStaff: InternalOpsStaff = {
    staff_id: 'stf_001',
    full_name: 'John Admissions',
    email: 'john@mbbs.net',
    role: 'OPS_LEAD',
    is_active: true
  };

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        InternalOpsDeskService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(InternalOpsDeskService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.clear();
  });

  it('should authenticate internal staff and set tokens and profile in session', () => {
    service.login({ email: 'john@mbbs.net', password: 'Password123!' }).subscribe((res) => {
      expect(res.data?.staff.email).toBe('john@mbbs.net');
      expect(service.isAuthenticated()).toBe(true);
      expect(service.getStoredToken()).toBe('mock_access_jwt');
      expect(service.getStoredRefreshToken()).toBe('mock_refresh_jwt');
      expect(service.currentStaff()?.full_name).toBe('John Admissions');
    });

    const req = httpTestingController.expectOne(`${baseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);

    req.flush({
      status: 'success',
      data: {
        staff: mockStaff,
        token: 'mock_access_jwt',
        refreshToken: 'mock_refresh_jwt'
      }
    });
  });

  it('should fetch central queue with filter parameters', () => {
    service.getCentralQueue({ status: 'submitted', page: 1, limit: 10 }).subscribe((res) => {
      expect(res.data?.total).toBe(1);
      expect(res.data?.queue[0].application_id).toBe('app_001');
      expect(res.data?.queue[0].days_in_queue).toBe(3);
    });

    const req = httpTestingController.expectOne(
      (r) =>
        r.url === `${baseUrl}/applications/queue` &&
        r.params.get('status') === 'submitted' &&
        r.params.get('page') === '1' &&
        r.params.get('limit') === '10'
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);

    const mockResponse: CentralQueueResponse = {
      queue: [
        {
          _id: 'app_001_id',
          application_id: 'app_001',
          agency_id: 'ag_001',
          student_lead_id: 'led_001',
          university_id: 'UNI_TSMU_GE',
          university_name: 'Tbilisi State Medical University',
          intake: 'September 2026',
          status: 'submitted',
          document_checklist: [],
          timeline: [],
          created_at: '2026-11-10T10:00:00.000Z',
          updated_at: '2026-11-10T10:00:00.000Z',
          days_in_queue: 3,
          readiness: {
            mandatory_docs_count: 5,
            uploaded_docs_count: 5,
            verified_docs_count: 5,
            is_ready_for_dispatch: true
          }
        } as unknown as CentralQueueItem
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1
    };

    req.flush({ status: 'success', data: mockResponse });
  });

  it('should assign application to admissions officer', () => {
    service.assignApplication('app_001', { assigned_officer_id: 'stf_002', priority: 'urgent' }).subscribe((res) => {
      expect(res.data?.application.application_id).toBe('app_001');
    });

    const req = httpTestingController.expectOne(`${baseUrl}/applications/app_001/assign`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ assigned_officer_id: 'stf_002', priority: 'urgent' });
    expect(req.request.withCredentials).toBe(true);

    req.flush({
      status: 'success',
      data: { application: { application_id: 'app_001' } as UniversityApplication }
    });
  });

  it('should verify student checklist document', () => {
    service
      .verifyChecklistDocument('app_001', {
        document_type: 'passport_scan',
        status: 'verified'
      })
      .subscribe((res) => {
        expect(res.data?.application_status).toBe('documents_verified');
      });

    const req = httpTestingController.expectOne(`${baseUrl}/applications/app_001/documents/verify`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ document_type: 'passport_scan', status: 'verified' });
    expect(req.request.withCredentials).toBe(true);

    req.flush({
      status: 'success',
      data: { document_checklist: [], application_status: 'documents_verified' }
    });
  });

  it('should dispatch application dossier to university', () => {
    service
      .dispatchToUniversity('app_001', {
        university_submission_reference: 'TRK-2026-99',
        university_portal_url: 'https://admissions.tsmu.ge'
      })
      .subscribe((res) => {
        expect(res.data?.application.application_id).toBe('app_001');
      });

    const req = httpTestingController.expectOne(`${baseUrl}/applications/app_001/dispatch`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      university_submission_reference: 'TRK-2026-99',
      university_portal_url: 'https://admissions.tsmu.ge'
    });
    expect(req.request.withCredentials).toBe(true);

    req.flush({
      status: 'success',
      data: { application: { application_id: 'app_001' } as UniversityApplication }
    });
  });

  it('should issue official university offer from central desk', () => {
    service
      .issueUniversityOffer('app_001', {
        offer_type: 'conditional',
        offer_letter: {
          file_url: 'https://cdn.mbbs.net/offers/off_123.pdf',
          file_name: 'off_123.pdf',
          issued_date: '2026-11-10T12:00:00.000Z',
          expiry_date: '2026-12-10T12:00:00.000Z'
        },
        financials: {
          annual_tuition_fee: 8000
        },
        conditions: [
          {
            condition_text: '12th original mark sheet submission',
            is_met: false
          }
        ]
      })
      .subscribe((res) => {
        expect(res.data?.offer.offer_id).toBe('off_123');
      });

    const req = httpTestingController.expectOne(`${baseUrl}/applications/app_001/offers`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.offer_type).toBe('conditional');
    expect(req.request.withCredentials).toBe(true);

    req.flush({
      status: 'success',
      data: { offer: { offer_id: 'off_123' } as ApplicationOffer }
    });
  });
});
