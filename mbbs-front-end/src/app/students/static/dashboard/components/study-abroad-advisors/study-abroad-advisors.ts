import { ChangeDetectionStrategy, Component } from '@angular/core';

export interface Advisor {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly image: string;
  readonly whatsappUrl: string;
}

@Component({
  selector: 'app-study-abroad-advisors',
  templateUrl: './study-abroad-advisors.html',
  styleUrl: './study-abroad-advisors.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudyAbroadAdvisors {
  readonly sectionHeading = 'We can help you study abroad';
  readonly whatsappNumber = '+91 78100 28959';

  readonly advisors: readonly Advisor[] = [
    {
      id: 'sanjay',
      name: 'SANJAY',
      role: 'Senior Medical Admissions Advisor',
      image: '/images/counselors/advisor-sanjay-ai.jpg',
      whatsappUrl:
        'https://wa.me/917810028959?text=Hi%20MBBS.net,%20I%20would%20like%20to%20chat%20with%20SANJAY%20for%20study%20abroad%20guidance',
    },
    {
      id: 'ajay',
      name: 'AJAY',
      role: 'Overseas University Specialist',
      image: '/images/counselors/advisor-ajay-ai.jpg',
      whatsappUrl:
        'https://wa.me/917810028959?text=Hi%20MBBS.net,%20I%20would%20like%20to%20chat%20with%20AJAY%20for%20study%20abroad%20guidance',
    },
    {
      id: 'swethaa',
      name: 'SWETHAA',
      role: 'International Admissions Consultant',
      image: '/images/counselors/advisor-swethaa-ai.jpg',
      whatsappUrl:
        'https://wa.me/917810028959?text=Hi%20MBBS.net,%20I%20would%20like%20to%20chat%20with%20SWETHAA%20for%20study%20abroad%20guidance',
    },
  ];
}
