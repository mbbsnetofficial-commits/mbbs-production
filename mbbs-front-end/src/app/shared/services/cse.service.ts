import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminCountry, AdminUniversity, GroupedCountryUniversities } from '../models/admin-university.model';
import {
  AdminExpertLeadsResponse,
  ExpertLeadResponse,
  PeopleIndexEnquiryOptions,
  PeopleIndexEnquiryPayload,
  PeopleIndexWebhookResponse,
} from '../models/expert-lead.model';
import { hmacSha256Hex } from '../utils/hmac.utils';
import { INDIA_FALLBACK_COUNTRY, INDIA_FALLBACK_UNIVERSITIES } from '../../students/static/dashboard/components/destinations-map/india-destination.data';

@Injectable({
  providedIn: 'root'
})
export class CseService {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly baseUrl = (environment as any).cseApiBaseUrl || 'https://api2.mbbs.net/api/v1';
  private readonly peopleIndexWebhookUrl =
    (environment as any).peopleIndexWebhookUrl || 'https://api.peopleindex.ai/api/integrations/website-enquiries';
  private readonly peopleIndexIntakeKey =
    (environment as any).peopleIndexIntakeKey || 'piw_2_eb40d4394328f8b0b77e8ba00efda1cfa396964d9a85787d9bccddbaa8cb1f81';
  private readonly peopleIndexSigningSecret =
    (environment as any).peopleIndexSigningSecret || 'e47201277b1f7543c63a16203150bf8f61f9ed7dabe096867ce634f99e02d38b';
  private readonly peopleIndexPortalOnboardingWebhookUrl =
    (environment as any).peopleIndexPortalOnboardingWebhookUrl ||
    'https://api.peopleindex.ai/api/integrations/website-enquiries';
  private readonly peopleIndexPortalOnboardingTestUrl =
    (environment as any).peopleIndexPortalOnboardingTestUrl ||
    'https://api.peopleindex.ai/api/integrations/website-enquiries/test';
  private readonly peopleIndexPortalOnboardingIntakeKey =
    (environment as any).peopleIndexPortalOnboardingIntakeKey ||
    'piw_2_94b6ea08b0314f13600309005e430088733afc7636d09377a8c9ed3153a8c768';
  private readonly peopleIndexPortalOnboardingSigningSecret =
    (environment as any).peopleIndexPortalOnboardingSigningSecret ||
    '78ada8babea8b5e511ebc40ebf10b4a47c22f6c875157c223068cde5ababc21e';

  private adminCountriesResponseCache$: Observable<{ status: string; count: number; data: AdminCountry[] }> | null = null;
  private groupedUniversitiesCache$: Observable<GroupedCountryUniversities[]> | null = null;

  getAdminCountriesResponse(): Observable<{ status: string; count: number; data: AdminCountry[] }> {
    if (this.adminCountriesResponseCache$) {
      return this.adminCountriesResponseCache$;
    }

    const fallback = this.getFallbackAdminCountries();
    if (!this.http) {
      return of({ status: 'fallback', count: fallback.length, data: fallback });
    }

    const url = `${this.baseUrl}/cse/admin/countries`;
    this.adminCountriesResponseCache$ = this.http.get<any>(url).pipe(
      timeout(4000),
      map(res => {
        let list: AdminCountry[] = [];
        if (res && Array.isArray(res.data)) {
          list = res.data;
        } else if (Array.isArray(res)) {
          list = res;
        }
        if (list.length > 0) {
          const hasIndia = list.some(c => c && (c.country_code?.toUpperCase() === 'IN' || c._id === 'c_in'));
          const data = hasIndia ? list : [...list, INDIA_FALLBACK_COUNTRY];
          return {
            status: res.status || 'success',
            count: data.length,
            data
          };
        }
        return { status: 'fallback', count: fallback.length, data: fallback };
      }),
      catchError(err => {
        console.warn('API /cse/admin/countries error, falling back:', err);
        return of({ status: 'fallback', count: fallback.length, data: fallback });
      }),
      shareReplay(1)
    );

    return this.adminCountriesResponseCache$;
  }

  getAdminCountries(): Observable<AdminCountry[]> {
    return this.getAdminCountriesResponse().pipe(map(res => res.data));
  }

