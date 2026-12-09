import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AgencyLandingComponent } from './agency-landing.component';
import { CseService } from '../../../../shared/services/cse.service';

describe('AgencyLandingComponent', () => {
  let component: AgencyLandingComponent;
  let fixture: ComponentFixture<AgencyLandingComponent>;
  let mockCseService: {
    submitExpertLead: ReturnType<typeof vi.fn>;
    parsePhoneWithCountryCode: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(of({ status: 'success', message: 'Saved' })),
      parsePhoneWithCountryCode: vi.fn().mockReturnValue({
        countryCode: '+91',
        phone: '9876543210',
      }),
    };

    await TestBed.configureTestingModule({
      imports: [AgencyLandingComponent],
      providers: [provideRouter([]), { provide: CseService, useValue: mockCseService }],
    }).compileComponents();

    fixture = TestBed.createComponent(AgencyLandingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should not dispatch webhook when inquiry form is invalid', () => {
    component.submitInquiry();
    expect(component.inquiryFormSubmitted).toBe(true);
    expect(component.inquiryFormSuccess).toBe(false);
    expect(mockCseService.submitExpertLead).not.toHaveBeenCalled();
  });

  it('should dispatch agency partnership inquiry to CseService with contact name and email', () => {
    component.inquiryForm.patchValue({
      agency_name: 'Apex Global Education',
      contact_name: 'Vikram Malhotra',
      email: 'director@apexglobal.com',
      phone: '+91 98765 43210',
      country: 'India',
      annual_volume: '50-150',
      primary_interest: 'Both Direct Admissions & Collaborations',
    });

    component.submitInquiry();

    expect(mockCseService.parsePhoneWithCountryCode).toHaveBeenCalledWith('+91 98765 43210', '+91');
    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'agency-partnership-inquiry',
      expect.stringContaining('Agency: Apex Global Education'),
      {
        name: 'Vikram Malhotra (Apex Global Education)',
        email: 'director@apexglobal.com',
      }
    );
    expect(component.inquiryFormSuccess).toBe(true);
    expect(component.isSubmitting).toBe(false);
  });
});
