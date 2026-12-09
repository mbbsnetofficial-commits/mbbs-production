import { TestBed } from '@angular/core/testing';
import { Title, Meta } from '@angular/platform-browser';
import { SeoService } from './seo.service';

describe('SeoService', () => {
  let service: SeoService;
  let titleService: Title;
  let metaService: Meta;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SeoService, Title, Meta],
    });
    service = TestBed.inject(SeoService);
    titleService = TestBed.inject(Title);
    metaService = TestBed.inject(Meta);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should update page title, meta description, and keywords', () => {
    service.updateSeo({
      title: 'MBBS.NET | Top Medical Universities',
      description: 'Explore NMC & WHO recognized MBBS colleges abroad.',
      keywords: 'MBBS, study MBBS abroad, medical admission',
      canonicalUrl: 'https://mbbs.net/test',
    });

    expect(titleService.getTitle()).toBe('MBBS.NET | Top Medical Universities');

    const descTag = metaService.getTag('name="description"');
    expect(descTag?.content).toBe('Explore NMC & WHO recognized MBBS colleges abroad.');

    const keywordsTag = metaService.getTag('name="keywords"');
    expect(keywordsTag?.content).toContain('study MBBS abroad');

    const robotsTag = metaService.getTag('name="robots"');
    expect(robotsTag?.content).toContain('index, follow');

    const ogTitleTag = metaService.getTag('property="og:title"');
    expect(ogTitleTag?.content).toBe('MBBS.NET | Top Medical Universities');

    const ogSiteNameTag = metaService.getTag('property="og:site_name"');
    expect(ogSiteNameTag?.content).toBe('MBBS.NET');
  });

  it('should respect noIndex directive', () => {
    service.updateSeo({
      title: 'Private Page',
      noIndex: true,
    });

    const robotsTag = metaService.getTag('name="robots"');
    expect(robotsTag?.content).toBe('noindex, nofollow');
  });
});