  /**
   * Splits a free-form phone input (such as "+91 98765 43210" or "9876543210")
   * into a normalized country code ("+91") and local digit string ("9876543210").
   */
  parsePhoneWithCountryCode(
    rawPhone: string,
    fallbackCountryCode = '+91'
  ): { countryCode: string; phone: string } {
    const trimmed = (rawPhone || '').trim();
    const fallbackDigits = (fallbackCountryCode || '+91').replace(/\D/g, '') || '91';
    const normalizedFallback = `+${fallbackDigits}`;

    const spacedIntlMatch = trimmed.match(/^\+(\d{1,3})[\s-]+(.+)$/);
    if (spacedIntlMatch) {
      return {
        countryCode: `+${spacedIntlMatch[1]}`,
        phone: spacedIntlMatch[2].replace(/\D/g, ''),
      };
    }

    const digits = trimmed.replace(/\D/g, '');
    if (trimmed.startsWith('+') && digits.length > 10) {
      const dialCodeLen = digits.length - 10;
      if (dialCodeLen >= 1 && dialCodeLen <= 3) {
        return {
          countryCode: `+${digits.slice(0, dialCodeLen)}`,
          phone: digits.slice(dialCodeLen),
        };
      }
    }

    if (digits.length === 12 && digits.startsWith('91')) {
      return { countryCode: '+91', phone: digits.slice(2) };
    }

    return { countryCode: normalizedFallback, phone: digits };
  }

  /**
   * Resolves clear form metadata (form label, enquiry name, optional email, and details)
   * for PeopleIndex CRM from the submitting component's source slug and notes.
   */
  private resolvePeopleIndexFormContext(
    source: string,
    notes: string,
    options?: PeopleIndexEnquiryOptions
  ): { formLabel: string; leadName: string; email?: string; details: string } {
    const cleanSource = (source || 'website-enquiry').trim().toLowerCase();
    const trimmedNotes = (notes || '').trim();

    const rules: Array<{
      matches: (s: string) => boolean;
      formLabel: string;
      leadName: string;
      defaultDetails: string;
    }> = [
      {
        matches: (s) => s === 'landing-expert-callback-banner',
        formLabel: 'Talk to Expert Banner',
        leadName: 'MBBS.net Expert Callback',
        defaultDetails: 'Any country, any course - Expert Callback Banner',
      },
      {
        matches: (s) =>
          s === 'students-interested-perks' || s === 'abroad dream' || s.includes('guidebook'),
        formLabel: 'Guide Download Modal',
        leadName: 'MBBS.net Guide Download',
        defaultDetails: 'Share your number here - Instant Guide Access',
      },
      {
        matches: (s) => s.includes('education-loan'),
        formLabel: 'Education Loan Callback',
        leadName: 'MBBS.net Loan Enquiry',
        defaultDetails: 'Education Loan Callback Request',
      },
      {
        matches: (s) => s.includes('masterclass'),
        formLabel: 'Masterclass Registration Modal',
        leadName: 'MBBS.net Masterclass Registration',
        defaultDetails: 'Join free Masterclass - Callback Registration',
      },
      {
        matches: (s) => s.includes('demo'),
        formLabel: 'Test Prep Demo Callback',
        leadName: 'MBBS.net Test Prep Demo',
        defaultDetails: 'Free Demo Class Callback Request',
      },
      {
        matches: (s) => s === 'neet-prep-plan' || s === 'ucat-prep-plan',
        formLabel: 'Test Prep Study Plan Callback',
        leadName: 'MBBS.net Test Prep Plan',
        defaultDetails: 'Test Prep Study Plan Request',
      },
      {
        matches: (s) => s === 'neet-prep-advisor' || s === 'ucat-prep-advisor',
        formLabel: 'Test Prep Advisor Callback',
        leadName: 'MBBS.net Test Prep Advisor',
        defaultDetails: 'Test Prep Medical Advisor Callback',
      },
      {
        matches: (s) => s.startsWith('how-we-work'),
        formLabel: 'How We Work Roadmap Modal',
        leadName: 'MBBS.net Roadmap Enquiry',
        defaultDetails: 'How We Work Step Callback',
      },
      {
        matches: (s) => s.startsWith('service-') || s === 'free-premium-services',
        formLabel: 'Free Premium Services Modal',
        leadName: 'MBBS.net Services Enquiry',
        defaultDetails: 'Free Premium Services Consultation',
      },
      {
        matches: (s) => s.includes('highlights-inline-form'),
        formLabel: 'Destination Highlights Inline Form',
        leadName: 'MBBS.net Destination Enquiry',
        defaultDetails: 'Study Destination Highlights Callback Form',
      },
      {
        matches: (s) => s.includes('mid-banner-callback'),
        formLabel: 'Destination Mid-Page Banner',
        leadName: 'MBBS.net Destination Enquiry',
        defaultDetails: 'Study Destination Mid-Page Callback Banner',
      },
      {
        matches: (s) => s.startsWith('study-in-') && s.endsWith('-modal'),
        formLabel: 'Destination Consultation Modal',
        leadName: 'MBBS.net Destination Enquiry',
        defaultDetails: 'Study Destination Modal Consultation',
      },
      {
        matches: (s) => s === 'agency-partnership-inquiry',
        formLabel: 'Agency Partnership Inquiry Form',
        leadName: 'MBBS.net Agency Partnership Inquiry',
        defaultDetails: 'B2B Agency Onboarding Application',
      },
      {
        matches: (s) => s === 'portal-onboarding-create-account',
        formLabel: 'Portal Onboarding - Create Account',
        leadName: 'MBBS.net Portal Onboarding',
        defaultDetails: 'Student Account Onboarding (WhatsApp OTP Verification)',
      },
    ];

    const matched = rules.find((rule) => rule.matches(cleanSource));
    let formLabel = options?.formLabel?.trim() || matched?.formLabel || 'Request Callback Modal';
    let leadName = matched?.leadName || 'MBBS.net Callback Enquiry';
    const defaultDetails = matched?.defaultDetails || 'Save big on application fees - Request Callback';

    const nameMatch = trimmedNotes.match(/Name:\s*([^|,\n]+)/i);
    if (options?.name?.trim()) {
      leadName = options.name.trim();
    } else if (nameMatch?.[1]?.trim()) {
      leadName = nameMatch[1].trim();
    }

    const emailMatch = trimmedNotes.match(/Email:\s*([^\s|,\n]+@[^\s|,\n]+)/i);
    const resolvedEmail = options?.email?.trim() || emailMatch?.[1]?.trim() || undefined;

    return {
      formLabel,
      leadName,
      ...(resolvedEmail ? { email: resolvedEmail } : {}),
      details: trimmedNotes || defaultDetails,
    };
  }

