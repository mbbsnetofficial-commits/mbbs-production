import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { StudentStoriesVideoGallery } from './student-stories-video-gallery';

describe('StudentStoriesVideoGallery', () => {
  let component: StudentStoriesVideoGallery;
  let fixture: ComponentFixture<StudentStoriesVideoGallery>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentStoriesVideoGallery],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentStoriesVideoGallery);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create StudentStoriesVideoGallery component', () => {
    expect(component).toBeTruthy();
  });

  it('should render section title "Our Student Stories"', () => {
    const headingEl = fixture.debugElement.query(By.css('.stories-heading'));
    expect(headingEl).toBeTruthy();
    expect(headingEl.nativeElement.textContent?.trim()).toBe('Our Student Stories');
  });

  it('should render 4 video story cards', () => {
    const cards = fixture.debugElement.queryAll(By.css('.story-video-card'));
    expect(cards.length).toBe(4);
  });

  it('should render video elements with correct local source URLs', () => {
    const videos = fixture.debugElement.queryAll(By.css('.story-video-player'));
    expect(videos.length).toBe(4);
    expect(videos[0].nativeElement.getAttribute('src')).toBe(
      '/assets/gostudy/student-stories/videos/ayishree-testimonial.mp4'
    );
    expect(videos[1].nativeElement.getAttribute('src')).toBe(
      '/assets/gostudy/student-stories/videos/nithyashree-testimonial.mp4'
    );
    expect(videos[2].nativeElement.getAttribute('src')).toBe(
      '/assets/gostudy/student-stories/videos/annie-testimonial.mp4'
    );
    expect(videos[3].nativeElement.getAttribute('src')).toBe(
      '/assets/gostudy/student-stories/videos/priyanka-testimonial.mp4'
    );
  });

  it('should render play button overlays with SVG icons on unplayed cards', () => {
    const playButtons = fixture.debugElement.queryAll(By.css('.story-play-btn'));
    expect(playButtons.length).toBe(4);

    const firstSvg = playButtons[0].query(By.css('.play-svg'));
    expect(firstSvg).toBeTruthy();
  });

  it('should activate video playback when card is clicked', () => {
    const cards = fixture.debugElement.queryAll(By.css('.story-video-card'));
    const firstVideo = cards[0].query(By.css('.story-video-player')).nativeElement as HTMLVideoElement;

    // Spy on play method
    const playSpy = vi.spyOn(firstVideo, 'play').mockResolvedValue(undefined);

    cards[0].nativeElement.click();
    fixture.detectChanges();

    expect(component.activePlayingId()).toBe('ayishree');
    expect(playSpy).toHaveBeenCalled();
  });

  it('should reset activePlayingId on video end or pause', () => {
    component.activePlayingId.set('ayishree');
    fixture.detectChanges();

    component.onVideoEnded('ayishree');
    expect(component.activePlayingId()).toBeNull();

    component.activePlayingId.set('annie');
    component.onVideoPause('annie');
    expect(component.activePlayingId()).toBeNull();
  });
});
