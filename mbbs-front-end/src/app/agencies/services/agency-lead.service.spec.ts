import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AgencyLeadService, RegisterLeadPayload } from './agency-lead.service';
import { environment } from '../../../environments/environment';
import { AgencyStudentLead, ApiResponse, PaginatedResult } from '../../shared/models/b2b-api.models';

describe('AgencyLeadService', () => {
  let service: AgencyLeadService;
  let httpTestingController: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl || '/api/v1'}/agency/students`;

  const mockLead: AgencyStudentLead = {
    _id: 'lead_001',
    lead_id: 'LEAD-001',
    agency_id: 'agency_456',
    first_name: 'Rahul',
    last_name: 'Verma',
    email: 'rahul.verma@example.com',
    phone: '9876543210',
    country_code: '+91',
    gender: 'male',
    nationality: 'Indian',
    lead_status: 'new_lead',
    academic_profile: {
      tenth_percentage: 89.5,
      twelfth_pcb_percentage: 86.0,
      neet_status: 'QUALIFIED',
      neet_score: 540,
      neet_year: 2025
    },
    target_preferences: {
      preferred_countries: ['Russia', 'Georgia'],
      preferred_intake: 'September 2025',
      max_budget_usd: 35000
    },
    student_consent: {
      is_consented: true,
      consent_type: 'AGENCY_REPRESENTATION',
      consented_at: new Date().toISOString()
    },
    counsellor_notes: [],
    created_at: new Date().toISOString()
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AgencyLeadService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AgencyLeadService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should fetch paginated student leads with query params', () => {
    const mockListResponse: ApiResponse<PaginatedResult<AgencyStudentLead>> = {
      status: 'success',
      message: 'Leads fetched',
      data: {
        leads: [mockLead],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1
      }
    };

    service.listLeads({ lead_status: 'new_lead', page: 1, limit: 10 }).subscribe(res => {
      expect(res.data?.leads?.length).toBe(1);
      expect(res.data?.leads?.[0].first_name).toBe('Rahul');
    });

    const req = httpTestingController.expectOne(
      req => req.url === baseUrl &&
             req.params.get('lead_status') === 'new_lead' &&
             req.params.get('page') === '1'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockListResponse);
  });

  it('should create a new student lead', () => {
    const newLeadPayload: RegisterLeadPayload = {
      first_name: 'Rahul',
      last_name: 'Verma',
      email: 'rahul.verma@example.com',
      phone: '+919876543210'
    };

    service.registerLead(newLeadPayload).subscribe(res => {
      expect(res.status).toBe('success');
      expect(res.data?.lead._id).toBe('lead_001');
    });

    const req = httpTestingController.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(newLeadPayload);
    req.flush({ status: 'success', message: 'Lead created', data: { lead: mockLead } });
  });

  it('should revoke representation consent', () => {
    service.revokeConsent('lead_001', { reason: 'Student switched provider' }).subscribe(res => {
      expect(res.status).toBe('success');
    });

    const req = httpTestingController.expectOne(
      `${baseUrl}/lead_001/consent/revoke`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ reason: 'Student switched provider' });
    req.flush({ status: 'success', message: 'Consent revoked', data: { lead: { ...mockLead, student_consent: { is_consented: false } } } });
  });
});
