# PeopleIndex Website Enquiries Webhook Integration

This document describes the end-to-end PeopleIndex CRM webhook process, payload contract, HMAC-SHA256 signing flow, and every enquiry/callback entry point wired in `mbbs-front-end`.

---

## 1. Architecture & Dual-Dispatch Flow

All public lead, callback, guide-download, masterclass, and partnership enquiry forms route through a single centralized service method:

- **Service:** [`CseService.submitExpertLead`](../src/app/shared/services/cse.service.ts)
- **Webhook Helper:** [`CseService.submitPeopleIndexEnquiry`](../src/app/shared/services/cse.service.ts)
- **Payload Builder:** [`CseService.buildPeopleIndexEnquiryPayload`](../src/app/shared/services/cse.service.ts)
- **Signer:** [`hmacSha256Hex`](../src/app/shared/utils/hmac.utils.ts)
- **Models:** [`PeopleIndexEnquiryPayload`](../src/app/shared/models/expert-lead.model.ts)

When any form submits:

1. Input phone number (and optional free-form international prefix via `parsePhoneWithCountryCode`) is normalized into digits and a country code (`+91` default).
2. `CseService.submitExpertLead(...)` dispatches **two requests in parallel** via RxJS `forkJoin`:
   - **Primary Backend:** `POST ${environment.cseApiBaseUrl}/cse/expert-leads`
   - **PeopleIndex CRM Webhook:** `POST ${environment.peopleIndexWebhookUrl}` (`https://api.peopleindex.ai/api/integrations/website-enquiries`)
3. Each branch catches its own error independently. `submitExpertLead` succeeds as soon as **either** destination records the enquiry, ensuring student/partner UX stays resilient even if one endpoint experiences transient downtime.

---

## 2. Webhook Request Format & HMAC-SHA256 Signing

### Environment Configuration

Configured in [`src/environments/environment.ts`](../src/environments/environment.ts) and [`src/environments/environment.prod.ts`](../src/environments/environment.prod.ts) across **two intake channels**:

1. **Website Enquiries Channel** (all landing/modal/callback/agency-inquiry forms):
   - `peopleIndexWebhookUrl`: `https://api.peopleindex.ai/api/integrations/website-enquiries`
   - `peopleIndexIntakeKey`: Intake key sent in `X-Intake-Key`
   - `peopleIndexSigningSecret`: HMAC-SHA256 secret used to compute `X-Intake-Signature`

2. **Portal Onboarding Channel** (Student Create Account `/auth/register`):
   - `peopleIndexPortalOnboardingWebhookUrl`: `https://api.peopleindex.ai/api/integrations/website-enquiries`
   - `peopleIndexPortalOnboardingTestUrl`: `https://api.peopleindex.ai/api/integrations/website-enquiries/test`
   - `peopleIndexPortalOnboardingIntakeKey`: Portal Onboarding intake key (`X-Intake-Key`)
   - `peopleIndexPortalOnboardingSigningSecret`: Portal Onboarding HMAC-SHA256 signing secret (`X-Intake-Signature`)

### Portal Onboarding (Create Account) Flow

```mermaid
sequenceDiagram
  autonumber
  participant U as Student (/auth/register)
  participant A as AuthService
  participant O as OTP Screen (/auth/otp)
  participant C as CseService (Portal Onboarding)
  participant P as PeopleIndex CRM (/website-enquiries)

  U->>A: POST /auth/sign-up (Full Name + WhatsApp Number)
  A-->>U: 200 OK (WhatsApp OTP dispatched)
  U->>O: Redirect to /auth/otp (stores pending registration in sessionStorage)
  O->>A: POST /auth/sign-up/verify-otp (4-digit OTP)
  alt OTP Verified (New User Created)
    A-->>O: 200 OK (accessToken, student_id, user)
    O->>C: submitPortalOnboardingEnquiry(fullName, digits, countryCode, { email, notes })
    C->>P: POST signed JSON (X-Intake-Key, X-Intake-Timestamp, X-Intake-Signature)
    P-->>C: 201 Created (branch=Chennai, source=Portal Onboarding, status=New)
    O-->>U: Redirect to /dynamic/neet
  else Invalid/Expired OTP
    A-->>O: 400 Error (Webhook NOT dispatched)
  end
```

1. Student fills **Full name** + **WhatsApp Number** (country code + 10-digit number) and accepts Terms on [`Register`](../src/app/students/auth/components/register/register.ts).
2. Clicking **Continue to verify OTP** calls `AuthService.register({ fullName, phoneNumber })` (`POST /api/v1/auth/sign-up`). Pending registration details (`pendingFullName`, `pendingCountryCode`, `pendingPhoneDigits`, `pendingAuthPurpose='register'`) are saved to `sessionStorage`, and the student navigates to `/auth/otp`.
3. On `/auth/otp`, submitting the OTP calls `AuthService.verifyRegisterOtp({ phoneNumber, otp })` (`POST /api/v1/auth/sign-up/verify-otp`).
4. **Only when `verifyRegisterOtp` succeeds (new user account is created):**
   - [`Otp.verifyOtp`](../src/app/students/auth/components/otp/otp.ts) **awaits** [`CseService.submitPortalOnboardingEnquiry`](../src/app/shared/services/cse.service.ts) via `switchMap` (5s timeout, `keepalive: true`, non-blocking `catchError`) before redirecting to `/dynamic/neet`.
   - The request uses `peopleIndexPortalOnboardingIntakeKey` + `peopleIndexPortalOnboardingSigningSecret` targeting `peopleIndexPortalOnboardingWebhookUrl` (or `peopleIndexPortalOnboardingTestUrl` when `{ dryRun: true }` is passed), including `student_id` and `email` (when returned by the backend).
   - If OTP verification fails or the user logs in via `/auth/login`, the Portal Onboarding webhook does **not** fire. Additionally, if a phone number already exists in the PeopleIndex branch (`Chennai`), PeopleIndex may deduplicate/attach to the existing CRM lead rather than creating a duplicate `New` card.

