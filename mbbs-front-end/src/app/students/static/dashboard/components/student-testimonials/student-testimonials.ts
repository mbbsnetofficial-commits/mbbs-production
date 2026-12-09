import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';

export interface StudentTestimonial {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly quote: string;
  readonly image: string;
  readonly alt: string;
}

@Component({
  selector: 'app-student-testimonials',
  standalone: true,
  templateUrl: './student-testimonials.html',
  styleUrl: './student-testimonials.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentTestimonials {
  public readonly activeIndex = signal<number>(0);

  public readonly testimonials: readonly StudentTestimonial[] = [
    {
      id: 'abhishek-pawar',
      name: 'Abhishek Pawar',
      subtitle: 'MSc Data Analytics - National College of Ireland',
      quote:
        'I had an outstanding experience with MBBS.NET and Mateen. They took care of everything, from preparing for English proficiency exams to selecting courses and finding excellent accommodation. As a working professional, I was struggling to find time for the visa and admission process, but MBBS.NET and Mateen handled everything with expertise, making the entire process incredibly smooth for me. Mateen supported me at every stage of this journey. I truly believe they are the best in the market and I would give them a 10 out of 10 for their service and support. Thanks a lot.',
      image: '/assets/gostudy/abhishek-pawar.jpg',
      alt: 'Abhishek Pawar - Student Testimonial',
    },
    {
      id: 'anand-mathew',
      name: 'Anand Mathew',
      subtitle: 'MBBS - Charles University First Faculty of Medicine',
      quote:
        'The intensive guidance and personalized error analytics at MBBS.net helped me identify my weak chapters within week one. The mentors and counselors handled university admissions, eligibility verification, and visa documentation with complete expertise, making the entire journey smooth and stress-free.',
      image: '/assets/gostudy/anand-mathew.jpg',
      alt: 'Anand Mathew - Student Testimonial',
    },
    {
      id: 'kevin-jones',
      name: 'Kevin Jones',
      subtitle: 'Medicine MD - Semmelweis University Faculty of Medicine',
      quote:
        'From day one, the advisors were supportive and transparent about European university options, fee structures, and NMC guidelines. Their mock entrance test drills gave me the exact confidence needed to secure my medical admission abroad.',
      image: '/assets/gostudy/kevin_jones.jpg',
      alt: 'Kevin Jones - Student Testimonial',
    },
    {
      id: 'chandraleka-viswanaath',
      name: 'Chandraleka Viswanaath',
      subtitle: 'International MD - St. George’s University School of Medicine',
      quote:
        'The dual-track mentorship gave me total peace of mind. While preparing for entrance exams, my advisor also processed my international medical admissions and scholarship. Truly the best medical mentorship and study abroad consultancy platform!',
      image: '/assets/gostudy/chandraleka-viswanaath-santhamani.jpg',
      alt: 'Chandraleka Viswanaath - Student Testimonial',
    },
    {
      id: 'mathews-jomy',
      name: 'Mathews Jomy',
      subtitle: 'MBBS - Imperial College London School of Medicine',
      quote:
        'The timing strategies for entrance exams and admissions interview coaching were world-class. The advisors know exactly what international admissions committees look for, ensuring every document was perfected ahead of deadlines.',
      image: '/assets/gostudy/mathews-jomy.jpg',
      alt: 'Mathews Jomy - Student Testimonial',
    },
  ];

  public readonly activeTestimonial = computed(() => {
    return this.testimonials[this.activeIndex()] || this.testimonials[0];
  });

  public selectTestimonial(index: number): void {
    this.activeIndex.set(index);
  }
}
