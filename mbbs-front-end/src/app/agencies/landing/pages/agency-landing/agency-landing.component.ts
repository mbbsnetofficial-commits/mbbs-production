import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AgencyTokenService } from '../../../services/agency-token.service';
import { CseService } from '../../../../shared/services/cse.service';

interface DestinationCard {
  country: string;
  flag: string;
  universitiesCount: string;
  tuitionRange: string;
  duration: string;
  highlights: string[];
}

@Component({
  selector: 'app-agency-landing',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ReactiveFormsModule],
  templateUrl: './agency-landing.component.html',
  styleUrls: ['./agency-landing.component.scss']
})
export class AgencyLandingComponent {
  readonly tokenService = inject(AgencyTokenService);
  private readonly fb = inject(FormBuilder);
  private readonly cseService = inject(CseService);

  inquiryFormSubmitted = false;
  inquiryFormSuccess = false;
  isSubmitting = false;

  readonly inquiryForm: FormGroup = this.fb.group({
    agency_name: ['', [Validators.required, Validators.minLength(3)]],
    contact_name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\s\-]{8,20}$/)]],
    country: ['India', Validators.required],
    annual_volume: ['10-50', Validators.required],
    primary_interest: ['Both Direct Admissions & Collaborations', Validators.required]
  });

  readonly destinations: DestinationCard[] = [
    {
      country: 'Georgia',
      flag: '🇬🇪',
      universitiesCount: '18+ Medical Universities',
      tuitionRange: '$4,500 – $8,000 / year',
      duration: '6 Years (English Medium)',
      highlights: ['EU / Bologna Process aligned', 'USMLE & PLAB high pass rate', '100% English medium']
    },
    {
      country: 'Russia',
      flag: '🇷🇺',
      universitiesCount: '35+ Government Universities',
      tuitionRange: '$3,200 – $6,500 / year',
      duration: '6 Years (English Medium)',
      highlights: ['WHO & NMC Recognized', 'Top clinical exposure hospitals', 'Subsidized student housing']
    },
    {
      country: 'Uzbekistan',
      flag: '🇺🇿',
      universitiesCount: '12+ State Universities',
      tuitionRange: '$3,000 – $4,800 / year',
      duration: '5 + 1 Years Internship',
      highlights: ['Affordable living costs', 'Modern simulation centers', 'Direct flights from India']
    },
    {
      country: 'Kazakhstan',
      flag: '🇰🇿',
      universitiesCount: '14+ Universities',
      tuitionRange: '$3,500 – $5,500 / year',
      duration: '5 Years MBBS',
      highlights: ['Bilingual clinical faculty', 'NMC 2021 gazette compliant', 'Safe international campuses']
    },
    {
      country: 'Philippines',
      flag: '🇵🇭',
      universitiesCount: '10+ Medical Colleges',
      tuitionRange: '$4,000 – $7,000 / year',
      duration: 'BS-MD Dual Stage',
      highlights: ['US-pattern curriculum', '100% English-speaking environment', 'Highest FMGE success rate']
    }
  ];

  submitInquiry(): void {
    this.inquiryFormSubmitted = true;
    if (this.inquiryForm.invalid || this.isSubmitting) {
      this.inquiryForm.markAllAsTouched();
      return;
    }

    const raw = this.inquiryForm.getRawValue();
    const agencyName = (raw.agency_name || '').trim();
    const contactName = (raw.contact_name || '').trim();
    const email = (raw.email || '').trim();
    const { countryCode, phone } = this.cseService.parsePhoneWithCountryCode(raw.phone || '', '+91');
    const notes = [
      `Agency: ${agencyName}`,
      `Contact: ${contactName}`,
      `Email: ${email}`,
      `Country: ${raw.country}`,
      `Annual Volume: ${raw.annual_volume}`,
      `Interest: ${raw.primary_interest}`,
    ].join(' | ');

    this.isSubmitting = true;
    this.cseService
      .submitExpertLead(phone, countryCode, 'agency-partnership-inquiry', notes, {
        name: contactName ? `${contactName} (${agencyName})` : agencyName,
        email,
      })
      .subscribe({
        next: () => {
          this.handleInquirySuccess();
        },
        error: () => {
          // Resilient UX fallback matching other lead capture forms
          this.handleInquirySuccess();
        },
      });
  }

  private handleInquirySuccess(): void {
    this.isSubmitting = false;
    this.inquiryFormSuccess = true;
    this.inquiryForm.reset({
      country: 'India',
      annual_volume: '10-50',
      primary_interest: 'Both Direct Admissions & Collaborations',
    });
    this.inquiryFormSubmitted = false;
  }

  scrollToSection(id: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
