import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CseService } from '../../../../../shared/services/cse.service';
import {
  getProgramsByCountry,
  SheetMedicalProgram,
} from '../../../../../shared/data/sheet-medical-universities.data';
import { getCountrySlug } from '../../../../../shared/constants/destinations.constant';

export type DestinationLandmarkType =
  | 'uk'
  | 'ireland'
  | 'australia'
  | 'austria'
  | 'bulgaria'
  | 'caribbean'
  | 'croatia'
  | 'cyprus'
  | 'czech'
  | 'estonia'
  | 'greece'
  | 'hungary'
  | 'latvia'
  | 'lithuania'
  | 'malaysia'
  | 'malta'
  | 'newzealand'
  | 'poland'
  | 'romania'
  | 'slovakia';

export interface DestinationCountry {
  id: string;
  name: string;
  shortName: string;
  title: string;
  titleImg?: string;
  flag: string;
  subtitle: string;
  benefits: string[];
  btnLabel: string;
  btnVariant: 'red' | 'dark' | 'emerald';
  themeClass: string;
  landmarkType: DestinationLandmarkType;
  landmarkImg?: string;
}

export const DESTINATION_COUNTRIES: DestinationCountry[] = [
  {
    id: 'caribbean',
    name: 'Caribbean',
    shortName: 'Caribbean',
    title: 'CARIBBEAN',
    titleImg: 'assets/destinations/caribbean-title.png',
    flag: '🏝️',
    subtitle: 'Benefits of Studying in the Caribbean',
    benefits: [
      'Direct USMLE-aligned curriculum with top first-time pass rates',
      'Clinical clerkships in ACGME-accredited US teaching hospitals',
      'Over 90% US and Canadian residency match rate for graduates',
      'Rolling admissions in Jan, May, and Sept with no MCAT required',
      'CAAM-HP accredited medical degrees with global practice rights',
    ],
    btnLabel: 'Talk to a Caribbean expert',
    btnVariant: 'dark',
    themeClass: 'theme-caribbean',
    landmarkType: 'caribbean',
    landmarkImg: 'assets/destinations/caribbean-landmark.png',
  },
  {
    id: 'uk',
    name: 'United Kingdom',
    shortName: 'UK',
    title: 'UNITED KINGDOM',
    titleImg: 'assets/destinations/uk-title.png',
    flag: '🇬🇧',
    subtitle: 'Benefits of Studying in the UK',
    benefits: [
      '50 out of the 100 top Universities are in the UK',
      'Highest quality of education at very affordable cost as low as 12 lakhs',
      'Study in the UK without IELTS/TOEFL/PTE',
      'Most UK universities offer scholarship up to 7 Lakhs',
      'UK offers 2 years of PSW & PR for Indian students',
    ],
    btnLabel: 'Talk to an UK expert',
    btnVariant: 'red',
    themeClass: 'theme-uk',
    landmarkType: 'uk',
    landmarkImg: 'assets/destinations/uk-landmark.png',
  },
  {
    id: 'ireland',
    name: 'Ireland',
    shortName: 'Ireland',
    title: 'IRELAND',
    titleImg: 'assets/destinations/ireland-title.png',
    flag: '🇮🇪',
    subtitle: 'Benefits of Studying in Ireland',
    benefits: [
      'All Irish universities are ranked in the top 3% globally',
      'Pursue master’s & medical education with an affordable fees of 9 Lakhs',
      '99% of Indian students receive scholarship to study in Ireland',
      'Hub to 1000’s of MNC offering higher employability rate',
      'Ireland offers 2 years of PSW & PR for Indian students',
    ],
    btnLabel: 'Talk to an Ireland expert',
    btnVariant: 'dark',
    themeClass: 'theme-ireland',
    landmarkType: 'ireland',
    landmarkImg: 'assets/destinations/ireland-landmark.png',
  },
  {
    id: 'australia',
    name: 'Australia',
    shortName: 'Australia',
    title: 'AUSTRALIA',
    titleImg: 'assets/destinations/australia-title.png',
    flag: '🇦🇺',
    subtitle: 'Benefits of Studying in Australia',
    benefits: [
      '7 out of world top 100 universities located across Australia',
      'Globally respected clinical training and high physician remuneration',
      'Up to 4 to 5 years Post-Study Work (PSW) rights in regional cities',
      'World-class medical simulation centres and modern teaching hospitals',
      'Clear pathways to Australian medical council licensing and PR',
    ],
    btnLabel: 'Talk to an Australia expert',
    btnVariant: 'red',
    themeClass: 'theme-australia',
    landmarkType: 'australia',
    landmarkImg: 'assets/destinations/australia-landmark.png',
  },
  {
    id: 'austria',
    name: 'Austria',
    shortName: 'Austria',
    title: 'AUSTRIA',
    titleImg: 'assets/destinations/austria-title.png',
    flag: '🇦🇹',
    subtitle: 'Benefits of Studying in Austria',
    benefits: [
      'Historic European medical faculties with centuries of clinical prestige',
      'Highly subsidized European tuition fees starting from €1,500/year',
      'Full European Union (EU/EEA) recognition for medical practice',
      'Advanced hospital clinical rotations in Vienna, Graz & Innsbruck',
      'Highest quality of living in Vienna with rich cultural student life',
    ],
    btnLabel: 'Talk to an Austria expert',
    btnVariant: 'dark',
    themeClass: 'theme-austria',
    landmarkType: 'austria',
    landmarkImg: 'assets/destinations/austria-landmark.png',
  },
  {
    id: 'bulgaria',
    name: 'Bulgaria',
    shortName: 'Bulgaria',
    title: 'BULGARIA',
    titleImg: 'assets/destinations/bulgaria-title.png',
    flag: '🇧🇬',
    subtitle: 'Benefits of Studying in Bulgaria',
    benefits: [
      'Affordable medical tuition starting from €8,000 per year',
      'GMC, NMC (India) & WHO recognized 6-year English MD degrees',
      'Low cost of living compared to Western Europe with comfortable student hostels',
      'Direct eligibility to sit for PLAB (UK), USMLE (US), and FMGE/NExT',
      'Safe, welcoming cities with vibrant international student communities',
    ],
    btnLabel: 'Talk to a Bulgaria expert',
    btnVariant: 'dark',
    themeClass: 'theme-bulgaria',
    landmarkType: 'bulgaria',
    landmarkImg: 'assets/destinations/bulgaria-landmark.png',
  },
  {
    id: 'croatia',
    name: 'Croatia',
    shortName: 'Croatia',
    title: 'CROATIA',
    titleImg: 'assets/destinations/croatia-title.png',
    flag: '🇭🇷',
    subtitle: 'Benefits of Studying in Croatia',
    benefits: [
      'Renowned English medical programs at University of Zagreb and Split',
      'Direct European medical license valid in all 27 EU member nations',
      'Full compliance with EU Directive 2005/36/EC and GMC guidelines',
      'Affordable tuition fees and Mediterranean coastal living',
      'Modern teaching hospitals with comprehensive bedside patient care',
    ],
    btnLabel: 'Talk to a Croatia expert',
    btnVariant: 'red',
    themeClass: 'theme-croatia',
    landmarkType: 'croatia',
    landmarkImg: 'assets/destinations/croatia-landmark.png',
  },
  {
    id: 'cyprus',
    name: 'Cyprus',
    shortName: 'Cyprus',
    title: 'CYPRUS',
    titleImg: 'assets/destinations/cyprus-title.png',
    flag: '🇨🇾',
    subtitle: 'Benefits of Studying in Cyprus',
    benefits: [
      'Prestigious curriculum affiliated with St George’s University of London',
      '100% English-medium 6-year and Graduate Entry medicine programs',
      'Integrated USMLE & PLAB clinical preparation from early semesters',
      'Clinical training partnerships across Cyprus, UK, Israel, and the US',
      'Safe, sunny European island environment with English widely spoken',
    ],
    btnLabel: 'Talk to a Cyprus expert',
    btnVariant: 'dark',
    themeClass: 'theme-cyprus',
    landmarkType: 'cyprus',
    landmarkImg: 'assets/destinations/cyprus-landmark.png',
  },
  {
    id: 'czech-republic',
    name: 'Czech Republic',
    shortName: 'Czech Republic',
    title: 'CZECH REPUBLIC',
    titleImg: 'assets/destinations/czech-title.png',
    flag: '🇨🇿',
    subtitle: 'Benefits of Studying in Czech Republic',
    benefits: [
      'Charles University in Prague, one of Europe’s oldest & finest faculties',
      'Globally respected EU degree accepted by GMC, NMC, ECFMG, and AMC',
      'Extensive clinical exposure in central Prague university hospital networks',
      'Central European location with unmatched academic reputation',
      'Exceptional graduate matching into NHS UK and German residency tracks',
    ],
    btnLabel: 'Talk to a Czech expert',
    btnVariant: 'red',
    themeClass: 'theme-czech',
    landmarkType: 'czech',
    landmarkImg: 'assets/destinations/czech-landmark.png',
  },
  {
    id: 'estonia',
    name: 'Estonia',
    shortName: 'Estonia',
    title: 'ESTONIA',
    titleImg: 'assets/destinations/estonia-title.png',
    flag: '🇪🇪',
    subtitle: 'Benefits of Studying in Estonia',
    benefits: [
      'University of Tartu ranked among top 1% global research institutions',
      'Pioneering digital healthcare systems, e-health, and genome medicine',
      'Small tutorial and clinical groups for individualized doctor mentoring',
      'EU-recognized medical qualification with seamless licensing across Europe',
      'Safest, most tech-forward country in Northern Europe',
    ],
    btnLabel: 'Talk to an Estonia expert',
    btnVariant: 'dark',
    themeClass: 'theme-estonia',
    landmarkType: 'estonia',
    landmarkImg: 'assets/destinations/estonia-landmark.png',
  },
  {
    id: 'greece',
    name: 'Greece',
    shortName: 'Greece',
    title: 'GREECE',
    titleImg: 'assets/destinations/greece-title.png',
    flag: '🇬🇷',
    subtitle: 'Benefits of Studying in Greece',
    benefits: [
      'Historical home of modern medicine with premier English medical degrees',
      'Accredited by the Hellenic Authority (HAHE) and recognized globally',
      'Extensive clinical rotations in 1000+ bed university medical centres',
      'Affordable European tuition fees and cost-effective student life',
      'Direct EU medical diploma allowing immediate licensure across Europe',
    ],
    btnLabel: 'Talk to a Greece expert',
    btnVariant: 'emerald',
    themeClass: 'theme-greece',
    landmarkType: 'greece',
    landmarkImg: 'assets/destinations/greece-landmark.png',
  },
  {
    id: 'hungary',
    name: 'Hungary',
    shortName: 'Hungary',
    title: 'HUNGARY',
    titleImg: 'assets/destinations/hungary-title.png',
    flag: '🇭🇺',
    subtitle: 'Benefits of Studying in Hungary',
    benefits: [
      'Semmelweis University ranked in the world’s top 200 for Medicine',
      'Over three decades of educating international medical doctors in English',
      'Stipendium Hungaricum scholarships available for high-achieving applicants',
      'Curriculum benchmarked to top German and Western European standards',
      'Proven track record with alumni practicing in UK, US, Germany, and India',
    ],
    btnLabel: 'Talk to a Hungary expert',
    btnVariant: 'dark',
    themeClass: 'theme-hungary',
    landmarkType: 'hungary',
    landmarkImg: 'assets/destinations/hungary-landmark.png',
  },
  {
    id: 'latvia',
    name: 'Latvia',
    shortName: 'Latvia',
    title: 'LATVIA',
    titleImg: 'assets/destinations/latvia-title.png',
    flag: '🇱🇻',
    subtitle: 'Benefits of Studying in Latvia',
    benefits: [
      'Riga Stradins University (RSU) hosts 2,600+ international medical students',
      'Immediate clinical immersion from early semesters at Riga East Hospital',
      'State-of-the-art Medical Education Technology Centre with 3D anatomy',
      'Tuition starting from €12,500/year with low European living expenses',
      'GMC, NMC, and WHO approved EU qualification with smooth reciprocity',
    ],
    btnLabel: 'Talk to a Latvia expert',
    btnVariant: 'red',
    themeClass: 'theme-latvia',
    landmarkType: 'latvia',
    landmarkImg: 'assets/destinations/latvia-landmark.png',
  },
  {
    id: 'lithuania',
    name: 'Lithuania',
    shortName: 'Lithuania',
    title: 'LITHUANIA',
    titleImg: 'assets/destinations/lithuania-title.png',
    flag: '🇱🇹',
    subtitle: 'Benefits of Studying in Lithuania',
    benefits: [
      'Vilnius University & LSMU Kaunas are premier Baltic research faculties',
      'PBL Scandinavian teaching methodology focused on clinical reasoning',
      'Kauno Klinikos hospital with over 2,200 beds and specialized surgical wards',
      'Recognized by GMC, ECFMG, WHO, and all EU national medical councils',
      'Safe, clean European cities with reasonable accommodation costs',
    ],
    btnLabel: 'Talk to a Lithuania expert',
    btnVariant: 'dark',
    themeClass: 'theme-lithuania',
    landmarkType: 'lithuania',
    landmarkImg: 'assets/destinations/lithuania-landmark.png',
  },
  {
    id: 'malaysia',
    name: 'Malaysia',
    shortName: 'Malaysia',
    title: 'MALAYSIA',
    titleImg: 'assets/destinations/malaysia-title.png',
    flag: '🇲🇾',
    subtitle: 'Benefits of Studying in Malaysia',
    benefits: [
      'Official branch campuses of Newcastle University UK and Monash Australia',
      'Receive an identical UK or Australian medical degree at 60% lower tuition',
      'English is the primary medium of university instruction and healthcare',
      'Modern multispecialty hospitals with diverse clinical case exposure',
      'Close proximity to India and Southeast Asia with high living standards',
    ],
    btnLabel: 'Talk to a Malaysia expert',
    btnVariant: 'red',
    themeClass: 'theme-malaysia',
    landmarkType: 'malaysia',
    landmarkImg: 'assets/destinations/malaysia-landmark.png',
  },
  {
    id: 'malta',
    name: 'Malta',
    shortName: 'Malta',
    title: 'MALTA',
    titleImg: 'assets/destinations/malta-title.png',
    flag: '🇲🇹',
    subtitle: 'Benefits of Studying in Malta',
    benefits: [
      'Queen Mary University of London (QMUL) Malta delivers UK MBBS curriculum',
      'Earn an internationally acclaimed UK General Medical Council qualification',
      'English is the official national language spoken everywhere across the island',
      'Comprehensive clinical training at Mater Dei and Gozo General Hospitals',
      'Sunny, secure Mediterranean European lifestyle with high graduate employment',
    ],
    btnLabel: 'Talk to a Malta expert',
    btnVariant: 'emerald',
    themeClass: 'theme-malta',
    landmarkType: 'malta',
    landmarkImg: 'assets/destinations/malta-landmark.png',
  },
  {
    id: 'new-zealand',
    name: 'New Zealand',
    shortName: 'New Zealand',
    title: 'NEW ZEALAND',
    titleImg: 'assets/destinations/newzealand-title.png',
    flag: '🇳🇿',
    subtitle: 'Benefits of Studying in New Zealand',
    benefits: [
      'University of Auckland and Otago ranked in world’s top 100 medicine',
      'Hands-on apprentice clinical rotations throughout public district boards',
      'Generous post-study work rights and prioritized medical visa pathways',
      'World’s highest standards of healthcare safety and quality of living',
      'Medical qualification accepted across Australia, UK, and North America',
    ],
    btnLabel: 'Talk to a New Zealand expert',
    btnVariant: 'dark',
    themeClass: 'theme-newzealand',
    landmarkType: 'newzealand',
    landmarkImg: 'assets/destinations/newzealand-landmark.png',
  },
  {
    id: 'poland',
    name: 'Poland',
    shortName: 'Poland',
    title: 'POLAND',
    titleImg: 'assets/destinations/poland-title.png',
    flag: '🇵🇱',
    subtitle: 'Benefits of Studying in Poland',
    benefits: [
      'Pioneering European medical schools (Warsaw, Jagiellonian, Poznan)',
      'Thousands of Indian and international doctors graduated over 30 years',
      'Low student-to-teacher ratio (1:6) for bedside clinical rounds',
      'Accredited under EU Directive 2005/36/EC and recognized by GMC/NMC',
      'Affordable tuition fees and central European travel connectivity',
    ],
    btnLabel: 'Talk to a Poland expert',
    btnVariant: 'red',
    themeClass: 'theme-poland',
    landmarkType: 'poland',
    landmarkImg: 'assets/destinations/poland-landmark.png',
  },
  {
    id: 'romania',
    name: 'Romania',
    shortName: 'Romania',
    title: 'ROMANIA',
    titleImg: 'assets/destinations/romania-title.png',
    flag: '🇷🇴',
    subtitle: 'Benefits of Studying in Romania',
    benefits: [
      'Most economical medical tuition in the European Union from €6,000/year',
      'Prestigious faculties in Cluj-Napoca, Bucharest, Iasi, and Timisoara',
      'Direct automatic recognition across the UK, Germany, and entire EU',
      'Large volume of clinical patient encounters in emergency clinical centres',
      'Straightforward admission process based on high school academic record',
    ],
    btnLabel: 'Talk to a Romania expert',
    btnVariant: 'emerald',
    themeClass: 'theme-romania',
    landmarkType: 'romania',
    landmarkImg: 'assets/destinations/romania-landmark.png',
  },
  {
    id: 'slovakia',
    name: 'Slovakia',
    shortName: 'Slovakia',
    title: 'SLOVAKIA',
    titleImg: 'assets/destinations/slovakia-title.png',
    flag: '🇸🇰',
    subtitle: 'Benefits of Studying in Slovakia',
    benefits: [
      'Comenius University & Safarik University Kosice with 6-year English MD',
      'Over 25 years of graduating international doctors practicing worldwide',
      'Direct European license without conversion exams in any EU country',
      'Just 50 km from Vienna with affordable Central European living expenses',
      'Approved by GMC, ECFMG, WHO, and recognized by NMC India',
    ],
    btnLabel: 'Talk to a Slovakia expert',
    btnVariant: 'dark',
    themeClass: 'theme-slovakia',
    landmarkType: 'slovakia',
    landmarkImg: 'assets/destinations/slovakia-landmark.png',
  },
];