### Dry-Run Verification Command

Run the built-in verification script against PeopleIndex's `/test` endpoints (zero production CRM side effects):

```bash
npm run verify:webhooks
```

### JSON Payload Schema

```json
{
  "external_id": "mbbs-students-interested-perks-1796817150000-ab12cd",
  "name": "MBBS.net Guide Download",
  "phone": {
    "country_code": "91",
    "number": "9876543210"
  },
  "email": "optional@example.com",
  "comments": "Form: Guide Download Modal | Source: students-interested-perks | Details: Perk Specialist Request: Study Abroad | Page: /"
}
```

- `external_id`: Unique deterministic-prefix identifier (`mbbs-<source-slug>-<timestamp>-<random6>`).
- `name`: Explicit `options.name` -> extracted `Name: ...` from `notes` -> mapped form context name.
- `phone.country_code`: Digits only (e.g. `"91"`).
- `phone.number`: Digits only (e.g. `"9876543210"`).
- `email` *(optional)*: Included when provided by the form (e.g. Agency Partnership Inquiry) or parsed from `Email: ...` in `notes`.
- `comments`: Structured audit string containing `Form`, `Source`, `Details`, and `Page` path.

### Signing Headers

1. Serialize the payload once: `rawBody = JSON.stringify(payload)`
2. Compute UNIX epoch seconds: `timestamp = String(Math.floor(Date.now() / 1000))`
3. Compute lowercase hex HMAC-SHA256 using `hmacSha256Hex(signingSecret, `${rawBody}\n${timestamp}`)`
4. Send `fetch(peopleIndexWebhookUrl, { method: 'POST', credentials: 'omit', ... })` with headers:
   - `Content-Type: application/json`
   - `X-Intake-Key: <peopleIndexIntakeKey>`
   - `X-Intake-Timestamp: <timestamp>`
   - `X-Intake-Signature: <signature>`

---

## 3. Bound Forms & Source Mapping Matrix

| Component | `source` Value | Resolved `Form` Label | Resolved Default `name` |
| :--- | :--- | :--- | :--- |
| `ExpertCallbackBanner` | `landing-expert-callback-banner` | `Talk to Expert Banner` | `MBBS.net Expert Callback` |
| `StudentsInterestedPerks` | `students-interested-perks` | `Guide Download Modal` | `MBBS.net Guide Download` |
| `AbroadDreamResources` | `abroad dream` | `Guide Download Modal` | `MBBS.net Guide Download` |
| `NeetPrepComponent` / `UcatPrepComponent` (Guidebook) | `neet-prep-guidebook` / `ucat-prep-guidebook` | `Guide Download Modal` | `MBBS.net Guide Download` |
| `TrustMasterclassBanner` | `landing-trust-masterclass` | `Masterclass Registration Modal` | `MBBS.net Masterclass Registration` (or `Name:` if supplied) |
| `NeetPrepComponent` / `UcatPrepComponent` (Masterclass) | `neet-prep-masterclass` / `ucat-prep-masterclass` | `Masterclass Registration Modal` | `MBBS.net Masterclass Registration` |
| `TestPrepCurriculum` | `test prep demo` | `Test Prep Demo Callback` | `MBBS.net Test Prep Demo` |
| `NeetPrepComponent` / `UcatPrepComponent` (Demo) | `neet-prep-demo` / `ucat-prep-demo` | `Test Prep Demo Callback` | `MBBS.net Test Prep Demo` |
| `NeetPrepComponent` / `UcatPrepComponent` (Study Plan) | `neet-prep-plan` / `ucat-prep-plan` | `Test Prep Study Plan Callback` | `MBBS.net Test Prep Plan` |
| `NeetPrepComponent` / `UcatPrepComponent` (Advisor) | `neet-prep-advisor` / `ucat-prep-advisor` | `Test Prep Advisor Callback` | `MBBS.net Test Prep Advisor` |
| `EducationLoan` | `education-loan` / `education-loan-<bankId>` | `Education Loan Callback` | `MBBS.net Loan Enquiry` |
| `HowWeWork` | `how-we-work` / `how-we-work-step-<id>` | `How We Work Roadmap Modal` | `MBBS.net Roadmap Enquiry` |
| `FreePremiumServices` | `free-premium-services` / `service-<id>` | `Free Premium Services Modal` | `MBBS.net Services Enquiry` |
| `StudyDestinationComponent` / `StudyInUk` (Highlights) | `<slug>-highlights-inline-form` | `Destination Highlights Inline Form` | `MBBS.net Destination Enquiry` |
| `StudyInUk` (Mid Banner) | `uk-mid-banner-callback` | `Destination Mid-Page Banner` | `MBBS.net Destination Enquiry` |
| `StudyDestinationComponent` / `StudyInUk` (Modal) | `study-in-<slug>-modal` | `Destination Consultation Modal` | `MBBS.net Destination Enquiry` |
| `DestinationsShowcase` | `destination-<id>` / `destinations-showcase` | `Request Callback Modal` | `MBBS.net Callback Enquiry` |
| `AgencyLandingComponent` | `agency-partnership-inquiry` | `Agency Partnership Inquiry Form` | `<contact_name> (<agency_name>)` + `email` |
| `Register` (Portal Onboarding) | `portal-onboarding-create-account` | `Portal Onboarding - Create Account` | Student `fullName` (dedicated Portal Onboarding intake key) |
