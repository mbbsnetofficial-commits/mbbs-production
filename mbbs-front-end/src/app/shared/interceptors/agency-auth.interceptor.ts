import { inject } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn
} from '@angular/common/http';
import { Router } from '@angular/router';
import {
  Observable,
  catchError,
  finalize,
  shareReplay,
  switchMap,
  tap,
  throwError
} from 'rxjs';
import { AgencyTokenService } from '../../agencies/services/agency-token.service';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/b2b-api.models';

let agencyRefreshInFlight$: Observable<any> | null = null;
let internalOpsRefreshInFlight$: Observable<any> | null = null;

const B2B_PATH_PATTERNS = [
  '/api/v1/auth/agency',
  '/api/v1/agencies',
  '/api/v1/agency/',
  '/api/v1/collaborations',
  '/api/v1/applications',
  '/api/v1/offers',
  '/api/v1/partnerships',
  '/api/v1/internal/ops'
];

export function isAgencyApiRequest(url: string): boolean {
  if (!url) return false;
  return B2B_PATH_PATTERNS.some((pattern) => url.includes(pattern));
}

const PUBLIC_AGENCY_AUTH_ENDPOINTS = [
  '/auth/agency/login',
  '/auth/agency/set-password',
  '/auth/agency/forgot-password',
  '/auth/agency/reset-password',
  '/auth/agency/refresh-token',
  '/agencies/register',
  '/internal/ops/auth/login',
  '/internal/ops/auth/refresh-token'
];

export function isPublicAgencyEndpoint(url: string): boolean {
  return PUBLIC_AGENCY_AUTH_ENDPOINTS.some((ep) => url.includes(ep));
}

export const agencyAuthInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isAgencyApiRequest(request.url)) {
    return next(request);
  }

  const tokenService = inject(AgencyTokenService);
  const http = inject(HttpClient);
  const router = inject(Router);

  const isInternalOpsReq = request.url.includes('/internal/ops');
  const internalOpsToken = typeof localStorage !== 'undefined'
    ? localStorage.getItem('mbbs_internal_ops_token')
    : null;
  const agencyToken = tokenService.getAccessToken();

  // If internal ops request, attach internal ops token.
  // For shared endpoints (applications, offers), prioritize agency token, fall back to internal ops token.
  const effectiveToken = isInternalOpsReq
    ? internalOpsToken
    : (agencyToken || internalOpsToken);

  const isPublic = isPublicAgencyEndpoint(request.url);

  // Set withCredentials: true so that HTTP-only refresh cookies are preserved
  let modifiedRequest = request.clone({
    withCredentials: true
  });

  if (effectiveToken && !isPublic) {
    modifiedRequest = modifiedRequest.clone({
      setHeaders: {
        Authorization: `Bearer ${effectiveToken}`
      }
    });
  }

  return next(modifiedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      // If error is not 401 Unauthorized or request is already calling public endpoint, pass through
      if (error.status !== 401 || isPublic) {
        return throwError(() => error);
      }

      // Handle internal ops 401 token refresh
      if (isInternalOpsReq) {
        const internalRefreshToken = typeof localStorage !== 'undefined'
          ? localStorage.getItem('mbbs_internal_ops_refresh')
          : null;
        const refreshUrl = `${environment.apiBaseUrl || '/api/v1'}/internal/ops/auth/refresh-token`;

        if (!internalOpsRefreshInFlight$) {
          const body = internalRefreshToken ? { refreshToken: internalRefreshToken } : {};
          internalOpsRefreshInFlight$ = http
            .post<ApiResponse<{ token: string; refreshToken?: string }>>(
              refreshUrl,
              body,
              { withCredentials: true }
            )
            .pipe(
              tap((res) => {
                if (res?.data?.token && typeof localStorage !== 'undefined') {
                  localStorage.setItem('mbbs_internal_ops_token', res.data.token);
                  if (res.data.refreshToken) {
                    localStorage.setItem('mbbs_internal_ops_refresh', res.data.refreshToken);
                  }
                }
              }),
              finalize(() => {
                internalOpsRefreshInFlight$ = null;
              }),
              shareReplay({ bufferSize: 1, refCount: false })
            );
        }

        return internalOpsRefreshInFlight$.pipe(
          switchMap((res) => {
            const newToken = res?.data?.token || internalOpsToken || '';
            return next(
              request.clone({
                setHeaders: { Authorization: `Bearer ${newToken}` },
                withCredentials: true
              })
            );
          }),
          catchError((refreshError: unknown) => {
            if (typeof localStorage !== 'undefined') {
              localStorage.removeItem('mbbs_internal_ops_token');
              localStorage.removeItem('mbbs_internal_ops_refresh');
              localStorage.removeItem('mbbs_internal_ops_staff');
            }
            return throwError(() => refreshError);
          })
        );
      }

      // Handle agency 401 token refresh
      const refreshToken = tokenService.getRefreshToken();
      const refreshUrl = `${environment.apiBaseUrl || '/api/v1'}/auth/agency/refresh-token`;

      if (!refreshInFlight$()) {
        const body = refreshToken ? { refreshToken } : {};
        agencyRefreshInFlight$ = http
          .post<ApiResponse<{ token: string; refreshToken: string }>>(
            refreshUrl,
            body,
            { withCredentials: true }
          )
          .pipe(
            tap((res) => {
              if (res?.data?.token) {
                tokenService.updateAccessToken(res.data.token, res.data.refreshToken);
              }
            }),
            finalize(() => {
              agencyRefreshInFlight$ = null;
            }),
            shareReplay({ bufferSize: 1, refCount: false })
          );
      }

      return agencyRefreshInFlight$!.pipe(
        switchMap((res) => {
          const newToken = res?.data?.token || tokenService.getAccessToken() || '';
          return next(
            request.clone({
              setHeaders: { Authorization: `Bearer ${newToken}` },
              withCredentials: true
            })
          );
        }),
        catchError((refreshError: unknown) => {
          tokenService.clearSession();
          void router.navigate(['/agencies/auth/login'], {
            queryParams: { session_expired: '1' }
          });
          return throwError(() => refreshError);
        })
      );
    })
  );
};

function refreshInFlight$(): Observable<any> | null {
  return agencyRefreshInFlight$;
}