@Component({
  selector: 'app-destinations-showcase',
  imports: [FormsModule, RouterLink],
  templateUrl: './destinations-showcase.html',
  styleUrl: './destinations-showcase.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DestinationsShowcase implements OnInit {
  private readonly cseService = inject(CseService);
  readonly countries: readonly DestinationCountry[] = DESTINATION_COUNTRIES;
  readonly getCountrySlug = getCountrySlug;

  readonly selectedCountryIndex = signal(0);
  readonly selectedCountry = signal<DestinationCountry>(DESTINATION_COUNTRIES[0]);

  readonly selectedCountryPrograms = computed<SheetMedicalProgram[]>(() => {
    const c = this.selectedCountry();
    if (!c) return [];
    return getProgramsByCountry(c.shortName || c.name);
  });

  // Modal State (Image 3)
  readonly isExpertModalOpen = signal(false);
  readonly mobileNumber = signal('');
  readonly callbackSubmitted = signal(false);
  readonly callbackError = signal('');

  private readonly pillTrackRef = viewChild<ElementRef<HTMLDivElement>>('pillTrack');
  readonly canScrollLeft = signal(false);
  readonly canScrollRight = signal(true);

  public ngOnInit(): void {
    this.preloadDestinationAssets();
  }

  private preloadDestinationAssets(): void {
    if (typeof window === 'undefined') return;
    for (const country of this.countries) {
      if (country.titleImg) {
        const tImg = new Image();
        tImg.decoding = 'async';
        tImg.src = country.titleImg;
      }
      if (country.landmarkImg) {
        const lImg = new Image();
        lImg.decoding = 'async';
        lImg.src = country.landmarkImg;
      }
    }
  }

  public updateScrollState(): void {
    const track = this.pillTrackRef()?.nativeElement;
    if (!track) return;
    this.canScrollLeft.set(track.scrollLeft > 10);
    this.canScrollRight.set(track.scrollLeft < track.scrollWidth - track.clientWidth - 10);
  }

  public selectCountry(country: DestinationCountry): void {
    const idx = this.countries.findIndex((c) => c.id === country.id);
    if (idx !== -1) {
      this.selectedCountryIndex.set(idx);
      this.selectedCountry.set(this.countries[idx]);
    }
  }

  public selectCountryByName(nameOrShortName: string): void {
    const lower = nameOrShortName.trim().toLowerCase();
    const found = this.countries.find(
      (c) => c.name.toLowerCase() === lower || c.shortName.toLowerCase() === lower,
    );
    if (found) {
      this.selectCountry(found);
      this.scrollPillIntoView(found.id);
    }
  }

  public scrollCarousel(direction: 'left' | 'right'): void {
    const track = this.pillTrackRef()?.nativeElement;
    if (track && typeof track.scrollBy === 'function') {
      const scrollAmount = direction === 'right' ? 804 : -804;
      track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(() => this.updateScrollState(), 350);
    }
  }

  private scrollPillIntoView(countryId: string): void {
    const track = this.pillTrackRef()?.nativeElement;
    if (!track) return;
    const pill = track.querySelector(`[data-country-id="${countryId}"]`) as HTMLElement;
    if (pill && typeof pill.scrollIntoView === 'function') {
      pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      setTimeout(() => this.updateScrollState(), 350);
    }
  }

  // Modal Handlers
  public openExpertModal(country?: DestinationCountry): void {
    if (country) {
      this.selectCountry(country);
    }
    this.callbackSubmitted.set(false);
    this.callbackError.set('');
    this.isExpertModalOpen.set(true);
  }

  public closeExpertModal(): void {
    this.isExpertModalOpen.set(false);
    this.callbackError.set('');
  }

  public submitCallbackRequest(event: SubmitEvent): void {
    event.preventDefault();
    const cleaned = this.mobileNumber().trim().replace(/\D/g, '');

    if (!cleaned || cleaned.length < 10) {
      this.callbackError.set('Please enter a valid 10-digit mobile number');
      return;
    }

    const country = this.selectedCountry();
    const source = country ? `destination-${country.id}` : 'destinations-showcase';
    const notes = country ? `Destination Specialist Request: ${country.name}` : 'Destination General Request';

    this.cseService.submitExpertLead(cleaned, '+91', source, notes).subscribe({
      next: () => {
        this.callbackError.set('');
        this.callbackSubmitted.set(true);
        this.mobileNumber.set('');
      },
      error: () => {
        this.callbackError.set('');
        this.callbackSubmitted.set(true);
        this.mobileNumber.set('');
      },
    });
  }

  @HostListener('document:keydown.escape')
  public handleEscape(): void {
    if (this.isExpertModalOpen()) {
      this.closeExpertModal();
    }
  }
}
