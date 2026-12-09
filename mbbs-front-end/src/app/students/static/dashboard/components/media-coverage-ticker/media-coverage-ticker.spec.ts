import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MediaCoverageTicker, MEDIA_OUTLETS } from './media-coverage-ticker';

describe('MediaCoverageTicker Component', () => {
  let component: MediaCoverageTicker;
  let fixture: ComponentFixture<MediaCoverageTicker>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MediaCoverageTicker],
    }).compileComponents();

    fixture = TestBed.createComponent(MediaCoverageTicker);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create MediaCoverageTicker component', () => {
    expect(component).toBeTruthy();
  });

  it('should contain all 6 prominent media outlets matching reference design', () => {
    const expectedOutlets = [
      'The Hindu',
      'Times Now',
      'CNBC',
      'The Economic Times',
      'Outlook',
      'Republic',
    ];

    expect(MEDIA_OUTLETS.map((o) => o.name)).toEqual(expectedOutlets);
  });

  it('should render edge blur masks on left and right for seamless fading', () => {
    const leftBlur = fixture.debugElement.query(By.css('.scroll-blurred-left'));
    const rightBlur = fixture.debugElement.query(By.css('.scroll-blurred-right'));

    expect(leftBlur).toBeTruthy();
    expect(rightBlur).toBeTruthy();
  });

  it('should render media logo images inside the scrolling marquee track', () => {
    const logoImgs = fixture.debugElement.queryAll(By.css('.media-logo-img'));
    expect(logoImgs.length).toBeGreaterThanOrEqual(12);

    const alts = logoImgs.map((img) => img.nativeElement.getAttribute('alt'));
    expect(alts).toContain('The Hindu');
    expect(alts).toContain('Times Now');
    expect(alts).toContain('CNBC');
    expect(alts).toContain('The Economic Times');
    expect(alts).toContain('Outlook');
    expect(alts).toContain('Republic');

    const srcs = logoImgs.map((img) => img.nativeElement.getAttribute('src'));
    expect(srcs).toContain('/images/media/the-hindu-black.webp');
    expect(srcs).toContain('/images/media/times-now-black.webp');
    expect(srcs).toContain('/images/media/cnbc-black.webp');
    expect(srcs).toContain('/images/media/economic-times-black.webp');
    expect(srcs).toContain('/images/media/outlook-black.webp');
    expect(srcs).toContain('/images/media/republic-black.webp');
  });
});
