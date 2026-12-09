import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CseService } from '../../../../shared/services/cse.service';

export interface NeetChapter {
  name: string;
  subject: 'biology' | 'chemistry' | 'physics';
  standard: 'Class 11' | 'Class 12';
  questions: number;
  weightagePercent: number;
  isHighYield: boolean;
}

export interface NeetFaq {
  question: string;
  answer: string;
}

export interface NeetCurriculumTab {
  id: string;
  tabLabel: string;
  badge: string;
  heading: string;
  subheading: string;
  videoThumb: string;
  videoTitle: string;
  bullets: string[];
  promoText: string;
  ctaText: string;
  subjectFilter: 'all' | 'biology' | 'chemistry' | 'physics';
}

export interface StudyMaterialGuide {
  id: string;
  title: string;
  pdfUrl: string;
  filename: string;
}

export const NEET_STUDY_MATERIAL_GUIDES: Record<string, StudyMaterialGuide> = {
  'study-abroad': {
    id: 'study-abroad',
    title: 'Study Abroad',
    pdfUrl: '/documents/MBBS_NET_Study_Medicine_Abroad_Guide.pdf',
    filename: 'MBBS_NET_Study_Medicine_Abroad_Guide.pdf',
  },
  'neet-prep': {
    id: 'neet-prep',
    title: 'NEET Prep',
    pdfUrl: '/documents/MBBS_NET_NEET_UG_Prep_Guide.pdf',
    filename: 'MBBS_NET_NEET_UG_Prep_Guide.pdf',
  },
  'education-loan': {
    id: 'education-loan',
    title: 'Education Loan',
    pdfUrl: '/documents/MBBS_NET_Education_Loan_Guide.pdf',
    filename: 'MBBS_NET_Education_Loan_Guide.pdf',
  },
  'scholarship': {
    id: 'scholarship',
    title: 'Scholarship',
    pdfUrl: '/documents/MBBS_NET_Scholarship_Guide_and_App_Workflow.pdf',
    filename: 'MBBS_NET_Scholarship_Guide_and_App_Workflow.pdf',
  },
};

export interface NeetSuccessStory {
  id: string;
  name: string;
  score: string;
  college: string;
  quote: string;
  img: string;
}

