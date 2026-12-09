import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { AgencyTokenService } from './agency-token.service';
import { AgencyMember, AgencyProfile } from '../../shared/models/b2b-api.models';

describe('AgencyTokenService', () => {
  let service: AgencyTokenService;

  const mockUser: AgencyMember = {
    _id: 'user_123',
    agency_id: 'agency_456',
    email: 'test@agency.com',
    full_name: 'Test Counsellor',
    role: 'AGENCY_COUNSELOR',
    status: 'ACTIVE',
    is_active: true,
    created_at: new Date().toISOString()
  };

  const mockAdminUser: AgencyMember = {
    ...mockUser,
    _id: 'user_admin',
    role: 'AGENCY_ADMIN'
  };

  const mockAgency: Partial<AgencyProfile> = {
    _id: 'agency_456',
    brand_name: 'Global Edu',
    legal_business_name: 'Global Edu Services Pvt Ltd',
    verification_status: 'verified'
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AgencyTokenService]
    });
    service = TestBed.inject(AgencyTokenService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize with null state if localStorage is empty', () => {
    expect(service.currentUser()).toBeNull();
    expect(service.currentAgency()).toBeNull();
    expect(service.accessToken()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.isOwnerOrAdmin()).toBe(false);
  });

  it('should store session details and compute reactive signals', () => {
    service.setAuthSession('test_access_token', 'test_refresh_token', mockUser, mockAgency);

    expect(service.accessToken()).toBe('test_access_token');
    expect(service.refreshToken()).toBe('test_refresh_token');
    expect(service.currentUser()).toEqual(mockUser);
    expect(service.currentAgency()).toEqual(mockAgency);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.userRole()).toBe('AGENCY_COUNSELOR');
    expect(service.isOwnerOrAdmin()).toBe(false);

    expect(localStorage.getItem('mbbs_agency_access_token')).toBe('test_access_token');
    expect(localStorage.getItem('mbbs_agency_refresh_token')).toBe('test_refresh_token');
  });

  it('should compute isOwnerOrAdmin true for AGENCY_ADMIN and AGENCY_OWNER', () => {
    service.setAuthSession('test_token', 'refresh_token', mockAdminUser, mockAgency);
    expect(service.isOwnerOrAdmin()).toBe(true);

    const mockOwnerUser: AgencyMember = { ...mockUser, role: 'AGENCY_OWNER' };
    service.updateCurrentUser(mockOwnerUser);
    expect(service.isOwnerOrAdmin()).toBe(true);
  });

  it('should clear session on clearSession()', () => {
    service.setAuthSession('test_token', 'refresh_token', mockUser, mockAgency);
    expect(service.isAuthenticated()).toBe(true);

    service.clearSession();

    expect(service.accessToken()).toBeNull();
    expect(service.refreshToken()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(service.currentAgency()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('mbbs_agency_access_token')).toBeNull();
  });
});
