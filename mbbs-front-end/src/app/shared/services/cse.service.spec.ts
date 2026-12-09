import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CseService } from './cse.service';
import { hmacSha256Hex } from '../utils/hmac.utils';
import { environment } from '../../../environments/environment';

describe('CseService & PeopleIndex Webhook Integration', () => {
  let service: CseService;
  let httpMock: HttpTestingController;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      text: async () =>
        JSON.stringify({
          lead_id: 'PI-L-test-123',
          result: 'created',
          branch: 'Chennai',
          request_id: 'req-test-123',
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(CseService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should compute HMAC-SHA256 hex matching reference digest for body + newline + timestamp', () => {
    const secret = (environment as any).peopleIndexSigningSecret;
    const rawBody = JSON.stringify({
      external_id: 'website-enquiry-001',
      name: 'Sample Enquiry',
      phone: { country_code: '91', number: '9876543210' },
      comments: 'Test comment',
    });
    const timestamp = '1796817150';
    const message = `${rawBody}\n${timestamp}`;

    const expected = '0a1efdee13450dd395a543ad7128d4ea9254c4356898a2849643557e1f44a21e';
    expect(hmacSha256Hex(secret, message)).toBe(expected);
  });

  it('should build clear PeopleIndex payload for Request Callback Modal (Image 1)', () => {
    const payload = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'destination-uk',
      'Destination Specialist Request: United Kingdom'
    );

    expect(payload.external_id).toMatch(/^mbbs-destination-uk-\d+-[a-z0-9]+$/);
    expect(payload.name).toBe('MBBS.net Callback Enquiry');
    expect(payload.phone).toEqual({ country_code: '91', number: '9876543210' });
    expect(payload.comments).toContain('Form: Request Callback Modal');
    expect(payload.comments).toContain('Source: destination-uk');
    expect(payload.comments).toContain('Details: Destination Specialist Request: United Kingdom');
  });

  it('should build clear PeopleIndex payload for Talk to Expert Banner (Image 2)', () => {
    const payload = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'landing-expert-callback-banner',
      ''
    );

    expect(payload.external_id).toMatch(/^mbbs-landing-expert-callback-banner-\d+-[a-z0-9]+$/);
    expect(payload.name).toBe('MBBS.net Expert Callback');
    expect(payload.phone).toEqual({ country_code: '91', number: '9876543210' });
    expect(payload.comments).toContain('Form: Talk to Expert Banner');
    expect(payload.comments).toContain('Any country, any course - Expert Callback Banner');
  });

  it('should build clear PeopleIndex payload for Guide Download Modal (Image 3)', () => {
    const payload = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'students-interested-perks',
      'Perk Specialist Request: Study Abroad'
    );

    expect(payload.external_id).toMatch(/^mbbs-students-interested-perks-\d+-[a-z0-9]+$/);
    expect(payload.name).toBe('MBBS.net Guide Download');
    expect(payload.phone).toEqual({ country_code: '91', number: '9876543210' });
    expect(payload.comments).toContain('Form: Guide Download Modal');
    expect(payload.comments).toContain('Perk Specialist Request: Study Abroad');
  });

  it('should extract student full name when provided in masterclass notes', () => {
    const payload = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'landing-trust-masterclass',
      'Masterclass Registration - Name: Priya Sharma'
    );

    expect(payload.name).toBe('Priya Sharma');
  });

  it('should sign and POST payload to PeopleIndex webhook with X-Intake-* headers', async () => {
    const res = await new Promise<any>((resolve, reject) => {
      service
        .submitPeopleIndexEnquiry('9876543210', '+91', 'students-interested-perks', 'Study Abroad Guide')
        .subscribe({ next: resolve, error: reject });
    });

    expect(res.lead_id).toBe('PI-L-test-123');
    expect(res.result).toBe('created');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [calledUrl, options] = fetchSpy.mock.calls[0];
    expect(calledUrl).toBe('https://api.peopleindex.ai/api/integrations/website-enquiries');
    expect(options.method).toBe('POST');
    expect(options.credentials).toBe('omit');
    expect(options.headers['X-Intake-Key']).toBe((environment as any).peopleIndexIntakeKey);
    expect(options.headers['X-Intake-Timestamp']).toMatch(/^\d+$/);

    const expectedSig = hmacSha256Hex(
      (environment as any).peopleIndexSigningSecret,
      `${options.body}\n${options.headers['X-Intake-Timestamp']}`
    );
    expect(options.headers['X-Intake-Signature']).toBe(expectedSig);
  });

  it('should dispatch both primary CSE lead API and PeopleIndex webhook in submitExpertLead', async () => {
    const resultPromise = new Promise<any>((resolve, reject) => {
      service
        .submitExpertLead('9876543210', '+91', 'destination-uk', 'Destination Specialist Request: UK')
        .subscribe({ next: resolve, error: reject });
    });

    const req = httpMock.expectOne(`${(environment as any).cseApiBaseUrl}/cse/expert-leads`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      phone: '9876543210',
      country_code: '+91',
      source: 'destination-uk',
      notes: 'Destination Specialist Request: UK',
    });
    req.flush({ status: 'success', message: 'Lead saved' });

    const res = await resultPromise;
    expect(res.status).toBe('success');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('should succeed if primary CSE endpoint fails but PeopleIndex webhook succeeds', async () => {
    const resultPromise = new Promise<any>((resolve, reject) => {
      service.submitExpertLead('9876543210', '+91').subscribe({ next: resolve, error: reject });
    });

    const req = httpMock.expectOne(`${(environment as any).cseApiBaseUrl}/cse/expert-leads`);
    req.flush({ message: 'Server error' }, { status: 500, statusText: 'Internal Server Error' });

    const res = await resultPromise;
    expect(res.status).toBe('success');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('should parse international and local phone inputs cleanly', () => {
    expect(service.parsePhoneWithCountryCode('+91 98765 43210')).toEqual({
      countryCode: '+91',
      phone: '9876543210',
    });
    expect(service.parsePhoneWithCountryCode('+971 50 123 4567')).toEqual({
      countryCode: '+971',
      phone: '501234567',
    });
    expect(service.parsePhoneWithCountryCode('9876543210')).toEqual({
      countryCode: '+91',
      phone: '9876543210',
    });
  });

  it('should resolve clear form labels and names across all enquiry sources', () => {
    const masterclass = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'landing-trust-masterclass',
      'Masterclass Registration'
    );
    expect(masterclass.name).toBe('MBBS.net Masterclass Registration');
    expect(masterclass.comments).toContain('Form: Masterclass Registration Modal');

    const roadmap = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'how-we-work-step-3',
      'How We Work - Step 3: University Shortlisting'
    );
    expect(roadmap.name).toBe('MBBS.net Roadmap Enquiry');
    expect(roadmap.comments).toContain('Form: How We Work Roadmap Modal');

    const services = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'service-2',
      'Free Premium Service Consultation: Visa Guidance'
    );
    expect(services.name).toBe('MBBS.net Services Enquiry');
    expect(services.comments).toContain('Form: Free Premium Services Modal');

    const destModal = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'study-in-australia-modal',
      'Study in Australia Modal Lead: Topic: AMC Registration'
    );
    expect(destModal.name).toBe('MBBS.net Destination Enquiry');
    expect(destModal.comments).toContain('Form: Destination Consultation Modal');

    const prepPlan = service.buildPeopleIndexEnquiryPayload(
      '9876543210',
      '+91',
      'neet-prep-plan',
      'NEET Prep 2026 Study Plan Request'
    );
    expect(prepPlan.name).toBe('MBBS.net Test Prep Plan');
    expect(prepPlan.comments).toContain('Form: Test Prep Study Plan Callback');
  });

  it('should include email and contact name in both PeopleIndex webhook and primary API when provided', async () => {
    const resultPromise = new Promise<any>((resolve, reject) => {
      service
        .submitExpertLead(
          '9876543210',
          '+91',
          'agency-partnership-inquiry',
          'Agency: Apex Global | Contact: Vikram Malhotra | Country: India',
          { name: 'Vikram Malhotra (Apex Global)', email: 'director@apexglobal.com' }
        )
        .subscribe({ next: resolve, error: reject });
    });

    const req = httpMock.expectOne(`${(environment as any).cseApiBaseUrl}/cse/expert-leads`);
    expect(req.request.body).toEqual({
      phone: '9876543210',
      country_code: '+91',
      source: 'agency-partnership-inquiry',
      notes: 'Agency: Apex Global | Contact: Vikram Malhotra | Country: India',
      name: 'Vikram Malhotra (Apex Global)',
      email: 'director@apexglobal.com',
    });
    req.flush({ status: 'success', message: 'Lead saved' });

    await resultPromise;

    const [, options] = fetchSpy.mock.calls[0];
    const webhookBody = JSON.parse(options.body);
    expect(webhookBody.name).toBe('Vikram Malhotra (Apex Global)');
    expect(webhookBody.email).toBe('director@apexglobal.com');
    expect(webhookBody.phone).toEqual({ country_code: '91', number: '9876543210' });
    expect(webhookBody.comments).toContain('Form: Agency Partnership Inquiry Form');
  });

  it('should sign and POST Portal Onboarding payload with Portal Onboarding key and secret', async () => {
    const res = await new Promise<any>((resolve, reject) => {
      service
        .submitPortalOnboardingEnquiry('Sanjay Kumar', '9876543210', '+91')
        .subscribe({ next: resolve, error: reject });
    });

    expect(res.lead_id).toBe('PI-L-test-123');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [calledUrl, options] = fetchSpy.mock.calls[0];
    expect(calledUrl).toBe((environment as any).peopleIndexPortalOnboardingWebhookUrl);
    expect(options.method).toBe('POST');
    expect(options.credentials).toBe('omit');
    expect(options.headers['X-Intake-Key']).toBe(
      (environment as any).peopleIndexPortalOnboardingIntakeKey
    );

    const expectedSig = hmacSha256Hex(
      (environment as any).peopleIndexPortalOnboardingSigningSecret,
      `${options.body}\n${options.headers['X-Intake-Timestamp']}`
    );
    expect(options.headers['X-Intake-Signature']).toBe(expectedSig);

    const body = JSON.parse(options.body);
    expect(body.external_id).toMatch(/^mbbs-portal-onboarding-create-account-\d+-[a-z0-9]+$/);
    expect(body.name).toBe('Sanjay Kumar');
    expect(body.phone).toEqual({ country_code: '91', number: '9876543210' });
    expect(body.comments).toContain('Form: Portal Onboarding - Create Account');
    expect(body.comments).toContain('Source: portal-onboarding-create-account');
  });

  it('should target Portal Onboarding test URL when dryRun is true', async () => {
    await new Promise<any>((resolve, reject) => {
      service
        .submitPortalOnboardingEnquiry('Sanjay Kumar', '9876543210', '+44', { dryRun: true })
        .subscribe({ next: resolve, error: reject });
    });

    const [calledUrl, options] = fetchSpy.mock.calls[0];
    expect(calledUrl).toBe((environment as any).peopleIndexPortalOnboardingTestUrl);
    const body = JSON.parse(options.body);
    expect(body.phone).toEqual({ country_code: '44', number: '9876543210' });
  });
});
