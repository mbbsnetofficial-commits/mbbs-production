import { ChangeDetectionStrategy, Component } from '@angular/core';

export interface MediaOutlet {
  readonly name: string;
  readonly logoUrl: string;
  readonly alt: string;
}

export const MEDIA_OUTLETS: readonly MediaOutlet[] = [
  { name: 'The Hindu', logoUrl: '/images/media/the-hindu-black.webp', alt: 'The Hindu' },
  { name: 'Times Now', logoUrl: '/images/media/times-now-black.webp', alt: 'Times Now' },
  { name: 'CNBC', logoUrl: '/images/media/cnbc-black.webp', alt: 'CNBC' },
  { name: 'The Economic Times', logoUrl: '/images/media/economic-times-black.webp', alt: 'The Economic Times' },
  { name: 'Outlook', logoUrl: '/images/media/outlook-black.webp', alt: 'Outlook' },
  { name: 'Republic', logoUrl: '/images/media/republic-black.webp', alt: 'Republic' },
];

@Component({
  selector: 'app-media-coverage-ticker',
  imports: [],
  templateUrl: './media-coverage-ticker.html',
  styleUrl: './media-coverage-ticker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MediaCoverageTicker {
  readonly mediaOutlets = MEDIA_OUTLETS;
  // Duplicate arrays to allow uninterrupted, seamless -50% CSS translation loop
  readonly duplicatedOutlets = [...MEDIA_OUTLETS, ...MEDIA_OUTLETS];
}
