import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AgencyTokenService } from '../services/agency-token.service';
import { AgencyRole } from '../../shared/models/b2b-api.models';

export function agencyRoleGuard(...allowedRoles: AgencyRole[]): CanActivateFn {
  return () => {
    const tokenService = inject(AgencyTokenService);
    const router = inject(Router);

    const currentUser = tokenService.currentUser();
    if (!currentUser) {
      return router.createUrlTree(['/agencies/auth/login']);
    }

    if (allowedRoles.includes(currentUser.role)) {
      return true;
    }

    // Role unauthorized: redirect to agency dashboard
    return router.createUrlTree(['/agencies/dashboard']);
  };
}
