import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AgencyTokenService } from '../services/agency-token.service';

export const agencyAuthGuard: CanActivateFn = (route, state) => {
  const tokenService = inject(AgencyTokenService);
  const router = inject(Router);

  if (tokenService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/agencies/auth/login'], {
    queryParams: { returnUrl: state.url }
  });
};
