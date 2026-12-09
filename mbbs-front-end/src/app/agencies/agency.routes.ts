import { Routes } from '@angular/router';
import { agencyAuthGuard } from './guards/agency-auth.guard';

export const agencyRoutes: Routes = [
  // 1. Agency Landing Page (Redirect to root landing)
  {
    path: '',
    pathMatch: 'full',
    redirectTo: '/'
  },
  {
    path: 'landing',
    redirectTo: '/',
    pathMatch: 'full'
  },

  // 2. Auth routes (Public)
  {
    path: 'auth',
    children: [
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      },
      {
        path: 'login',
        title: 'Agency Login | MBBS.NET Partner Portal',
        loadComponent: () =>
          import('./auth/pages/login/login.component').then((m) => m.AgencyLoginComponent)
      },
      {
        path: 'set-password',
        title: 'Activate Agency Account | MBBS.NET Partner Portal',
        loadComponent: () =>
          import('./auth/pages/set-password/set-password.component').then((m) => m.AgencySetPasswordComponent)
      },
      {
        path: 'forgot-password',
        title: 'Reset Password | MBBS.NET Partner Portal',
        loadComponent: () =>
          import('./auth/pages/forgot-password/forgot-password.component').then((m) => m.AgencyForgotPasswordComponent)
      },
      {
        path: 'reset-password',
        title: 'Create New Password | MBBS.NET Partner Portal',
        loadComponent: () =>
          import('./auth/pages/reset-password/reset-password.component').then((m) => m.AgencyResetPasswordComponent)
      }
    ]
  },

  // 3. Authenticated Portal Shell
  {
    path: '',
    loadComponent: () =>
      import('./layout/agency-layout.component').then((m) => m.AgencyLayoutComponent),
    canActivate: [agencyAuthGuard],
    children: [
      {
        path: 'dashboard',
        title: 'Agency Dashboard | MBBS.NET Partner Portal',
        loadComponent: () =>
          import('./dashboard/pages/agency-dashboard/agency-dashboard.component').then(
            (m) => m.AgencyDashboardComponent
          )
      },
      {
        path: 'leads',
        children: [
          {
            path: '',
            title: 'Student Leads Intake | MBBS.NET Partner Portal',
            loadComponent: () =>
              import('./leads/pages/lead-list/lead-list.component').then((m) => m.LeadListComponent)
          },
          {
            path: 'create',
            title: 'Register Student Lead | MBBS.NET Partner Portal',
            loadComponent: () =>
              import('./leads/pages/lead-create/lead-create.component').then((m) => m.LeadCreateComponent)
          },
          {
            path: ':leadId',
            title: 'Student Candidate Dossier | MBBS.NET Partner Portal',
            loadComponent: () =>
              import('./leads/pages/lead-details/lead-details.component').then((m) => m.LeadDetailsComponent)
          }
        ]
      },
      {
        path: 'applications',
        children: [
          {
            path: '',
            title: 'University Applications Pipeline | MBBS.NET Partner Portal',
            loadComponent: () =>
              import('./applications/pages/application-list/application-list.component').then(
                (m) => m.ApplicationListComponent
              )
          },
          {
            path: 'create',
            title: 'Create Application Dossier | MBBS.NET Partner Portal',
            loadComponent: () =>
              import('./applications/pages/application-create/application-create.component').then(
                (m) => m.ApplicationCreateComponent
              )
          },
          {
            path: ':applicationId',
            title: 'Application Dossier Details | MBBS.NET Partner Portal',
            loadComponent: () =>
              import('./applications/pages/application-details/application-details.component').then(
                (m) => m.ApplicationDetailsComponent
              )
          }
        ]
      },
      {
        path: 'offers',
        children: [
          {
            path: '',
            title: 'University Offers & Admissions | MBBS.NET Partner Portal',
            loadComponent: () =>
              import('./offers/pages/offer-list/offer-list.component').then((m) => m.OfferListComponent)
          },
          {
            path: ':offerId',
            title: 'Admission Offer Letter Details | MBBS.NET Partner Portal',
            loadComponent: () =>
              import('./offers/pages/offer-details/offer-details.component').then((m) => m.OfferDetailsComponent)
          }
        ]
      },
      {
        path: 'collaborations',
        title: 'Bilateral Agency Collaborations | MBBS.NET Partner Portal',
        loadComponent: () =>
          import('./collaborations/pages/collaboration-list/collaboration-list.component').then(
            (m) => m.CollaborationListComponent
          )
      },
      {
        path: 'team',
        title: 'Agency Counsellors & Team | MBBS.NET Partner Portal',
        loadComponent: () =>
          import('./team/pages/team-list/team-list.component').then((m) => m.TeamListComponent)
      },
      {
        path: 'workspace',
        title: 'Agency Corporate Profile & KYC | MBBS.NET Partner Portal',
        loadComponent: () =>
          import('./workspace/pages/workspace-profile/workspace-profile.component').then(
            (m) => m.WorkspaceProfileComponent
          )
      }
    ]
  }
];
