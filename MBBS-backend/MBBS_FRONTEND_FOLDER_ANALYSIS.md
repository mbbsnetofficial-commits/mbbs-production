# MBBS Frontend Folder Analysis Report

**Project:** MBBS.net ApplyBoard-Inspired International Medical Education Platform  
**Target:** Angular Frontend Architecture & Directory Trees  
**Date:** November 2026  
**Status:** Comprehensive Analysis Complete  

---

## 1. Executive Summary

The MBBS.net frontend ecosystem consists of two specialized Angular web applications:

1. **MBBS Main Application (`mbbs-front-end` — `/Users/ajaysuresh/Documents/mbbs-front-end`)**:
   - Modern Angular (v18+) with standalone components, native Angular Signals (`signal`, `computed`), and SSR support (`server.mjs`).
   - Serves both **Students** (landing, 3D interactive destination map, country pages, university finder, admissions, profile, mock tests) and **University Partners** (partner login, dashboard, student discovery, admission offer issuing, templates).
   
2. **MBBS Platform Administration Portal (`Admin-MBBS` — `/Users/ajaysuresh/Documents/Admin-MBBS`)**:
   - Angular administrative suite for country/university/course database management, bulk CSV data ingestion, expert callback lead resolution, university account provisioning, and access request reviews.

---

## 2. Main Frontend Application (`mbbs-front-end`) Directory Tree

