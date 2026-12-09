import { Routes, UrlSegment } from '@angular/router';

import { authGuard } from './students/auth/services/auth.guard';

export function studyInMatcher(url: UrlSegment[]) {
  if (url.length === 1 && url[0].path.startsWith('study-in-') && url[0].path !== 'study-in-uk') {
    const countrySlug = url[0].path.substring('study-in-'.length);
    return {
      consumed: url,
      posParams: { countrySlug: new UrlSegment(countrySlug, {}) },
    };
  }
  return null;
}

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title:
      'MBBS Consultancy - Medical Admissions in India & Abroad, Top Colleges & Fees | MBBS.NET',
    loadComponent: () =>
      import('./students/static/dashboard/dashboard').then(({ Dashboard }) => Dashboard),
  },
  {
    path: 'blogs',
    loadChildren: () =>
      import('./students/static/blogs/blogs.routes').then((m) => m.blogRoutes),
  },
  {
    path: 'static',
    loadChildren: () =>
      import('./students/static/static.routes').then((m) => m.staticRoutes),
  },
  {
    path: 'test-prep',
    loadChildren: () =>
      import('./students/static/test-prep/test-prep.routes').then(
        (m) => m.testPrepRoutes
      ),
  },
  {
    path: 'neet',
    redirectTo: '/test-prep/neet',
    pathMatch: 'full',
  },
  {
    path: 'ucat',
    redirectTo: '/test-prep/ucat',
    pathMatch: 'full',
  },
  {
    path: 'contact',
    redirectTo: '/#contact',
    pathMatch: 'full',
  },
  {
    path: 'contact-us',
    redirectTo: '/#contact',
    pathMatch: 'full',
  },
  {
    path: 'education-loan',
    loadComponent: () =>
      import('./layouts/static-layout/static-layout').then(
        ({ StaticLayout }) => StaticLayout
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Education Loan for Overseas Studies | MBBS.NET',
        loadComponent: () =>
          import('./students/static/education-loan/education-loan').then(
            (m) => m.EducationLoan
          ),
      },
    ],
  },
  {
    path: 'education-loans',
    redirectTo: '/education-loan',
    pathMatch: 'full',
  },
  {
    path: 'our-services',
    redirectTo: '/free-premium-services',
    pathMatch: 'full',
  },
  {
    path: 'study-in-uk',
    loadComponent: () =>
      import('./layouts/static-layout/static-layout').then(
        ({ StaticLayout }) => StaticLayout
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Study in UK | Medical & Higher Education in UK | MBBS.NET',
        loadComponent: () =>
          import('./students/static/study-in-uk/study-in-uk').then(
            (m) => m.StudyInUk
          ),
      },
    ],
  },
  {
    matcher: studyInMatcher,
    loadComponent: () =>
      import('./layouts/static-layout/static-layout').then(
        ({ StaticLayout }) => StaticLayout
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./students/static/study-destination/study-destination').then(
            (m) => m.StudyDestinationComponent
          ),
      },
    ],
  },
  {
    path: 'uk',
    redirectTo: '/study-in-uk',
    pathMatch: 'full',
  },
  {
    path: 'study-in-the-uk',
    redirectTo: '/study-in-uk',
    pathMatch: 'full',
  },
  {
    path: 'destinations/uk',
    redirectTo: '/study-in-uk',
    pathMatch: 'full',
  },
  {
    path: 'free-premium-services',
    loadComponent: () =>
      import('./layouts/static-layout/static-layout').then(
        ({ StaticLayout }) => StaticLayout
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Free MBBS Counselling & Admission Consultancy Services | MBBS.NET',
        loadComponent: () =>
          import(
            './students/static/free-premium-services/free-premium-services'
          ).then((m) => m.FreePremiumServices),
      },
    ],
  },
  {
    path: 'terms-and-conditions',
    loadComponent: () =>
      import('./layouts/static-layout/static-layout').then(
        ({ StaticLayout }) => StaticLayout
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Terms of Service | MBBS.NET',
        loadComponent: () =>
          import(
            './students/static/legal/terms-and-conditions/terms-and-conditions'
          ).then((m) => m.TermsAndConditionsComponent),
      },
    ],
  },
  {
    path: 'terms-and-condition',
    redirectTo: '/terms-and-conditions',
    pathMatch: 'full',
  },
  {
    path: 'terms',
    redirectTo: '/terms-and-conditions',
    pathMatch: 'full',
  },
  {
    path: 'privacy-policy',
    loadComponent: () =>
      import('./layouts/static-layout/static-layout').then(
        ({ StaticLayout }) => StaticLayout
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Privacy & Data Policy | MBBS.NET',
        loadComponent: () =>
          import('./students/static/legal/privacy-policy/privacy-policy').then(
            (m) => m.PrivacyPolicyComponent
          ),
      },
    ],
  },
  {
    path: 'privacy',
    redirectTo: '/privacy-policy',
    pathMatch: 'full',
  },
  {
    path: 'delete-account',
    loadComponent: () =>
      import('./layouts/static-layout/static-layout').then(
        ({ StaticLayout }) => StaticLayout
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Account & Data Deletion | MBBS.NET',
        loadComponent: () =>
          import('./students/static/legal/delete-account/delete-account').then(
            (m) => m.DeleteAccountComponent
          ),
      },
    ],
  },
  {
    path: 'account-deletion',
    redirectTo: '/delete-account',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    loadChildren: () => import('./students/auth/auth.routes').then((m) => m.authRoutes),
  },
  {
    path: 'login',
    redirectTo: '/auth/login',
    pathMatch: 'full',
  },
  {
    path: 'signin',
    redirectTo: '/auth/login',
    pathMatch: 'full',
  },
  {
    path: 'register',
    redirectTo: '/auth/register',
    pathMatch: 'full',
  },
  {
    path: 'signup',
    redirectTo: '/auth/register',
    pathMatch: 'full',
  },
  {
    path: 'otp',
    redirectTo: '/auth/otp',
    pathMatch: 'full',
  },
  {
    path: 'student/invites',
    redirectTo: '/dynamic/invites',
  },
  {
    path: 'student/profile',
    redirectTo: '/dynamic/profile',
  },
  {
    path: 'student/admissions',
    redirectTo: '/dynamic/invites',
  },
  {
    path: 'dynamic',
    canMatch: [authGuard],
    loadChildren: () =>
      import('./students/dynamic/dynamic.routes').then((m) => m.dynamicRoutes),
  },
  {
    path: 'university',
    loadChildren: () =>
      import('./universities/university.routes').then((m) => m.universityRoutes),
  },
  {
    path: 'universities',
    loadChildren: () =>
      import('./universities/university.routes').then((m) => m.universityRoutes),
  },
  {
    path: 'agencies',
    loadChildren: () =>
      import('./agencies/agency.routes').then((m) => m.agencyRoutes),
  },
  {
    path: '**',
    title: '404 - Page Not Found | MBBS.NET',
    loadComponent: () =>
      import('./shared/components/not-found/not-found').then(
        (m) => m.NotFoundComponent
      ),
  },
];