  /**
   * Builds the PeopleIndex website-enquiries webhook JSON payload from form inputs.
   */
  buildPeopleIndexEnquiryPayload(
    phone: string,
    countryCode = '+91',
    source = 'landing-expert-callback-banner',
    notes = '',
    options?: PeopleIndexEnquiryOptions
  ): PeopleIndexEnquiryPayload {
    const cleanNumber = (phone || '').replace(/\D/g, '');
    const cleanCountryCode = (countryCode || '+91').replace(/\D/g, '') || '91';
    const safeSourceSlug =
      (source || 'website')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'website';

    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const { formLabel, leadName, email, details } = this.resolvePeopleIndexFormContext(
      source,
      notes,
      options
    );
    const pagePath = typeof window !== 'undefined' && window.location ? window.location.pathname : '/';

    return {
      external_id: `mbbs-${safeSourceSlug}-${uniqueSuffix}`,
      name: leadName,
      phone: {
        country_code: cleanCountryCode,
        number: cleanNumber,
      },
      ...(email ? { email } : {}),
      comments: `Form: ${formLabel} | Source: ${source} | Details: ${details} | Page: ${pagePath}`,
    };
  }

  /**
   * Shared signed POST dispatcher for any PeopleIndex webhook intake channel.
   * Signing format: lowercase hex HMAC-SHA256(signingSecret, `${rawBody}\n${unixTimestamp}`).
   */
  private postSignedPeopleIndexWebhook(
    webhookUrl: string,
    intakeKey: string,
    signingSecret: string,
    payload: PeopleIndexEnquiryPayload
  ): Observable<PeopleIndexWebhookResponse> {
    if (typeof fetch !== 'function') {
      return throwError(() => new Error('Fetch API is not available in this environment'));
    }

    const rawBody = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = hmacSha256Hex(signingSecret, `${rawBody}\n${timestamp}`);

    return new Observable<PeopleIndexWebhookResponse>((observer) => {
      fetch(webhookUrl, {
        method: 'POST',
        credentials: 'omit',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'X-Intake-Key': intakeKey,
          'X-Intake-Timestamp': timestamp,
          'X-Intake-Signature': signature,
        },
        body: rawBody,
      })
        .then(async (res) => {
          const text = await res.text();
          let data: PeopleIndexWebhookResponse = {};
          try {
            data = text ? (JSON.parse(text) as PeopleIndexWebhookResponse) : {};
          } catch {
            data = { error: text };
          }
          if (!res.ok) {
            throw new Error(data.error || `PeopleIndex webhook HTTP ${res.status}`);
          }
          observer.next(data);
          observer.complete();
        })
        .catch((err) => {
          observer.error(err);
        });
    }).pipe(timeout(10000));
  }

  /**
   * Sends a signed POST request (X-Intake-Key, X-Intake-Timestamp, X-Intake-Signature)
   * directly to the PeopleIndex website-enquiries webhook.
   */
  submitPeopleIndexEnquiry(
    phone: string,
    countryCode = '+91',
    source = 'landing-expert-callback-banner',
    notes = '',
    options?: PeopleIndexEnquiryOptions
  ): Observable<PeopleIndexWebhookResponse> {
    const payload = this.buildPeopleIndexEnquiryPayload(phone, countryCode, source, notes, options);
    return this.postSignedPeopleIndexWebhook(
      this.peopleIndexWebhookUrl,
      this.peopleIndexIntakeKey,
      this.peopleIndexSigningSecret,
      payload
    );
  }

  /**
   * Sends a signed POST request to the dedicated PeopleIndex Portal Onboarding webhook channel
   * when a new student account is successfully created from sign-up (OTP verified).
   */
  submitPortalOnboardingEnquiry(
    fullName: string,
    phone: string,
    countryCode = '+91',
    options?: { dryRun?: boolean; notes?: string; email?: string }
  ): Observable<PeopleIndexWebhookResponse> {
    const cleanName = (fullName || '').trim() || 'MBBS.net Student';
    const notes =
      (options?.notes || '').trim() ||
      'Student Account Created via Sign Up (WhatsApp OTP Verified)';
    const payload = this.buildPeopleIndexEnquiryPayload(
      phone,
      countryCode,
      'portal-onboarding-create-account',
      notes,
      {
        name: cleanName,
        email: options?.email,
        formLabel: 'Portal Onboarding - Create Account',
      }
    );
    const targetUrl = options?.dryRun
      ? this.peopleIndexPortalOnboardingTestUrl
      : this.peopleIndexPortalOnboardingWebhookUrl;

    return this.postSignedPeopleIndexWebhook(
      targetUrl,
      this.peopleIndexPortalOnboardingIntakeKey,
      this.peopleIndexPortalOnboardingSigningSecret,
      payload
    );
  }

  /**
   * Submit an expert callback / enquiry lead in parallel to:
   * 1. Primary MBBS.net CSE backend (`POST ${baseUrl}/cse/expert-leads`)
   * 2. PeopleIndex CRM webhook (`POST https://api.peopleindex.ai/api/integrations/website-enquiries`)
   *
   * Succeeds as soon as at least one destination records the enquiry so student/partner UX remains resilient.
   */
  submitExpertLead(
    phone: string,
    countryCode = '+91',
    source = 'landing-expert-callback-banner',
    notes = '',
    options?: PeopleIndexEnquiryOptions
  ): Observable<ExpertLeadResponse> {
    const url = `${this.baseUrl}/cse/expert-leads`;
    const payload: Record<string, string> = {
      phone,
      country_code: countryCode,
      source,
      notes,
    };
    if (options?.name?.trim()) {
      payload['name'] = options.name.trim();
    }
    if (options?.email?.trim()) {
      payload['email'] = options.email.trim();
    }

    const primaryRequest$: Observable<ExpertLeadResponse> = this.http
      ? this.http.post<ExpertLeadResponse>(url, payload)
      : new Observable<ExpertLeadResponse>((observer) => {
          fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
            .then(async (res) => {
              const data = (await res.json()) as ExpertLeadResponse;
              if (!res.ok) {
                throw new Error(data?.message || `Primary CSE API HTTP ${res.status}`);
              }
              observer.next(data);
              observer.complete();
            })
            .catch((err) => {
              observer.error(err);
            });
        });

    const primary$ = primaryRequest$.pipe(
      map((data) => ({ ok: true as const, data })),
      catchError((error) => of({ ok: false as const, error }))
    );

    const webhook$ = this.submitPeopleIndexEnquiry(phone, countryCode, source, notes, options).pipe(
      map((data) => ({ ok: true as const, data })),
      catchError((error) => of({ ok: false as const, error }))
    );

    return forkJoin({ primary: primary$, webhook: webhook$ }).pipe(
      map(({ primary, webhook }) => {
        if (primary.ok) {
          return primary.data;
        }
        if (webhook.ok) {
          return {
            status: 'success',
            message: 'Enquiry recorded successfully',
            data: {
              phone,
              country_code: countryCode,
              source,
              notes,
            },
          };
        }
        throw primary.error || webhook.error;
      })
    );
  }

  /**
   * Fetch expert callback leads for admin portal with pagination, status filter, and search
   */
  getAdminExpertLeads(params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Observable<AdminExpertLeadsResponse> {
    const url = `${this.baseUrl}/cse/admin/expert-leads`;
    let httpParams = new HttpParams();
    if (params) {
      if (params.page) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
      if (params.status) httpParams = httpParams.set('status', params.status);
      if (params.search) httpParams = httpParams.set('search', params.search);
    }
    if (!this.http) {
      return of({ status: 'fallback', total: 0, page: 1, limit: 10, totalPages: 1, data: [] });
    }
    return this.http.get<AdminExpertLeadsResponse>(url, { params: httpParams });
  }

  getAdminUniversities(): Observable<AdminUniversity[]> {
    if (!this.http) {
      return of(this.getFallbackAdminUniversities());
    }
    const url = `${this.baseUrl}/cse/admin/universities`;
    return this.http.get<any>(url).pipe(
      timeout(4000),
      map(res => {
        let list: AdminUniversity[] = [];
        if (res && Array.isArray(res.data)) {
          list = res.data;
        } else if (Array.isArray(res)) {
          list = res;
        }
        if (list.length > 0) {
          const hasIndia = list.some(u => u && (String(u.country_id) === 'c_in' || u._id?.startsWith('u_in')));
          return hasIndia ? list : [...list, ...INDIA_FALLBACK_UNIVERSITIES];
        }
        return this.getFallbackAdminUniversities();
      }),
      catchError(err => {
        console.warn('API /cse/admin/universities error, falling back:', err);
        return of(this.getFallbackAdminUniversities());
      })
    );
  }

  getGroupedUniversities(): Observable<GroupedCountryUniversities[]> {
    if (this.groupedUniversitiesCache$) {
      return this.groupedUniversitiesCache$;
    }

    this.groupedUniversitiesCache$ = forkJoin({
      countries: this.getAdminCountries(),
      universities: this.getAdminUniversities()
    }).pipe(
      map(({ countries, universities }) => {
        const activeCountries = (countries || [])
          .filter(c => c && c.status !== 'INACTIVE')
          .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

        const activeUniversities = (universities || []).filter(u => u && u.status !== 'INACTIVE');

        const grouped: GroupedCountryUniversities[] = [];

        for (const c of activeCountries) {
          const matchingUnis = activeUniversities.filter(u => String(u.country_id) === String(c._id));
          if (matchingUnis.length > 0) {
            grouped.push({
              countryId: c._id,
              countryName: c.name,
              countryCode: c.country_code || '',
              displayOrder: c.display_order ?? 0,
              universities: matchingUnis
            });
          }
        }

        const hasIndiaGroup = grouped.some(g => g.countryCode?.toUpperCase() === 'IN' || g.countryId === 'c_in');
        if (!hasIndiaGroup) {
          grouped.push({
            countryId: INDIA_FALLBACK_COUNTRY._id,
            countryName: INDIA_FALLBACK_COUNTRY.name,
            countryCode: INDIA_FALLBACK_COUNTRY.country_code,
            displayOrder: INDIA_FALLBACK_COUNTRY.display_order,
            universities: INDIA_FALLBACK_UNIVERSITIES,
          });
        }

        if (grouped.length === 0) {
          return this.getMockGroupedUniversities();
        }

        return grouped;
      }),
      catchError(() => of(this.getMockGroupedUniversities())),
      shareReplay(1)
    );

    return this.groupedUniversitiesCache$;
  }

  getFallbackAdminCountries(): AdminCountry[] {
    return this.getMockGroupedUniversities().map(g => ({
      _id: g.countryId,
      name: g.countryName,
      slug: g.countryName.toLowerCase().replace(/\s+/g, '-'),
      country_code: g.countryCode,
      status: 'ACTIVE',
      display_order: g.displayOrder,
    }));
  }

  getFallbackAdminUniversities(): AdminUniversity[] {
    return this.getMockGroupedUniversities().flatMap(g => g.universities);
  }

  getMockGroupedUniversities(): GroupedCountryUniversities[] {
    return [
      {
        countryId: 'c_au',
        countryName: 'Australia',
        countryCode: 'AU',
        displayOrder: 1,
        universities: [
          { _id: 'u_au1', country_id: 'c_au', name: 'Adelaide University', status: 'ACTIVE' },
          { _id: 'u_au2', country_id: 'c_au', name: 'James Cook University', status: 'ACTIVE' },
          { _id: 'u_au3', country_id: 'c_au', name: 'University of Sydney', status: 'ACTIVE' },
          { _id: 'u_au4', country_id: 'c_au', name: 'Monash University', status: 'ACTIVE' },
          { _id: 'u_au5', country_id: 'c_au', name: 'University of Queensland', status: 'ACTIVE' },
        ]
      },
      {
        countryId: 'c_ru',
        countryName: 'Russia',
        countryCode: 'RU',
        displayOrder: 2,
        universities: [
          { _id: 'u_ru1', country_id: 'c_ru', name: 'First Moscow State Medical University', status: 'ACTIVE' },
          { _id: 'u_ru2', country_id: 'c_ru', name: 'Pirogov Russian National Research Medical University', status: 'ACTIVE' },
          { _id: 'u_ru3', country_id: 'c_ru', name: 'Kazan State Medical University', status: 'ACTIVE' },
          { _id: 'u_ru4', country_id: 'c_ru', name: 'Crimea Federal University', status: 'ACTIVE' },
        ]
      },
      {
        countryId: 'c_ge',
        countryName: 'Georgia',
        countryCode: 'GE',
        displayOrder: 3,
        universities: [
          { _id: 'u_ge1', country_id: 'c_ge', name: 'Tbilisi State Medical University', status: 'ACTIVE' },
          { _id: 'u_ge2', country_id: 'c_ge', name: 'Batum Shota Rustaveli State University', status: 'ACTIVE' },
          { _id: 'u_ge3', country_id: 'c_ge', name: 'Akaki Tsereteli State University', status: 'ACTIVE' },
        ]
      },
      {
        countryId: 'c_kz',
        countryName: 'Kazakhstan',
        countryCode: 'KZ',
        displayOrder: 4,
        universities: [
          { _id: 'u_kza1', country_id: 'c_kz', name: 'Kazakh National Medical University', status: 'ACTIVE' },
          { _id: 'u_kza2', country_id: 'c_kz', name: 'Astana Medical University', status: 'ACTIVE' },
          { _id: 'u_kza3', country_id: 'c_kz', name: 'Semey State Medical University', status: 'ACTIVE' },
        ]
      },
      {
        countryId: 'c_kg',
        countryName: 'Kyrgyzstan',
        countryCode: 'KG',
        displayOrder: 5,
        universities: [
          { _id: 'u_kg1', country_id: 'c_kg', name: 'Kyrgyz State Medical Academy', status: 'ACTIVE' },
          { _id: 'u_kg2', country_id: 'c_kg', name: 'Osh State University Medical Faculty', status: 'ACTIVE' },
          { _id: 'u_kg3', country_id: 'c_kg', name: 'Asian Medical Institute', status: 'ACTIVE' },
        ]
      },
      {
        countryId: 'c_uz',
        countryName: 'Uzbekistan',
        countryCode: 'UZ',
        displayOrder: 6,
        universities: [
          { _id: 'u_uz1', country_id: 'c_uz', name: 'Tashkent Medical Academy', status: 'ACTIVE' },
          { _id: 'u_uz2', country_id: 'c_uz', name: 'Samarkand State Medical University', status: 'ACTIVE' },
          { _id: 'u_uz3', country_id: 'c_uz', name: 'Bukhara State Medical Institute', status: 'ACTIVE' },
        ]
      },
      {
        countryId: INDIA_FALLBACK_COUNTRY._id,
        countryName: INDIA_FALLBACK_COUNTRY.name,
        countryCode: INDIA_FALLBACK_COUNTRY.country_code,
        displayOrder: INDIA_FALLBACK_COUNTRY.display_order,
        universities: INDIA_FALLBACK_UNIVERSITIES,
      },
    ];
  }
}