```text
mbbs-front-end/
├── public/                             # Static assets, country flags, guidebook PDFs, favicon
├── src/
│   ├── app/
│   │   ├── layouts/
│   │   │   ├── dynamic-layouts/        # Authenticated student portal shell (sidebar, user menu, breadcrumbs)
│   │   │   └── static-layout/          # Public marketing & study destination shell (header, footer, drawer)
│   │   ├── shared/
│   │   │   ├── components/             # Global 404, modals, toast components
│   │   │   ├── constants/              # Global destination lists & currency maps
│   │   │   ├── data/                   # Fallback university dataset & India destination data
│   │   │   ├── interceptors/           # HTTP error interceptor & bearer token injection
│   │   │   ├── models/                 # Shared domain interfaces (AdminUniversity, ExpertLead, etc.)
│   │   │   ├── services/
│   │   │   │   ├── cse.service.ts      # Core API client for countries, universities, expert leads
│   │   │   │   └── seo.service.ts      # Dynamic meta tags, OpenGraph, JSON-LD Schema.org
│   │   │   ├── ui/                     # Atoms: logo loader, icon sprites, responsive image components
│   │   │   └── utils/                  # Safe error extraction & mathematical helpers
│   │   ├── students/
│   │   │   ├── auth/                   # Student Login, Signup, OTP, Password Reset, Auth Guard
│   │   │   ├── dynamic/
│   │   │   │   ├── admissions/         # Student ApplyBoard-style Admission Suite
│   │   │   │   │   ├── components/
│   │   │   │   │   │   ├── invites/    # Student invitations, offer cards, accept/decline workflows
│   │   │   │   │   │   └── profile/    # Student profile: personal, 10th/12th academic, NEET, preferences
│   │   │   │   │   ├── constants/      # ADMISSIONS_API endpoint definitions
│   │   │   │   │   ├── models/         # StudentProfile, StudentDocument, Invite, Financials interfaces
│   │   │   │   │   ├── services/       # StudentProfileService, StudentInviteService
│   │   │   │   │   └── admissions.routes.ts # Routes for /dynamic/profile & /dynamic/invites
│   │   │   │   ├── ai-chat/            # AI Study Abroad Counselor Chat interface
│   │   │   │   ├── gamsat/             # GAMSAT exam simulation
│   │   │   │   ├── neet/               # NEET UG mock tests, chapters, question bank
│   │   │   │   ├── ucat/               # UCAT mock exams
│   │   │   │   └── dynamic.routes.ts   # Parent authenticated student routes
│   │   │   ├── notifications/          # Student in-app notifications
│   │   │   └── static/
│   │   │       ├── blogs/              # Public blog reader
│   │   │       ├── dashboard/          # Public MBBS.net Landing Page
│   │   │       │   ├── components/
│   │   │       │   │   ├── abroad-dream-resources/
│   │   │       │   │   ├── contact-location-map/
│   │   │       │   │   ├── destinations-map/      # 3D Canvas Interactive Globe & country coordinates
│   │   │       │   │   ├── destinations-showcase/ # Filterable country cards & tuition ranges
│   │   │       │   │   ├── expert-callback-banner/# One-click phone callback lead capture
│   │   │       │   │   ├── hospital-partners/
│   │   │       │   │   ├── how-we-work/           # 4-step ApplyBoard student journey
│   │   │       │   │   ├── landing-faq/
│   │   │       │   │   ├── media-coverage-ticker/
│   │   │       │   │   ├── overseas-guidance/
│   │   │       │   │   ├── study-abroad-advisors/
│   │   │       │   │   ├── test-prep-curriculum/
│   │   │       │   │   ├── trust-masterclass-banner/
│   │   │       │   │   └── university-partners-ticker/
│   │   │       │   └── dashboard.ts
│   │   │       ├── education-loan/     # Financial partner loan eligibility assessment
│   │   │       ├── free-premium-services/ # Free vs premium counselling breakdown
│   │   │       ├── legal/              # Privacy policy, terms of service, account deletion
│   │   │       ├── study-destination/  # Country-specific dynamic destination page (`/study-in-:countrySlug`)
│   │   │       └── study-in-uk/        # Specialized UK medical admission guide
│   │   └── universities/               # University Partner Portal
│   │       ├── auth/                   # Partner login, reset password, universityAuthGuard
│   │       ├── dashboard/              # Partner metrics: total students, invites sent, acceptance rate
│   │       ├── invites/                # Sent invitation tracker & audit log
│   │       ├── notifications/          # University partner alert feed
│   │       ├── profile/                # University institutional profile, campus photos, fees
│   │       ├── students/               # Searchable candidate student directory & profile inspector
│   │       ├── templates/              # Admission offer template builder
│   │       └── university.routes.ts    # Routes for `/university/*`
│   ├── environments/
│   │   ├── environment.ts              # Development API base URLs
│   │   └── environment.prod.ts         # Production API base URLs
│   ├── app.config.ts                   # Angular standalone application providers (Router, HttpClient, SSR)
│   ├── app.routes.ts                   # Root routing configuration
│   └── app.ts                          # Root component
├── angular.json                        # Angular CLI build & asset configuration
├── package.json                        # Node dependencies
└── server.mjs                          # Express-based Angular Universal SSR server
```

---

## 3. Administration Frontend (`Admin-MBBS`) Directory Tree

```text
Admin-MBBS/
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── api/
│   │   │   │   ├── admin-api.registry.ts   # Centralized endpoint dictionary
│   │   │   │   ├── admin-token.utils.ts    # Storage helpers for admin bearer tokens
│   │   │   │   ├── api.config.ts           # Service Base URLs (API_BASE_URL, CSE_API_BASE_URL)
│   │   │   │   ├── api.models.ts           # Envelopes: ApiEnvelope<T>, PaginationMeta
│   │   │   │   └── auth.interceptor.ts     # Automatic injection of X-Admin-Auth headers
│   │   ├── dynamic/
│   │   │   ├── cse-admin/                  # Master CSE management tabs:
│   │   │   │   ├── Countries               # Add, edit, list destination countries
│   │   │   │   ├── Universities            # Add, edit, rank medical universities
│   │   │   │   ├── Courses                 # Manage degree programs, duration, PCB cutoffs
│   │   │   │   ├── Questions               # Configure country-specific eligibility questions
│   │   │   │   ├── Finder                  # Simulator for recommendation engine
│   │   │   │   ├── Bulk Upload             # JSON & streaming CSV parser for high-volume ingest
│   │   │   │   └── Expert Leads            # Real-time dashboard for student callback requests
│   │   │   ├── university-invites/         # University Portal Management:
│   │   │   │   ├── Access Requests         # Review pending university registration applications
│   │   │   │   ├── Provision Accounts      # Create scrypt university login credentials
│   │   │   │   ├── Account Manager         # Toggle portal status (ACTIVE/SUSPENDED) & reset credentials
│   │   │   │   └── Inspector               # Inspect university admission offers
│   │   │   ├── dashboard/                  # Overall platform telemetry
│   │   │   └── users/                      # Student account management
│   │   └── services/
│   │       ├── cse/cse-api.service.ts      # HTTP calls to CSE endpoints
│   │       └── university-invites/         # HTTP calls to university partner endpoints
```

---

## 4. Angular Coding Conventions & Technology Standards

Both Angular frontends adhere strictly to modern Angular best practices:

1. **Standalone Architecture**: 100% standalone components (`standalone: true`). Zero legacy `NgModule` declarations.
2. **Reactivity Model**:
   - Primary state management via Angular Signals (`signal<T>()`, `computed<T>()`).
   - Signal interop with RxJS via `toSignal()` and `takeUntilDestroyed()`.
3. **Change Detection**: Strict `ChangeDetectionStrategy.OnPush` across all components for 60fps rendering performance.
4. **Dependency Injection**: Functional `inject()` syntax preferred over constructor parameter pollution.
5. **Type Safety**: Exhaustive TypeScript interfaces for all requests, responses, models, and form states.
6. **Error & Loading Handling**: Dedicated `loading`, `error`, `successMessage` signals in every view to prevent layout shift and maintain clear visual feedback.

