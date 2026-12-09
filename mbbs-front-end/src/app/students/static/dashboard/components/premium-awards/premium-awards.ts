import { ChangeDetectionStrategy, Component } from '@angular/core';

export interface AwardItem {
  readonly id: string;
  readonly title: string;
  readonly image: string;
  readonly alt: string;
}

@Component({
  selector: 'app-premium-awards',
  standalone: true,
  templateUrl: './premium-awards.html',
  styleUrl: './premium-awards.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PremiumAwards {
  readonly sectionHeading = 'Our Premium Awards';

  readonly awards: readonly AwardItem[] = [
    {
      id: 'times-edu',
      title: 'Times Education Icons India 2024',
      image: '/assets/gostudy/awards/times-edu.webp',
      alt: 'Times Education Icons India 2024 Award Badge',
    },
    {
      id: 'great-place',
      title: 'Great Place To Work Certified India',
      image: '/assets/gostudy/awards/great-place.webp',
      alt: 'Great Place To Work Certified India Award Badge',
    },
    {
      id: 'global-edu',
      title: 'Global Education Award 2024',
      image: '/assets/gostudy/awards/global-edu.webp',
      alt: 'Global Education Award 2024 Badge',
    },
    {
      id: 'icef',
      title: 'ICEF Accredited Trusted Agency #6245',
      image: '/assets/gostudy/awards/icef.webp',
      alt: 'ICEF Accredited Trusted Agency Status Badge',
    },
  ];
}
