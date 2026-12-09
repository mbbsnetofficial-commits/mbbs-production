import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import {
  AbroadDreamResources,
  RESOURCE_GUIDES,
} from './abroad-dream-resources';
import { CseService } from '../../../../../shared/services/cse.service';

describe('AbroadDreamResources Component', () => {
  let component: AbroadDreamResources;
  let fixture: ComponentFixture<AbroadDreamResources>;
  let mockCseService: { submitExpertLead: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    localStorage.clear();

    mockCseService = {
      submitExpertLead: vi.fn().mockReturnValue(
        of({ status: 'success', message: 'Lead submitted successfully' })
      ),
    };

    await TestBed.configureTestingModule({
      imports: [AbroadDreamResources],
      providers: [{ provide: CseService, useValue: mockCseService }],
    }).compileComponents();

    fixture = TestBed.createComponent(AbroadDreamResources);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create the AbroadDreamResources component', () => {
    expect(component).toBeTruthy();
  });

  it('should render the exact section heading and subtitle matching reference design', () => {
    const titleEl = fixture.debugElement.query(By.css('.abroad-dream-title'));
    const subtitleEl = fixture.debugElement.query(By.css('.abroad-dream-subtitle'));

    expect(titleEl).toBeTruthy();
    expect(titleEl.nativeElement.textContent.trim()).toBe('Everything you need for your Abroad dream');

    expect(subtitleEl).toBeTruthy();
    expect(subtitleEl.nativeElement.textContent).toContain('Studying abroad can seem daunting and stressful');
  });

  it('should render all 4 downloadable guide resource cards', () => {
    const cards = fixture.debugElement.queryAll(By.css('.resource-card'));
    expect(cards.length).toBe(4);

    const titles = cards.map((c) =>
      c.query(By.css('.resource-card-title')).nativeElement.textContent.trim()
    );
    expect(titles).toEqual(['STUDY ABROAD', 'TEST PREP', 'EDUCATION LOAN', 'SCHOLARSHIP']);
  });

  it('should render 3D illustrations for all 4 cards', () => {
    const images = fixture.debugElement.queryAll(By.css('.resource-card-img'));
    expect(images.length).toBe(4);

    images.forEach((imgEl, index) => {
      const img = imgEl.nativeElement as HTMLImageElement;
      expect(img.getAttribute('src')).toBe(RESOURCE_GUIDES[index].image);
      expect(img.getAttribute('alt')).toBeTruthy();
      expect(img.getAttribute('loading')).toBe('lazy');
    });
  });

  it('should open download pop-up modal when clicking Download button on a card for the first time', () => {
    expect(component.isModalOpen()).toBe(false);

    const downloadBtns = fixture.debugElement.queryAll(By.css('.resource-download-btn'));
    expect(downloadBtns.length).toBe(4);

    // Click first card "STUDY ABROAD"
    downloadBtns[0].nativeElement.click();
    fixture.detectChanges();

    expect(component.isModalOpen()).toBe(true);
    expect(component.selectedGuide()?.id).toBe('study-abroad');

    const modalTitleEl = fixture.debugElement.query(By.css('.download-modal-title'));
    expect(modalTitleEl).toBeTruthy();
    expect(modalTitleEl.nativeElement.textContent).toContain('Share your number here');
    expect(modalTitleEl.nativeElement.textContent).toContain('and get instant access to your guide!');
  });

  it('should validate phone number and show error if invalid', () => {
    component.openDownloadModal(RESOURCE_GUIDES[0]);
    fixture.detectChanges();

    // Empty input submission
    component.onDownloadSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Please enter a valid 10-digit mobile number.');
    expect(mockCseService.submitExpertLead).not.toHaveBeenCalled();

    // Less than 10 digits
    component.onMobileInput('98765');
    component.onDownloadSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Please enter a valid 10-digit mobile number.');
    expect(mockCseService.submitExpertLead).not.toHaveBeenCalled();
  });

  it('should submit lead, remove modal immediately, trigger download, and show toast on valid submission', () => {
    const triggerSpy = vi.spyOn(component, 'triggerFileDownload').mockImplementation(() => {});

    component.openDownloadModal(RESOURCE_GUIDES[0]);
    component.onMobileInput('9876543210');
    fixture.detectChanges();

    component.onDownloadSubmit();
    fixture.detectChanges();

    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'abroad dream',
      'Abroad Dream Guide Download: STUDY ABROAD (MBBS_NET_Study_Medicine_Abroad_Guide.pdf)'
    );

    // Modal must be removed from the view
    expect(component.isModalOpen()).toBe(false);
    expect(component.hasSubmittedNumber()).toBe(true);
    expect(triggerSpy).toHaveBeenCalledWith(RESOURCE_GUIDES[0]);

    // Toast notification visible
    expect(component.isToastVisible()).toBe(true);
    expect(component.toastMessage()).toContain('STUDY ABROAD');
  });

  it('should bypass input modal for subsequent downloads once the number is submitted', () => {
    const triggerSpy = vi.spyOn(component, 'triggerFileDownload').mockImplementation(() => {});

    // First download: submit number
    component.openDownloadModal(RESOURCE_GUIDES[0]);
    component.onMobileInput('9876543210');
    component.onDownloadSubmit();
    fixture.detectChanges();

    expect(component.hasSubmittedNumber()).toBe(true);
    expect(component.isModalOpen()).toBe(false);

    // Second download: click "TEST PREP" card
    component.openDownloadModal(RESOURCE_GUIDES[1]);
    fixture.detectChanges();

    // Modal must NOT open — directly triggers file download without asking for input
    expect(component.isModalOpen()).toBe(false);
    expect(triggerSpy).toHaveBeenCalledWith(RESOURCE_GUIDES[1]);
    expect(component.toastMessage()).toContain('TEST PREP');
  });

  it('should gracefully allow guide download and remove modal even if network fails', () => {
    mockCseService.submitExpertLead.mockReturnValue(throwError(() => new Error('Network error')));
    const triggerSpy = vi.spyOn(component, 'triggerFileDownload').mockImplementation(() => {});

    component.openDownloadModal(RESOURCE_GUIDES[1]);
    component.onMobileInput('9876543210');
    component.onDownloadSubmit();
    fixture.detectChanges();

    expect(mockCseService.submitExpertLead).toHaveBeenCalledWith(
      '9876543210',
      '+91',
      'abroad dream',
      'Abroad Dream Guide Download: TEST PREP (MBBS_NET_Medical_Entrance_Test_Prep_Guide.pdf)'
    );
    expect(component.isModalOpen()).toBe(false);
    expect(component.hasSubmittedNumber()).toBe(true);
    expect(triggerSpy).toHaveBeenCalledWith(RESOURCE_GUIDES[1]);
  });

  it('should close modal when close button is clicked or Escape key is pressed', () => {
    component.openDownloadModal(RESOURCE_GUIDES[0]);
    fixture.detectChanges();
    expect(component.isModalOpen()).toBe(true);

    const closeBtn = fixture.debugElement.query(By.css('.modal-close-btn'));
    closeBtn.nativeElement.click();
    fixture.detectChanges();
    expect(component.isModalOpen()).toBe(false);

    // Open again and test escape
    component.openDownloadModal(RESOURCE_GUIDES[0]);
    fixture.detectChanges();
    expect(component.isModalOpen()).toBe(true);

    component.handleEscape();
    fixture.detectChanges();
    expect(component.isModalOpen()).toBe(false);
  });
});
