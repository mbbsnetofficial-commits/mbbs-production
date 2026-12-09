import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { StudyDestinationComponent } from './study-destination';
import { CseService } from '../../../shared/services/cse.service';
import { getDestinationData } from './study-destination.data';

describe('StudyDestinationComponent', () => {
  let component: StudyDestinationComponent;
  let fixture: ComponentFixture<StudyDestinationComponent>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  const setupTestBed = async (slug = 'australia') => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(
        of({ status: 'success', message: 'Lead submitted', data: {} })
      ),
    };

    await TestBed.configureTestingModule({
      imports: [StudyDestinationComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: CseService, useValue: mockCseService },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ countrySlug: slug })),
            queryParamMap: of(convertToParamMap({})),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StudyDestinationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await setupTestBed('australia');
  });

  it('should create the StudyDestinationComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should load destination data for Australia', () => {
    const dest = component.destination();
    expect(dest.name).toBe('Australia');
    expect(dest.slug).toBe('australia');
    expect(dest.flag).toBe('🇦🇺');
    expect(dest.highlights.length).toBe(10);
  });

  it('should render the Australia hero heading and panoramic image', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.article-heading-one')?.textContent).toContain(
      'Why Study Medicine & Higher Education in Australia?'
    );
    const panoImg = compiled.querySelector('.panoramic-banner-img') as HTMLImageElement;
    expect(panoImg?.getAttribute('src')).toBe('/banner-destination/australia.png');
  });

  it('should toggle read more expanded state', () => {
    expect(component.isReadMoreExpanded()).toBe(false);
    component.toggleReadMore();
    expect(component.isReadMoreExpanded()).toBe(true);
    component.toggleReadMore();
    expect(component.isReadMoreExpanded()).toBe(false);
  });

  it('should filter programs when category is selected', () => {
    expect(component.selectedCategory()).toBe('all');
    const total = component.destination().programs.length;
    expect(component.filteredPrograms().length).toBe(total);

    component.setProgramCategory('mbbs');
    expect(component.selectedCategory()).toBe('mbbs');
    expect(component.filteredPrograms().every((p) => p.category === 'mbbs')).toBe(true);
  });

  it('should submit expert callback modal when valid 10-digit mobile number is entered', () => {
    component.openExpertModal('AMC Registration Guidance');
    component.modalPhone.set('9876543210');
    component.submitExpertModalLead();

    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'study-in-australia-modal',
      expect.stringContaining('AMC Registration Guidance')
    );
    expect(component.modalSubmitted()).toBe(true);
  });

  it('should show error when invalid mobile number is submitted in expert modal', () => {
    component.openExpertModal();
    component.modalPhone.set('123');
    component.submitExpertModalLead();

    expect(component.modalError()).toContain('valid 10-digit mobile number');
    expect(component.modalSubmitted()).toBe(false);
  });

  it('should toggle FAQ accordion items (collapsed by default)', () => {
    expect(component.isFaqOpen(0)).toBe(false);
    component.toggleFaq(0);
    expect(component.isFaqOpen(0)).toBe(true);
    component.toggleFaq(0);
    expect(component.isFaqOpen(0)).toBe(false);
  });

  it('should submit inline callback when valid 10-digit mobile is entered', () => {
    component.inlinePhone.set('9876543210');
    component.submitInlineCallback();

    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'australia-highlights-inline-form',
      expect.stringContaining('Australia')
    );
    expect(component.inlinePhoneSubmitted()).toBe(true);
  });

  it('should correctly retrieve data for all 20 countries from getDestinationData', () => {
    const slugs = [
      'australia',
      'austria',
      'bulgaria',
      'caribbean',
      'croatia',
      'cyprus',
      'czech-republic',
      'estonia',
      'greece',
      'hungary',
      'ireland',
      'latvia',
      'lithuania',
      'malaysia',
      'malta',
      'new-zealand',
      'poland',
      'romania',
      'slovakia',
      'uk',
    ];

    for (const s of slugs) {
      const data = getDestinationData(s);
      expect(data).toBeDefined();
      expect(data.name).toBeTruthy();
      expect(data.highlights.length).toBe(10);
      expect(data.livingCosts.length).toBeGreaterThan(4);
      expect(data.faqs.length).toBeGreaterThan(4);
      expect(data.panoramicImg).toBeTruthy();
    }
  });
});
