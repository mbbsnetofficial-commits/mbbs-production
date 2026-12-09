import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  PLATFORM_ID,
  signal,
  ViewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface UniversityPartnerReview {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly image: string;
  readonly alt: string;
  readonly quote: string;
}

@Component({
  selector: 'app-university-partner-testimonials',
  standalone: true,
  templateUrl: './university-partner-testimonials.html',
  styleUrl: './university-partner-testimonials.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UniversityPartnerTestimonials implements AfterViewInit {
  private readonly platformId = inject(PLATFORM_ID);

  @ViewChild('scrollTrack')
  public scrollTrack?: ElementRef<HTMLDivElement>;

  public readonly expandedCardId = signal<string | null>(null);
  public readonly canScrollLeft = signal<boolean>(false);
  public readonly canScrollRight = signal<boolean>(true);

  public readonly partners: readonly UniversityPartnerReview[] = [
    {
      id: 'nilanjana-shihn',
      name: 'Nilanjana Shihn',
      role: 'Regional Manager South Asia & Africa, TCD',
      image: '/assets/gostudy/reviewers/nilanjana-shihn.webp',
      alt: 'Nilanjana Shihn - Trinity College Dublin',
      quote:
        'Trinity has been working with MBBS.NET for over 4 years now and we are very impressed with their work style as well as comprehensive understanding of Ireland as a promising study destination. They have been recruiting good number of high quality students for us every year. However, their key strength is to recruit students for some of our most competitive and niche programmes. MBBS.NET is undoubtedly one of our most trusted and successful agent partners.',
    },
    {
      id: 'dermott-henry',
      name: 'Mr Dermott Henry',
      role: 'International Education Executive, NUI, Galway',
      image: '/assets/gostudy/reviewers/dermott-henry.webp',
      alt: 'Mr Dermott Henry - National University of Ireland Galway',
      quote:
        'NUI Galway has been working with MBBS.NET for a number of years now, and they are an integral part of our trusted agent network. MBBS.NET assists our students along their journey to studying at NUI Galway, from the initial inquiry by prospective students for information on which is the best study program to help them realise their dreams and reach their full potential, right through to the time they depart home to travel to Galway. It is very important to NUI Galway that we work with agencies that offer the best service to our students, and by working with MBBS.NET we believe students will be supported properly throughout the process. We would have no hesitation in recommending MBBS.NET to any students wishing to study at NUI Galway.',
    },
    {
      id: 'vaidehi-garigapati',
      name: 'Vaidehi Garigapati',
      role: 'India Director, University College Cork',
      image: '/assets/gostudy/reviewers/vaidehi-garigapati.jpeg',
      alt: 'Vaidehi Garigapati - University College Cork',
      quote:
        'While our association with MBBS.NET is relatively new, we can confidently say that our partnership with them for our recruitment efforts will be one for the long run. The team is extremely professional and diligent, and we are happy to support their growth plans for India and other markets.',
    },
    {
      id: 'colum-cronin',
      name: 'Colum Cronin',
      role: 'Senior International Officer, DCU',
      image: '/assets/gostudy/reviewers/colum-cronin.webp',
      alt: 'Colum Cronin - Dublin City University',
      quote:
        'MBBS.NET has been a respected partner of Dublin City University for a number of years sending numerous high quality students to study at the institution. Additionally we have always found MBBS.NET staff to be professional and well trained, and MBBS.NET has always supported students along their journey from initial application to departing India. At DCU we are happy to consider MBBS.NET a trusted agent.',
    },
    {
      id: 'amanda-noonam',
      name: 'Amanda Noonam',
      role: 'International Recruitment Manager, UL',
      image: '/assets/gostudy/reviewers/amanda-noonam.webp',
      alt: 'Amanda Noonam - University of Limerick',
      quote:
        'The University of Limerick (UL) has been working with MBBS.NET since 2019 and they form part of our trusted Indian Agent Network. UL would have be happy to recommend MBBS.NET to any Indian student with a desire to study in Ireland. The team of counsellors are very knowledgeable about the Irish education system and the programmes offered at each of the Irish Universities. UL is very pleased with the applications received from MBBS.NET and have a good working relationship with them.',
    },
    {
      id: 'agnieszka-kasprzak',
      name: 'Agnieszka Kasprzak',
      role: 'Regional Recruitment Officer, TUD',
      image: '/assets/gostudy/reviewers/tudublin.webp',
      alt: 'Agnieszka Kasprzak - Technological University Dublin',
      quote:
        'My name is Agnieszka Kasprzak. I am a Recruitment Officer for India/South Asia in the International Office of the Technological University Dublin (TUDublin). If you are looking for a professional education advisor I would highly recommend MBBS.NET. MBBS.NET has provided an ethical and professional service in their dealings with both students and our University. MBBS.NET has an extremely strong level of expertise in the Irish education sector and visa process. We have been impressed with the quality of students provided by the agency as well as the academic standards of applicants. Students coming through MBBS.NET have achieved results surpassing our hopes and most graduated with honours and found a path to their dreams jobs.',
    },
    {
      id: 'binny-tangri',
      name: 'Binny Tangri',
      role: 'Country Advisor, Maynooth University',
      image: '/assets/gostudy/reviewers/binny-tangri.webp',
      alt: 'Binny Tangri - Maynooth University',
      quote:
        'MBBS.NET team has been fantastic to work with! We have been impressed by their hard work and student focused approach. They have particularly shined in the conversion rate of students from the time an application is received to the arrival of students in Ireland. One of the best things about working with MBBS.NET team is their caring and ethical approach to working with students supported by their market intelligence. The whole team has always been very warm and welcoming. I would recommend their services to anyone because they are attentive in their dealing with students, kind, and easy to work with!',
    },
  ];

  public ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.updateScrollState();
    }
  }

  public toggleStory(id: string): void {
    if (this.expandedCardId() === id) {
      this.expandedCardId.set(null);
    } else {
      this.expandedCardId.set(id);
    }
  }

  public scrollPrev(): void {
    const el = this.scrollTrack?.nativeElement;
    if (!el) return;
    const scrollAmount = Math.max(340, el.clientWidth * 0.75);
    el.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
  }

  public scrollNext(): void {
    const el = this.scrollTrack?.nativeElement;
    if (!el) return;
    const scrollAmount = Math.max(340, el.clientWidth * 0.75);
    el.scrollBy({ left: scrollAmount, behavior: 'smooth' });
  }

  public onScroll(): void {
    this.updateScrollState();
  }

  private updateScrollState(): void {
    const el = this.scrollTrack?.nativeElement;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth - 5;
    this.canScrollLeft.set(el.scrollLeft > 5);
    this.canScrollRight.set(el.scrollLeft < maxScrollLeft);
  }
}
