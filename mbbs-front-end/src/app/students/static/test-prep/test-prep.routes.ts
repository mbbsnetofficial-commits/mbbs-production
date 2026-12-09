import { Routes } from '@angular/router';

export const testPrepRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../../../layouts/static-layout/static-layout').then(
        ({ StaticLayout }) => StaticLayout
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'neet',
      },
      {
        path: 'neet',
        title: 'NEET UG 2026 Preparation & High-Yield Syllabus | MBBS.NET',
        loadComponent: () =>
          import('./neet-prep/neet-prep').then((m) => m.NeetPrepComponent),
      },
      {
        path: 'ucat',
        title: 'UCAT 2026 Preparation, Cognitive Subtests & Practice | MBBS.NET',
        loadComponent: () =>
          import('./ucat-prep/ucat-prep').then((m) => m.UcatPrepComponent),
      },
    ],
  },
];
