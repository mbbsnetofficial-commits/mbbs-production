import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AgencyApplicationService, CreateApplicationPayload } from './agency-application.service';
import { environment } from '../../../environments/environment';
import { ApiResponse, UniversityApplication } from '../../shared/models/b2b-api.models';

describe('AgencyApplicationService', () => {
  let service: AgencyApplicationService;
  let httpTestingController: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl || '/api/v1'}/applications`;

  const mockApp: UniversityApplication = {
    _id: 'app_001',
    application_id: 'APP-2025-001',
    agency_id: 'agency_456',
    student_lead_id: 'lead_001',
    university_id: 'uni_georgia_tbilisi',
    university_name: 'Tbilisi State Medical University',
    country: 'Georgia',
    course_name: 'General Medicine (MD)',
    degree_type: 'MD',
    intake: 'September 2025',
    status: 'under_internal_review',
    document_checklist: [],
    status_history: [],
    financials: {
      annual_tuition_fee_usd: 7500,
      application_fee_usd: 200,
      deposit_paid_usd: 0
    },
    created_at: new Date().toISOString()
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AgencyApplicationService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AgencyApplicationService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should create an application', () => {
    const payload: CreateApplicationPayload = {
      student_lead_id: 'lead_001',
      university_id: 'uni_georgia_tbilisi',
      university_name: 'Tbilisi State Medical University',
      intake: 'September 2025',
      country: 'Georgia'
    };

    service.createApplication(payload).subscribe(res => {
      expect(res.status).toBe('success');
      expect(res.data?.application._id).toBe('app_001');
    });

    const req = httpTestingController.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ status: 'success', data: { application: mockApp } });
  });

  it('should upload a document to checklist', () => {
    const docPayload = {
      document_type: 'PASSPORT' as const,
      title: 'Valid Passport Scan',
      file_url: 'https://cdn.example.com/docs/passport.pdf',
      file_name: 'passport.pdf'
    };

    service.uploadDocument('app_001', docPayload).subscribe(res => {
      expect(res.status).toBe('success');
      expect(res.data?.document_checklist.length).toBe(1);
    });

    const req = httpTestingController.expectOne(`${baseUrl}/app_001/documents`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(docPayload);
    req.flush({
      status: 'success',
      data: {
        document_checklist: [
          {
            _id: 'doc_1',
            document_type: 'PASSPORT',
            title: 'Valid Passport Scan',
            file_url: 'https://cdn.example.com/docs/passport.pdf',
            status: 'pending_review'
          }
        ]
      }
    });
  });

  it('should submit dossier to university', () => {
    service.submitApplication('app_001', { submission_reference: 'SUB-9988' }).subscribe(res => {
      expect(res.status).toBe('success');
      expect(res.data?.application.status).toBe('submitted_to_university');
    });

    const req = httpTestingController.expectOne(`${baseUrl}/app_001/submit`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ submission_reference: 'SUB-9988' });
    req.flush({
      status: 'success',
      data: {
        application: { ...mockApp, status: 'submitted_to_university' }
      }
    });
  });
});
