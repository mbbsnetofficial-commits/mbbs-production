import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { StudyInUk } from './study-in-uk';
import { CseService } from '../../../shared/services/cse.service';

describe('StudyInUk Component', () => {
  let component: StudyInUk;
  let fixture: ComponentFixture<StudyInUk>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(
        of({ status: 'success', message: 'Lead submitted', data: {} })
      ),
    };

    await TestBed.configureTestingModule({
      imports: [StudyInUk],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: CseService, useValue: mockCseService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StudyInUk);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the StudyInUk component', () => {
    expect(component).toBeTruthy();
  });

  it('should render the primary UK heading and highlights', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.article-heading-one')?.textContent).toContain(
      'Why Study Medicine & Higher Education in the UK?'
    );
    expect(component.highlights.length).toBeGreaterThan(5);
  });

  it('should toggle read more expanded state', () => {
    expect(component.isReadMoreExpanded()).toBe(false);
    component.toggleReadMore();
    expect(component.isReadMoreExpanded()).toBe(true);
    component.toggleReadMore();
    expect(component.isReadMoreExpanded()).toBe(false);
  });

  it('should filter programs when category is changed to mbbs or md', () => {
    expect(component.selectedCategory()).toBe('all');
    expect(component.filteredPrograms().length).toBe(component.programs.length);

    component.setProgramCategory('mbbs');
    expect(component.selectedCategory()).toBe('mbbs');
    expect(component.filteredPrograms().every((p) => p.category === 'mbbs')).toBe(true);

    component.setProgramCategory('md');
    expect(component.selectedCategory()).toBe('md');
    expect(component.filteredPrograms().every((p) => p.category === 'md')).toBe(true);
  });

  it('should submit expert callback modal when valid 10-digit mobile number is entered', () => {
    component.openExpertModal('Scholarship Guidance: Chevening');
    component.modalPhone.set('9876543210');
    component.submitExpertModalLead();

    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'study-in-uk-modal',
      expect.stringContaining('Chevening')
    );
    expect(component.modalSubmitted()).toBe(true);
  });

  it('should show error when invalid mobile number is submitted in expert modal', () => {
    component.openExpertModal();
    component.modalPhone.set('1234');
    component.submitExpertModalLead();

    expect(component.modalError()).toContain('valid 10-digit mobile number');
    expect(component.modalSubmitted()).toBe(false);
  });

  it('should toggle FAQ accordion items', () => {
    expect(component.isFaqOpen(0)).toBe(false);
    component.toggleFaq(0);
    expect(component.isFaqOpen(0)).toBe(true);
    component.toggleFaq(0);
    expect(component.isFaqOpen(0)).toBe(false);
    component.toggleFaq(1);
    expect(component.isFaqOpen(1)).toBe(true);
  });

  it('should open and close the expert consultation modal', () => {
    expect(component.isExpertModalOpen()).toBe(false);
    component.openExpertModal('MBBS in UK');
    expect(component.isExpertModalOpen()).toBe(true);
    expect(component.modalCourse()).toBe('MBBS in UK');

    component.closeExpertModal();
    expect(component.isExpertModalOpen()).toBe(false);
  });

  it('should open unified consultation modal via openGuideModal', () => {
    expect(component.isExpertModalOpen()).toBe(false);
    component.openGuideModal();
    expect(component.isExpertModalOpen()).toBe(true);

    component.closeGuideModal();
    expect(component.isExpertModalOpen()).toBe(false);
  });

  it('should submit inline callback when valid 10-digit mobile number is entered', () => {
    component.inlinePhone.set('9876543210');
    component.submitInlineCallback();

    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'uk-highlights-inline-form',
      expect.any(String)
    );
    expect(component.inlinePhoneSubmitted()).toBe(true);
  });

  it('should show error when submitting invalid mobile number in inline form', () => {
    component.inlinePhone.set('123');
    component.submitInlineCallback();

    expect(component.inlinePhoneError()).toContain('valid 10-digit');
    expect(component.inlinePhoneSubmitted()).toBe(false);
  });

  it('should switch branches when selectBranch is called', () => {
    expect(component.selectedBranchId()).toBe('chennai');
    component.selectBranch('bangalore');
    expect(component.selectedBranchId()).toBe('bangalore');
    expect(component.activeBranch().city).toBe('Bangalore');
  });
});
