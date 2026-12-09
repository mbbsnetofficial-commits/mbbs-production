import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  QueryList,
  signal,
  ViewChildren,
} from '@angular/core';

export interface StudentStoryVideo {
  readonly id: string;
  readonly name: string;
  readonly thumbnail: string;
  readonly videoSrc: string;
  readonly alt: string;
}

@Component({
  selector: 'app-student-stories-video-gallery',
  standalone: true,
  templateUrl: './student-stories-video-gallery.html',
  styleUrl: './student-stories-video-gallery.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentStoriesVideoGallery {
  @ViewChildren('videoPlayer')
  public videoPlayers?: QueryList<ElementRef<HTMLVideoElement>>;

  public readonly activePlayingId = signal<string | null>(null);

  public readonly studentStories: readonly StudentStoryVideo[] = [
    {
      id: 'ayishree',
      name: 'Ayishree',
      thumbnail: '/assets/gostudy/student-stories/ayishree-thumbnail.webp',
      videoSrc: '/assets/gostudy/student-stories/videos/ayishree-testimonial.mp4',
      alt: 'Student story of Ayishree - Study Abroad Testimonial',
    },
    {
      id: 'nithyashree',
      name: 'Nithyashree',
      thumbnail: '/assets/gostudy/student-stories/nithyashree-thumbnail.webp',
      videoSrc: '/assets/gostudy/student-stories/videos/nithyashree-testimonial.mp4',
      alt: 'Student story of Nithyashree - Study Abroad Testimonial',
    },
    {
      id: 'annie',
      name: 'Annie',
      thumbnail: '/assets/gostudy/student-stories/annie-thumbnail.webp',
      videoSrc: '/assets/gostudy/student-stories/videos/annie-testimonial.mp4',
      alt: 'Student story of Annie - Study Abroad Testimonial',
    },
    {
      id: 'priyanka',
      name: 'Priyanka',
      thumbnail: '/assets/gostudy/student-stories/priyanka-thumbnail.webp',
      videoSrc: '/assets/gostudy/student-stories/videos/priyanka-testimonial.mp4',
      alt: 'Student story of Priyanka - Study Abroad Testimonial',
    },
  ];

  public playStoryVideo(storyId: string, videoEl: HTMLVideoElement): void {
    // Pause any currently playing video
    if (this.videoPlayers) {
      this.videoPlayers.forEach((ref) => {
        const otherEl = ref.nativeElement;
        if (otherEl !== videoEl && !otherEl.paused) {
          otherEl.pause();
        }
      });
    }

    if (this.activePlayingId() === storyId && !videoEl.paused) {
      videoEl.pause();
      this.activePlayingId.set(null);
      return;
    }

    this.activePlayingId.set(storyId);
    videoEl
      .play()
      .catch((err) => {
        // Fallback or user-gesture restriction
        console.warn('Video playback interrupted or prevented:', err);
      });
  }

  public onVideoEnded(storyId: string): void {
    if (this.activePlayingId() === storyId) {
      this.activePlayingId.set(null);
    }
  }

  public onVideoPause(storyId: string): void {
    if (this.activePlayingId() === storyId) {
      this.activePlayingId.set(null);
    }
  }
}