@Component({
  selector: 'app-neet-prep',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './neet-prep.html',
  styleUrl: './neet-prep.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NeetPrepComponent {
  private readonly cseService = inject(CseService);

  // Hero Slider
  public readonly activeHeroSlide = signal<number>(0);

  // Curriculum Tabs
  public readonly activeCurriculumTab = signal<number>(0);

  // Pricing Plans
  public readonly activePlanIndex = signal<number>(1);

  // Subject Filter (for test suite compatibility & blueprint grid)
  public readonly activeSubject = signal<'all' | 'biology' | 'chemistry' | 'physics'>('all');

  // FAQ Accordion
  public readonly openFaqIndex = signal<number | null>(null);

  // Callback / Enrollment Modal
  public readonly callbackModalOpen = signal<boolean>(false);
  public readonly modalMode = signal<'advisor' | 'masterclass' | 'guidebook' | 'demo' | 'plan'>('advisor');
  public readonly mobileNumber = signal<string>('');
  public readonly callbackSubmitted = signal<boolean>(false);
  public readonly callbackError = signal<string>('');

  // Guide Download Toast
  public readonly isToastVisible = signal<boolean>(false);
  public readonly toastMessage = signal<string>('');

  // 5 Dynamic Curriculum Tabs
  public readonly curriculumTabs: NeetCurriculumTab[] = [
    {
      id: 'neet-ug',
      tabLabel: 'NEET UG',
      badge: '720 MARKS FULL SYLLABUS',
      heading: 'NEET UG 2026 Comprehensive Medical Curriculum',
      subheading: 'How Will You Benefit from Us?',
      videoThumb: '/assets/gostudy/ielts-thumbnail.jpeg',
      videoTitle: 'Complete NEET UG 2026 Roadmap & Blueprint',
      bullets: [
        '100% NCERT line-by-line coverage for Physics, Chemistry & Biology',
        '50+ Full-length timed mock tests with NTA exam simulation',
        'Daily 1-on-1 doctor doubt-clearing clinics and error analysis',
        'Complete MCC & All-India state counselling seat guidance',
      ],
      promoText: "Hit your target 650+ score in just 12 weeks—yes, it's possible!",
      ctaText: 'Book a FREE Demo',
      subjectFilter: 'all',
    },
    {
      id: 'biology',
      tabLabel: 'Biology',
      badge: '360 MARKS · BOTANY + ZOOLOGY',
      heading: 'Biology Mastery: NCERT Line-by-Line for Pure 360',
      subheading: 'How Will You Benefit in Biology?',
      videoThumb: '/images/pillar-biology.jpg',
      videoTitle: 'Human Physiology & Genetics High-Yield Decoded',
      bullets: [
        'Line-by-line NCERT diagram drills & high-yield genetics shortcuts',
        '3,500+ Assertion-Reasoning & Statement questions mapped to NTA',
        'Rapid 45-minute revision flashcards to target a flawless 360/360',
        'Weekly 1-on-1 doubt clearing clinics with senior doctors',
      ],
      promoText: 'Score a flawless 360/360 in Biology with NCERT Line-by-Line mastery!',
      ctaText: 'Book Biology Demo',
      subjectFilter: 'biology',
    },
    {
      id: 'chemistry',
      tabLabel: 'Chemistry',
      badge: '180 MARKS · ORGANIC, INORGANIC & PHYSICAL',
      heading: 'Chemistry Mastery: Mechanism Mastery & Numerical Speed',
      subheading: 'How Will You Benefit in Chemistry?',
      videoThumb: '/images/pillar-speed.jpg',
      videoTitle: 'Organic Chemistry Mechanisms & Reaction Shortcuts',
      bullets: [
        'Reaction mechanism maps & named reaction conversion cheatsheets',
        'High-speed numerical shortcuts for Physical Chemistry formulas',
        'Complete Inorganic NCERT periodic trends & coordination mnemonics',
        'AI error analytics log to systematically eliminate negative marking',
      ],
      promoText: 'Conquer Organic and Physical Chemistry with 160+ target accuracy!',
      ctaText: 'Book Chemistry Demo',
      subjectFilter: 'chemistry',
    },
    {
      id: 'physics',
      tabLabel: 'Physics',
      badge: '180 MARKS · MECHANICS, ELECTRODYNAMICS & MODERN',
      heading: 'Physics Breakthrough: Concepts, Derivations & Speed',
      subheading: 'How Will You Benefit in Physics?',
      videoThumb: '/images/pillar-risk.jpg',
      videoTitle: 'NEET Physics Numerical Speed & Shortcuts Class',
      bullets: [
        'High-yield conceptual drills covering 70% of NEET exam weightage',
        '10-second graphical analysis and dimensional calculation tricks',
        '1,800+ solved numerical PYQs with doctor video walkthroughs',
        'Time-management coaching: solve numericals under 75 seconds',
      ],
      promoText: 'Turn Physics from your biggest fear into your highest-scoring subject!',
      ctaText: 'Book Physics Demo',
      subjectFilter: 'physics',
    },
    {
      id: 'mock-tests',
      tabLabel: 'Mock Tests',
      badge: '50+ NTA PATTERN FULL-LENGTH SIMULATIONS',
      heading: '50+ Full-Length NTA Simulation Mock Tests & AI Diagnostics',
      subheading: 'How Will Mock Tests Elevate Your Rank?',
      videoThumb: '/images/pillar-global.jpg',
      videoTitle: 'All India NTA Mock Test Series & Error Elimination',
      bullets: [
        '50+ full 200-minute simulations matching latest NTA standards',
        'Real-time All-India rank benchmarking across 25,000+ aspirants',
        'AI diagnostic error pattern log to stop repeat exam mistakes',
        '1-on-1 post-mock strategy review calls with AIIMS doctor rankers',
      ],
      promoText: 'Practice under real exam pressure with AI diagnostic precision!',
      ctaText: 'Take a Free Mock Test',
      subjectFilter: 'all',
    },
  ];

  public readonly activeCurriculumContent = computed(() => {
    return this.curriculumTabs[this.activeCurriculumTab()] || this.curriculumTabs[0];
  });

  public readonly stories: NeetSuccessStory[] = [
    {
      id: 'student_1',
      name: 'Dr. Aanya Sharma',
      score: 'Score: 682/720',
      college: 'AIIMS Rishikesh',
      quote:
        'MBBS.net transformed my approach to NEET Physics and Organic Chemistry. The chapter-wise drills and continuous doctor mentorship helped me eliminate negative marking and jump from 520 in initial diagnostic tests to 682 in the final exam. The personal guidance made every minute of my study count!',
      img: '/assets/gostudy/mathews-jomy.jpg',
    },
    {
      id: 'student_2',
      name: 'Rohan Verma',
      score: 'Score: 665/720',
      college: 'Maulana Azad Medical College (MAMC)',
      quote:
        'I want to express my heartfelt thanks to my mentor at MBBS.net. Their systematic NCERT line-by-line coverage and 1-on-1 doubt clearing gave me clarity on difficult physiology concepts. The 50+ timed NTA mock tests simulated the exact exam day conditions!',
      img: '/assets/gostudy/chandraleka-viswanaath-santhamani.jpg',
    },
    {
      id: 'student_3',
      name: 'Sneha Kulkarni',
      score: 'Score: 658/720',
      college: 'St. George’s University (SGU) International MD',
      quote:
        'The dual-track mentorship at MBBS.net gave me total peace of mind. While preparing for NEET with their high-yield biology sprints, my advisor also processed my international medical admissions and scholarship. Truly the best medical mentorship platform!',
      img: '/assets/gostudy/abhishek-pawar.jpg',
    },
    {
      id: 'student_4',
      name: 'Devansh Nair',
      score: 'Score: 645/720',
      college: 'Charles University First Faculty of Medicine',
      quote:
        'The intensive test series and personalized error analytics at MBBS.net helped me identify my weak chapters in Mechanics and Physical Chemistry within week one. The instructors are patient, encouraging, and top subject experts!',
      img: '/assets/gostudy/anand-mathew.jpg',
    },
    {
      id: 'student_5',
      name: 'Priyanka Patel',
      score: 'Score: 638/720',
      college: 'Semmelweis University Faculty of Medicine',
      quote:
        'I enrolled in the Intensive Batch and was amazed by the structured daily classes and Saturday live doubt clinics. MBBS.net provided the exact strategies needed to clear both NEET and European medical entrance requirements seamlessly!',
      img: '/assets/gostudy/kevin_jones.jpg',
    },
  ];

  public readonly activeStory = computed(() => {
    return this.stories[this.activeStoryIndex()] || this.stories[0];
  });

  public readonly chapters: NeetChapter[] = [
    // Biology
    { name: 'Human Physiology', subject: 'biology', standard: 'Class 11', questions: 12, weightagePercent: 14, isHighYield: true },
    { name: 'Genetics and Evolution', subject: 'biology', standard: 'Class 12', questions: 11, weightagePercent: 13, isHighYield: true },
    { name: 'Ecology and Environment', subject: 'biology', standard: 'Class 12', questions: 9, weightagePercent: 10, isHighYield: true },
    { name: 'Cell: Structure and Function', subject: 'biology', standard: 'Class 11', questions: 8, weightagePercent: 9, isHighYield: true },
    { name: 'Biotechnology & Applications', subject: 'biology', standard: 'Class 12', questions: 7, weightagePercent: 8, isHighYield: false },
    { name: 'Reproduction in Organisms', subject: 'biology', standard: 'Class 12', questions: 6, weightagePercent: 7, isHighYield: false },
    { name: 'Plant Physiology', subject: 'biology', standard: 'Class 11', questions: 7, weightagePercent: 8, isHighYield: false },
    { name: 'Diversity in Living World', subject: 'biology', standard: 'Class 11', questions: 5, weightagePercent: 6, isHighYield: false },

    // Chemistry
    { name: 'Organic Chemistry: Basic Principles & Reactions', subject: 'chemistry', standard: 'Class 11', questions: 10, weightagePercent: 11, isHighYield: true },
    { name: 'Chemical Bonding & Molecular Structure', subject: 'chemistry', standard: 'Class 11', questions: 5, weightagePercent: 6, isHighYield: true },
    { name: 'Equilibrium (Chemical & Ionic)', subject: 'chemistry', standard: 'Class 11', questions: 4, weightagePercent: 5, isHighYield: true },
    { name: 'Coordination Compounds', subject: 'chemistry', standard: 'Class 12', questions: 4, weightagePercent: 5, isHighYield: true },
    { name: 'Solutions & Colligative Properties', subject: 'chemistry', standard: 'Class 12', questions: 3, weightagePercent: 4, isHighYield: false },
    { name: 'Thermodynamics & Thermochemistry', subject: 'chemistry', standard: 'Class 11', questions: 4, weightagePercent: 5, isHighYield: false },
    { name: 'Electrochemistry', subject: 'chemistry', standard: 'Class 12', questions: 3, weightagePercent: 4, isHighYield: false },
    { name: 'p-Block and d-Block Elements', subject: 'chemistry', standard: 'Class 12', questions: 4, weightagePercent: 5, isHighYield: false },

    // Physics
    { name: 'Mechanics & Laws of Motion', subject: 'physics', standard: 'Class 11', questions: 10, weightagePercent: 11, isHighYield: true },
    { name: 'Modern Physics & Nuclear Physics', subject: 'physics', standard: 'Class 12', questions: 9, weightagePercent: 10, isHighYield: true },
    { name: 'Current Electricity & Heating Effects', subject: 'physics', standard: 'Class 12', questions: 6, weightagePercent: 7, isHighYield: true },
    { name: 'Ray Optics and Optical Instruments', subject: 'physics', standard: 'Class 12', questions: 5, weightagePercent: 6, isHighYield: true },
    { name: 'Semiconductor Electronics & Devices', subject: 'physics', standard: 'Class 12', questions: 4, weightagePercent: 5, isHighYield: false },
    { name: 'Thermodynamics & Kinetic Theory', subject: 'physics', standard: 'Class 11', questions: 4, weightagePercent: 5, isHighYield: false },
    { name: 'Electromagnetic Induction & AC', subject: 'physics', standard: 'Class 12', questions: 4, weightagePercent: 5, isHighYield: false },
    { name: 'Waves and Oscillations', subject: 'physics', standard: 'Class 11', questions: 3, weightagePercent: 4, isHighYield: false },
  ];

  public readonly faqs: NeetFaq[] = [
    {
      question: 'What are the various sections in NEET UG, and what is the duration of the test?',
      answer:
        'The NEET UG examination comprises four subjects:<br>Physics: 45 questions (180 Marks)<br>Chemistry: 45 questions (180 Marks)<br>Botany: 45 questions (180 Marks)<br>Zoology: 45 questions (180 Marks)<br>Total Duration is 200 minutes (3 hours 20 minutes) for 720 total marks.',
    },
    {
      question: 'Do MBBS.net NEET trainers offer one-on-one sessions?',
      answer:
        'Yes, we provide specialized one-on-one sessions for students eager to get their doubts answered, review mock test errors, and comprehend complex numerical and organic mechanisms.',
    },
    {
      question: 'How do I register for the NEET UG exam?',
      answer:
        'The NEET UG exam is conducted by the National Testing Agency (NTA). Log on to the official exams.nta.ac.in/NEET website during the open window, complete registration, upload required documents, and pay the examination fee online. We at MBBS.net guide you through every step of this process efficiently and hassle-free.',
    },
    {
      question: 'How will MBBS.net tutors help me crack the NEET exam?',
      answer:
        'As certified medical instructors and top doctor rankers, we push your boundaries, optimize your NCERT study effectiveness, and enable you to progress at your own pace. We ensure that every study hour is dedicated to high-yield topics and test-taking strategies.',
    },
    {
      question: 'Who should take the NEET UG exam?',
      answer:
        'Individuals aspiring to pursue MBBS, BDS, and AYUSH courses in India or enroll in NMC and WHO approved medical universities abroad must take the NEET UG exam. MBBS.net helps you achieve your desired qualifying and competitive score.',
    },
  ];

  // FAQ Category Navigation (mbbs.net pattern)
  public readonly activeFaqCategory = signal<'neet' | 'services' | 'countries' | 'student-life'>('neet');

  public readonly categoryFaqsMap: Record<string, NeetFaq[]> = {
    'services': [
      {
        question: 'How does MBBS.NET handle the MBBS admission process?',
        answer: 'We manage your entire admission in 5 clear steps: eligibility check, university shortlisting, document apostille & translation, official university admission letter, and visa stamping with escorted airport departure.',
      },
      {
        question: 'Does MBBS.NET charge any consultancy or agent fees?',
        answer: 'No. Profile evaluation, university shortlisting, and counseling are 100% free. Tuition fees are paid directly to the university official bank account with zero donation and no hidden agent commissions.',
      },
      {
        question: 'Do you provide assistance with securing education loans?',
        answer: 'Yes. We assist with education loans through leading nationalized banks (including SBI and Canara Bank) and the Vidya Lakshmi portal, issuing official university bonafide certificates for pre-visa loan sanction.',
      },
      {
        question: 'Is an in-person visit required to complete the admission?',
        answer: 'No. The complete process—from document submission to university offer letters and visa delivery—can be completed 100% online through our portal. In-person consultations are also available at our regional centers.',
      },
      {
        question: 'Are all partner universities NMC and WHO compliant?',
        answer: 'Yes. Every partner university is listed in WDOMS and complies with NMC FMGL 2021 regulations: a 54-month medical course, 12-month clinical internship, 100% English medium, and host-country practice rights.',
      },
    ],
    'countries': [
      {
        question: 'Which are the top countries for studying MBBS abroad?',
        answer: 'Georgia, Russia, Uzbekistan, Kazakhstan, and Romania are the most preferred destinations, offering 100% English-medium programs, high safety rankings, affordable government tuition, and large Indian student communities.',
      },
      {
        question: 'What is the total budget needed for a 6-year MBBS abroad?',
        answer: 'Total 6-year tuition packages range from ₹15 Lakhs to ₹36 Lakhs depending on the country. Living expenses (hostel accommodation, Indian food, and medical insurance) typically average ₹1.5L to ₹2.5L per year.',
      },
      {
        question: 'Is the medium of instruction 100% in English?',
        answer: 'Yes. All lectures, lab practicals, textbooks, and exams are conducted 100% in English. Universities teach conversational local language as a supplementary subject solely for hospital patient interaction during clinical years.',
      },
      {
        question: 'Is NEET qualification mandatory, and what is its validity?',
        answer: 'Yes. Qualifying NEET-UG is strictly mandatory as per NMC guidelines to study medicine abroad. Your NEET-UG qualification remains officially valid for 3 consecutive academic years from the result declaration date.',
      },
      {
        question: 'Will the foreign MBBS degree allow me to practice in the host country?',
        answer: 'Yes. In strict compliance with NMC FMGL 2021 Regulation 4(d), our partner universities award an MD/MBBS degree that grants full legal eligibility to register and practice medicine in the host country.',
      },
    ],
    'student-life': [
      {
        question: 'Are Indian food and campus hostels available?',
        answer: 'Yes. Universities provide secure campus hostels with Wi-Fi and central heating, along with dedicated on-campus Indian messes serving fresh North and South Indian vegetarian and non-vegetarian meals daily.',
      },
      {
        question: 'How does MBBS.NET assist students during travel and arrival?',
        answer: 'We arrange escorted batch flights from major Indian airports with an MBBS.NET representative. On arrival, our local team handles airport pickup, university hostel check-in, local SIM cards, and biometric residence permits.',
      },
      {
        question: 'How safe are overseas campuses for Indian students?',
        answer: 'Campuses maintain 24/7 CCTV surveillance, biometric hostel entry, resident wardens, and zero-tolerance anti-ragging policies. Local Indian student associations and Indian embassy helplines provide continuous support.',
      },
      {
        question: 'Is coaching for India NExT and USMLE provided?',
        answer: 'Yes. Partner universities integrate NExT (FMGE) and USMLE coaching into the curriculum from Year 2 onwards, supported by top Indian clinical question banks and faculty-led mock tests.',
      },
      {
        question: 'What support is provided in case of a medical emergency?',
        answer: 'All students receive comprehensive international health insurance covering outpatient care and hospitalization. On-campus medical clinics and 24/7 MBBS.NET local student coordinators provide immediate assistance.',
      },
    ],
  };

  public get currentDisplayFaqs(): NeetFaq[] {
    const cat = this.activeFaqCategory();
    if (cat === 'neet') return this.faqs;
    return this.categoryFaqsMap[cat] || this.faqs;
  }

  public selectFaqCategory(category: 'neet' | 'services' | 'countries' | 'student-life'): void {
    if (this.activeFaqCategory() !== category) {
      this.activeFaqCategory.set(category);
      this.openFaqIndex.set(null);
    }
  }

  // Hero Slide Navigation
  public prevHeroSlide(): void {
    this.activeHeroSlide.update((v) => (v === 0 ? 1 : 0));
  }

  public nextHeroSlide(): void {
    this.activeHeroSlide.update((v) => (v === 0 ? 1 : 0));
  }

  // Curriculum Tab Navigation
  public setCurriculumTab(index: number): void {
    this.activeCurriculumTab.set(index);
    const tab = this.curriculumTabs[index];
    if (tab) {
      this.activeSubject.set(tab.subjectFilter);
    }
  }

  // Toast Control
  public closeToast(): void {
    this.isToastVisible.set(false);
  }

  // Stories Navigation
  public readonly activeStoryIndex = signal<number>(0);
  public setStory(index: number): void {
    this.activeStoryIndex.set(index);
  }

  // Pricing Plan Navigation
  public setPlan(index: number): void {
    this.activePlanIndex.set(index);
  }

  // Subject Filter (test compatibility)
  public setSubject(subject: 'all' | 'biology' | 'chemistry' | 'physics'): void {
    this.activeSubject.set(subject);
  }

  public get filteredChapters(): NeetChapter[] {
    const s = this.activeSubject();
    if (s === 'all') return this.chapters;
    return this.chapters.filter((c) => c.subject === s);
  }

  // FAQ Accordion
  public toggleFaq(index: number): void {
    if (this.openFaqIndex() === index) {
      this.openFaqIndex.set(null);
    } else {
      this.openFaqIndex.set(index);
    }
  }

  // Guide Selection & Brochure Download
  public readonly selectedGuideKey = signal<'study-abroad' | 'neet-prep' | 'education-loan' | 'scholarship'>('neet-prep');
  public readonly hasSubmittedGuidePhone = signal<boolean>(false);

  public get currentGuide(): StudyMaterialGuide {
    return NEET_STUDY_MATERIAL_GUIDES[this.selectedGuideKey()] || NEET_STUDY_MATERIAL_GUIDES['neet-prep'];
  }

  public openGuideDownload(guideKey: 'study-abroad' | 'neet-prep' | 'education-loan' | 'scholarship'): void {
    this.selectedGuideKey.set(guideKey);
    const guide = this.currentGuide;

    // If user has already entered their number previously in this session/browser, download immediately
    if (this.hasSubmittedGuidePhone()) {
      this.triggerGuideDownload(guide);
      return;
    }

    this.openCallbackModal('guidebook');
  }

  // Modal Actions
  public openCallbackModal(mode: 'advisor' | 'masterclass' | 'guidebook' | 'demo' | 'plan' = 'advisor'): void {
    this.modalMode.set(mode);
    this.callbackModalOpen.set(true);
    this.callbackSubmitted.set(false);
    this.callbackError.set('');
    this.mobileNumber.set('');
  }

  public closeCallbackModal(): void {
    this.callbackModalOpen.set(false);
  }

  public onMobileInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    const sanitized = target.value.replace(/\D/g, '').slice(0, 10);
    this.mobileNumber.set(sanitized);
    target.value = sanitized;
    if (this.callbackError() && sanitized.length === 10) {
      this.callbackError.set('');
    }
  }

  public submitCallbackRequest(event: SubmitEvent): void {
    event.preventDefault();
    const mode = this.modalMode();
    if (mode === 'guidebook') {
      this.submitGuideDownload(event);
      return;
    }

    const cleaned = this.mobileNumber().trim().replace(/\D/g, '');
    if (!cleaned || cleaned.length < 10) {
      this.callbackError.set('Please enter a valid 10-digit mobile number');
      return;
    }

    const sourceMap: Record<'advisor' | 'masterclass' | 'demo' | 'plan', string> = {
      masterclass: 'neet-prep-masterclass',
      demo: 'neet-prep-demo',
      plan: 'neet-prep-plan',
      advisor: 'neet-prep-advisor',
    };
    const notesMap: Record<'advisor' | 'masterclass' | 'demo' | 'plan', string> = {
      masterclass: 'NEET Prep 2026 Masterclass Registration',
      demo: 'NEET Prep 2026 Free Demo Class Request',
      plan: 'NEET Prep 2026 Study Plan Request',
      advisor: 'NEET Prep Medical Advisor Callback',
    };
    const safeMode = mode === 'masterclass' || mode === 'demo' || mode === 'plan' ? mode : 'advisor';
    const source = sourceMap[safeMode];
    const notes = notesMap[safeMode];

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

  public submitGuideDownload(event: SubmitEvent): void {
    event.preventDefault();
    const cleaned = this.mobileNumber().trim().replace(/\D/g, '');
    if (!cleaned || cleaned.length < 10) {
      this.callbackError.set('Please enter a valid 10-digit mobile number');
      return;
    }

    this.callbackError.set('');
    this.hasSubmittedGuidePhone.set(true);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('mbbs_guide_phone', cleaned);
      } catch {}
    }

    const guide = this.currentGuide;

    // 1. Immediately trigger the download synchronously in the user click event thread
    // This guarantees modern browsers will not block the download popup
    this.triggerGuideDownload(guide);

    // 2. Submit lead in the background
    const notes = `NEET UG 2026 Guide-Book Download Request: ${guide.title} (${guide.filename})`;
    this.cseService.submitExpertLead(cleaned, '+91', 'neet-prep-guidebook', notes).subscribe({
      next: () => {},
      error: () => {},
    });
  }

  public triggerGuideDownload(guide?: StudyMaterialGuide): void {
    const targetGuide = guide || this.currentGuide;
    this.callbackModalOpen.set(false);
    this.callbackError.set('');
    const msg =
      targetGuide.id === 'neet-prep'
        ? 'Your NEET UG 2026 Preparation Guide is downloading.'
        : `Your ${targetGuide.title} Guide is downloading.`;
    this.toastMessage.set(msg);
    this.isToastVisible.set(true);

    if (typeof document !== 'undefined') {
      const link = document.createElement('a');
      link.href = targetGuide.pdfUrl;
      link.download = targetGuide.filename;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    setTimeout(() => {
      this.isToastVisible.set(false);
    }, 4500);
  }
}
