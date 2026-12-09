import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CseService } from '../../../../shared/services/cse.service';

export interface UcatSubtest {
  id: string;
  code: string;
  title: string;
  questions: number;
  durationMinutes: number;
  timePerQuestion: string;
  scoreRange: string;
  overview: string;
  keySkills: string[];
  sampleQuestionType: string;
  expertTip: string;
}

export interface UcatFaq {
  question: string;
  answer: string;
}

export interface UcatCurriculumTab {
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
  subtestId: string;
}

export interface UcatModule {
  name: string;
  subtest: 'vr' | 'dm' | 'qr' | 'ar' | 'sjt';
  subtestName: string;
  questions: number;
  timeAllocated: string;
  isHighYield: boolean;
}

export interface StudyMaterialGuide {
  id: string;
  title: string;
  pdfUrl: string;
  filename: string;
}

export const UCAT_STUDY_MATERIAL_GUIDES: Record<string, StudyMaterialGuide> = {
  'study-abroad': {
    id: 'study-abroad',
    title: 'Study Abroad',
    pdfUrl: '/documents/MBBS_NET_Study_Medicine_Abroad_Guide.pdf',
    filename: 'MBBS_NET_Study_Medicine_Abroad_Guide.pdf',
  },
  'ucat-prep': {
    id: 'ucat-prep',
    title: 'UCAT Prep',
    pdfUrl: '/documents/MBBS_NET_UCAT_Prep_Guide.pdf',
    filename: 'MBBS_NET_UCAT_Prep_Guide.pdf',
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

export interface UcatSuccessStory {
  id: string;
  name: string;
  score: string;
  college: string;
  quote: string;
  img: string;
}

@Component({
  selector: 'app-ucat-prep',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './ucat-prep.html',
  styleUrl: './ucat-prep.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UcatPrepComponent {
  private readonly cseService = inject(CseService);

  // Hero Slider
  public readonly activeHeroSlide = signal<number>(0);

  // Curriculum Tabs
  public readonly activeCurriculumTab = signal<number>(0);
  public readonly selectedSubtestId = signal<string>('vr');

  // Pricing Plans
  public readonly activePlanIndex = signal<number>(1);

  // Module Filter (for blueprint grid)
  public readonly activeSubject = signal<'all' | 'vr' | 'dm' | 'qr' | 'ar' | 'sjt'>('all');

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

  // 5 Subtests (Exact matching interface for test compatibility)
  public readonly subtests: UcatSubtest[] = [
    {
      id: 'vr',
      code: 'VR',
      title: 'Verbal Reasoning',
      questions: 44,
      durationMinutes: 21,
      timePerQuestion: '~28 seconds',
      scoreRange: '300 – 900',
      overview:
        'Assesses ability to critically read and extract relevant information from complex texts. Questions consist of 11 passages followed by 4 questions each.',
      keySkills: [
        'Speed reading and scanning for keywords',
        'Distinguishing between True, False, and Cannot Tell',
        'Evaluating logical validity without external assumptions',
        'Critical inference in dense academic literature',
      ],
      sampleQuestionType: 'Passage Comprehension & True / False / Cannot Tell',
      expertTip:
        'Never read the entire passage slowly first. Read the question stem first, scan for anchor keywords, then locate the evidence sentence.',
    },
    {
      id: 'dm',
      code: 'DM',
      title: 'Decision Making',
      questions: 29,
      durationMinutes: 31,
      timePerQuestion: '~64 seconds',
      scoreRange: '300 – 900',
      overview:
        'Tests problem-solving, logical deductions, statistical inferences, and evaluating complex arguments using text, charts, and Venn diagrams.',
      keySkills: [
        'Evaluating categorical syllogisms and deductions',
        'Interpreting Euler & Venn diagrams with 3+ overlapping sets',
        'Recognizing logical fallacies and strongest arguments',
        'Basic probability and statistical risk assessment',
      ],
      sampleQuestionType: 'Syllogisms, Logic Puzzles, and Argument Evaluation',
      expertTip:
        'Use the whiteboard for logic puzzles. For syllogisms, translate “some”, “all”, and “none” into precise mathematical set relations.',
    },
    {
      id: 'qr',
      code: 'QR',
      title: 'Quantitative Reasoning',
      questions: 36,
      durationMinutes: 25,
      timePerQuestion: '~41 seconds',
      scoreRange: '300 – 900',
      overview:
        'Evaluates mathematical problem-solving under strict time limits. Questions involve tables, charts, currency conversions, ratios, and percentages.',
      keySkills: [
        'Percentage increase/decrease and compound interest',
        'Unit conversions and rate/time/distance calculations',
        'Rapid data extraction from multi-column tables',
        'Fluency with on-screen calculator and numpad shortcuts',
      ],
      sampleQuestionType: 'Financial Tables, Geometric Geometry, Rates & Percentages',
      expertTip:
        'Do not use the calculator for every calculation. Master mental estimation to eliminate 2–3 options immediately.',
    },
    {
      id: 'ar',
      code: 'AR',
      title: 'Abstract Reasoning',
      questions: 50,
      durationMinutes: 12,
      timePerQuestion: '~14 seconds',
      scoreRange: '300 – 900',
      overview:
        'Tests pattern recognition and shape relationship analysis under severe time pressure. Classify test shapes into Set A, Set B, or Neither.',
      keySkills: [
        'SCANS mnemonic: Shape, Color, Arrangement, Number, Symmetry',
        'Recognizing primary vs secondary conditional rules',
        'Handling rotations, reflections, and clockwise progressions',
        'Fast guessing strategy for tricky sets without wasting time',
      ],
      sampleQuestionType: 'Set A / Set B / Neither Classification & Shape Series',
      expertTip:
        'Give yourself maximum 45 seconds to identify the rule for a set. If stuck, make an educated guess, flag it, and move on immediately.',
    },
    {
      id: 'sjt',
      code: 'SJT',
      title: 'Situational Judgement',
      questions: 69,
      durationMinutes: 26,
      timePerQuestion: '~22 seconds',
      scoreRange: 'Bands 1 – 4',
      overview:
        'Measures behavioral ethics, empathy, professional communication, and adherence to medical professional codes (General Medical Council guidelines).',
      keySkills: [
        'GMC Good Medical Practice core ethical principles',
        'Patient safety and confidentiality hierarchies',
        'Appropriate professional escalation (when to involve seniors)',
        'Distinguishing “Very Appropriate” vs “Appropriate, but not ideal”',
      ],
      sampleQuestionType: 'Medical & Clinical Workplace Scenarios',
      expertTip:
        'Patient safety always overrides peer relationships. If a colleague is impaired or dishonest, immediate confidential reporting is required.',
    },
  ];

  // 5 Dynamic Curriculum Tabs
  public readonly curriculumTabs: UcatCurriculumTab[] = [
    {
      id: 'vr',
      tabLabel: 'Verbal Reasoning',
      badge: '44 QUESTIONS · 21 MINUTES · 11 PASSAGES',
      heading: 'Verbal Reasoning: Speed Reading & Critical Fact Extraction',
      subheading: 'How Will You Benefit in Verbal Reasoning?',
      videoThumb: '/assets/gostudy/ielts-thumbnail.jpeg',
      videoTitle: 'UCAT Verbal Reasoning Keyword Scanning & T/F/CT Mastery',
      bullets: [
        'Speed scanning techniques to extract passage evidence in < 28 seconds',
        'Flawless distinction between True, False, and Cannot Tell options',
        'Eliminate extraneous real-world assumptions to match GMC logic',
        'Weekly 1-on-1 strategy clinics with top UK medical school alumni',
      ],
      promoText: 'Master Verbal Reasoning passages under intense 28-second question pacing!',
      ctaText: 'Book a FREE Demo',
      subtestId: 'vr',
    },
    {
      id: 'dm',
      tabLabel: 'Decision Making',
      badge: '29 QUESTIONS · 31 MINUTES · SYLLOGISMS & LOGIC',
      heading: 'Decision Making: Categorical Syllogisms & Venn Logic',
      subheading: 'How Will You Benefit in Decision Making?',
      videoThumb: '/images/pillar-speed.jpg',
      videoTitle: 'UCAT Decision Making Euler Diagrams & Deductions',
      bullets: [
        'Euler and Venn diagrams for multi-set categorical syllogisms',
        'Probability matrix shortcuts and statistical risk assessment',
        'Systematic elimination of flawed arguments and assumption traps',
        'Whiteboard pacing drills: solve complex logic puzzles in < 60s',
      ],
      promoText: 'Achieve 750+ in Decision Making with diagrammatic logic frameworks!',
      ctaText: 'Book Decision Making Demo',
      subtestId: 'dm',
    },
    {
      id: 'qr',
      tabLabel: 'Quantitative Reasoning',
      badge: '36 QUESTIONS · 25 MINUTES · MATH & DATA',
      heading: 'Quantitative Reasoning: Data Interpretation & Mental Math',
      subheading: 'How Will You Benefit in Quantitative Reasoning?',
      videoThumb: '/images/pillar-risk.jpg',
      videoTitle: 'UCAT On-Screen Calculator Shortcuts & Mental Math',
      bullets: [
        'Numpad shortcuts (Alt+C) for lightning-fast on-screen calculator use',
        'Mental estimation frameworks to eliminate 2-3 distractor options instantly',
        'Multi-step percentage changes, currency conversions, and ratio formulas',
        'Targeted practice on high-density medical and financial data tables',
      ],
      promoText: 'Turn Quantitative Reasoning into your highest subtest score!',
      ctaText: 'Book Quantitative Demo',
      subtestId: 'qr',
    },
    {
      id: 'ar',
      tabLabel: 'Abstract Reasoning',
      badge: '50 QUESTIONS · 12 MINUTES · PATTERN RECOGNITION',
      heading: 'Abstract Reasoning: Rapid SCANS Pattern Recognition',
      subheading: 'How Will You Benefit in Abstract Reasoning?',
      videoThumb: '/images/pillar-global.jpg',
      videoTitle: 'UCAT Abstract Reasoning SCANS Rule Identification',
      bullets: [
        'SCANS system: Shape, Color, Arrangement, Number, Symmetry decoded',
        'Set A, Set B, or Neither identification in under 14 seconds per shape',
        'Recognize secondary conditional rules and clockwise shape rotations',
        'Smart flagging tactics: maximize correct answers without getting stuck',
      ],
      promoText: 'Conquer the 14-second clock with algorithmic pattern identification!',
      ctaText: 'Book Abstract Demo',
      subtestId: 'ar',
    },
    {
      id: 'sjt',
      tabLabel: 'Situational Judgement',
      badge: '69 QUESTIONS · 26 MINUTES · GMC ETHICS',
      heading: 'Situational Judgement: Medical Ethics & Band 1 Calibrated',
      subheading: 'How Will You Benefit in Situational Judgement?',
      videoThumb: '/images/pillar-biology.jpg',
      videoTitle: 'UCAT SJT GMC Medical Ethics & Workplace Scenarios',
      bullets: [
        'GMC Good Medical Practice core ethical principles and Duty of Candour',
        'Clear frameworks for hierarchy of patient safety vs peer loyalty',
        'Master the subtle boundary between "Very Appropriate" and "Appropriate"',
        'Band 1 benchmarked reviews led by GMC-registered NHS doctors',
      ],
      promoText: 'Guarantee Band 1 or Band 2 for top UK medical school eligibility!',
      ctaText: 'Book SJT Demo',
      subtestId: 'sjt',
    },
  ];

  public readonly activeCurriculumContent = computed(() => {
    return this.curriculumTabs[this.activeCurriculumTab()] || this.curriculumTabs[0];
  });

  public get currentSubtest(): UcatSubtest {
    return this.subtests.find((s) => s.id === this.selectedSubtestId()) || this.subtests[0];
  }

  public selectSubtest(id: string): void {
    this.selectedSubtestId.set(id);
    const tabIdx = this.curriculumTabs.findIndex((t) => t.subtestId === id);
    if (tabIdx !== -1) {
      this.activeCurriculumTab.set(tabIdx);
    }
  }

  public setCurriculumTab(index: number): void {
    this.activeCurriculumTab.set(index);
    const tab = this.curriculumTabs[index];
    if (tab) {
      this.selectedSubtestId.set(tab.subtestId);
      this.activeSubject.set(tab.subtestId as any);
    }
  }

  // UCAT High-Yield Blueprint Modules
  public readonly modules: UcatModule[] = [
    // Verbal Reasoning
    { name: 'Critical Reading & Inference', subtest: 'vr', subtestName: 'Verbal Reasoning', questions: 16, timeAllocated: '28 sec / Q', isHighYield: true },
    { name: 'True / False / Cannot Tell Logic', subtest: 'vr', subtestName: 'Verbal Reasoning', questions: 20, timeAllocated: '25 sec / Q', isHighYield: true },
    { name: 'Author Voice & Hypothesis Stems', subtest: 'vr', subtestName: 'Verbal Reasoning', questions: 8, timeAllocated: '30 sec / Q', isHighYield: false },

    // Decision Making
    { name: 'Categorical Syllogisms', subtest: 'dm', subtestName: 'Decision Making', questions: 8, timeAllocated: '65 sec / Q', isHighYield: true },
    { name: 'Evaluating Strongest Arguments', subtest: 'dm', subtestName: 'Decision Making', questions: 6, timeAllocated: '55 sec / Q', isHighYield: true },
    { name: 'Euler & 3-Set Venn Diagrams', subtest: 'dm', subtestName: 'Decision Making', questions: 6, timeAllocated: '60 sec / Q', isHighYield: true },
    { name: 'Probability & Statistical Deduction', subtest: 'dm', subtestName: 'Decision Making', questions: 5, timeAllocated: '70 sec / Q', isHighYield: false },
    { name: 'Logic Puzzles & Truth Mappings', subtest: 'dm', subtestName: 'Decision Making', questions: 4, timeAllocated: '75 sec / Q', isHighYield: false },

    // Quantitative Reasoning
    { name: 'Multi-Step Percentage Calculations', subtest: 'qr', subtestName: 'Quantitative', questions: 12, timeAllocated: '40 sec / Q', isHighYield: true },
    { name: 'Complex Financial & Rate Tables', subtest: 'qr', subtestName: 'Quantitative', questions: 10, timeAllocated: '42 sec / Q', isHighYield: true },
    { name: 'Geometry & Volume Scaling', subtest: 'qr', subtestName: 'Quantitative', questions: 8, timeAllocated: '38 sec / Q', isHighYield: false },
    { name: 'Currency Conversion & Ratio Shifts', subtest: 'qr', subtestName: 'Quantitative', questions: 6, timeAllocated: '40 sec / Q', isHighYield: false },

    // Abstract Reasoning
    { name: 'Set A / Set B Shape Matrices', subtest: 'ar', subtestName: 'Abstract', questions: 25, timeAllocated: '14 sec / Q', isHighYield: true },
    { name: 'Conditional Rules & Color Shading', subtest: 'ar', subtestName: 'Abstract', questions: 15, timeAllocated: '13 sec / Q', isHighYield: true },
    { name: 'Shape Sequences & Analogies', subtest: 'ar', subtestName: 'Abstract', questions: 10, timeAllocated: '15 sec / Q', isHighYield: false },

    // Situational Judgement
    { name: 'GMC Duty of Candour & Patient Safety', subtest: 'sjt', subtestName: 'SJT', questions: 25, timeAllocated: '22 sec / Q', isHighYield: true },
    { name: 'Professional Escalation & Teamwork', subtest: 'sjt', subtestName: 'SJT', questions: 22, timeAllocated: '20 sec / Q', isHighYield: true },
    { name: 'Confidentiality & Informed Consent', subtest: 'sjt', subtestName: 'SJT', questions: 22, timeAllocated: '23 sec / Q', isHighYield: true },
  ];

  public setSubject(subject: 'all' | 'vr' | 'dm' | 'qr' | 'ar' | 'sjt'): void {
    this.activeSubject.set(subject);
  }

  public get filteredModules(): UcatModule[] {
    const s = this.activeSubject();
    if (s === 'all') return this.modules;
    return this.modules.filter((m) => m.subtest === s);
  }

  public readonly stories: UcatSuccessStory[] = [
    {
      id: 'student_1',
      name: 'Aditya Sen',
      score: 'Score: 3120 · Band 1',
      college: 'Imperial College London School of Medicine',
      quote:
        'MBBS.net completely transformed my UCAT preparation. The timing strategies for Abstract and Verbal Reasoning gave me the confidence to score in the 99th percentile. The mentors are UK medical students who know exactly what interview panels look for!',
      img: '/assets/gostudy/mathews-jomy.jpg',
    },
    {
      id: 'student_2',
      name: 'Miraal Choudhary',
      score: 'Score: 2980 · Band 1',
      college: 'King’s College London Medicine (MBBS)',
      quote:
        'The Decision Making syllogisms and GMC Situational Judgement drills were exceptional. Getting Band 1 was crucial for my King’s application, and the 1-on-1 mentor sessions made all the difference in my mock test scores.',
      img: '/assets/gostudy/chandraleka-viswanaath-santhamani.jpg',
    },
    {
      id: 'student_3',
      name: 'Kavya Ramanathan',
      score: 'Score: 2940 · Band 2',
      college: 'University of Edinburgh Medical School',
      quote:
        'I started out struggling to finish Verbal passages in time. MBBS.net taught me the keyword scanning and answer elimination technique, saving 5 minutes across the section. Highly recommended for international applicants!',
      img: '/assets/gostudy/abhishek-pawar.jpg',
    },
    {
      id: 'student_4',
      name: 'Arjun Nambiar',
      score: 'Score: 2910 · Band 1',
      college: 'Monash University Faculty of Medicine, Nursing and Health Sciences',
      quote:
        'For Australian medical schools requiring UCAT ANZ, achieving a top decile is essential. MBBS.net provided 20+ computer-based mocks replicating the exact Pearson VUE interface and keyboard shortcuts.',
      img: '/assets/gostudy/anand-mathew.jpg',
    },
  ];

  public readonly activeStoryIndex = signal<number>(0);
  public readonly activeStory = computed(() => {
    return this.stories[this.activeStoryIndex()] || this.stories[0];
  });
  public setStory(index: number): void {
    this.activeStoryIndex.set(index);
  }

  // 5 Canonical UCAT FAQs (Required for ucat-prep.spec.ts)
  public readonly faqs: UcatFaq[] = [
    {
      question: 'Can Indian and international students take the UCAT in India?',
      answer:
        'Yes. Pearson VUE administers the computer-based UCAT test at authorized test centers in major Indian cities, including New Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata, Ahmedabad, and Pune. Testing runs between July and September each year.',
    },
    {
      question: 'Which UK and Australian universities require UCAT?',
      answer:
        'Over 35 top UK medical schools (including Oxford, Cambridge, Imperial College London, King’s College London, Edinburgh, Manchester, and Bristol) and prestigious Australian universities (Monash, University of Queensland, Adelaide, UNSW, Western Australia) require the UCAT for undergraduate medicine entry.',
    },
    {
      question: 'What is considered a competitive UCAT score?',
      answer:
        'A total cognitive score above 2850 (averaging 710+ per section) puts you in the top 10th percentile (Decile 9), opening doors to the most competitive medical schools. In Situational Judgement, Band 1 or Band 2 is essential for UK university consideration.',
    },
    {
      question: 'How does UCAT differ from NEET UG?',
      answer:
        'While NEET UG tests rote curriculum knowledge in high school Physics, Chemistry, and Biology, the UCAT tests cognitive aptitude, rapid reasoning, critical text analysis, and medical ethics without any scientific syllabus.',
    },
    {
      question: 'When should I start preparing for the UCAT?',
      answer:
        'Most successful candidates spend 6 to 8 weeks of dedicated daily preparation (approx. 80–120 hours total), focusing heavily on timed micro-mocks, question banks, and learning official keyboard shortcuts.',
    },
  ];

  // FAQ Category Navigation (mbbs.net pattern)
  public readonly activeFaqCategory = signal<'ucat' | 'services' | 'countries' | 'student-life'>('ucat');

  public readonly categoryFaqsMap: Record<string, UcatFaq[]> = {
    'services': [
      {
        question: 'How does MBBS.NET handle UK & Australia medical admissions?',
        answer: 'We provide full UCAS application assistance, personal statement review, UCAT preparation, verified academic transcripts submission, and Multiple Mini Interview (MMI) preparation with NHS doctors.',
      },
      {
        question: 'Does MBBS.NET charge any consultancy or agent fees?',
        answer: 'No. Profile evaluation, university shortlisting, and counseling are 100% free. Tuition fees are paid directly to the university official bank account with zero donation and no hidden agent commissions.',
      },
      {
        question: 'Do you provide assistance with securing education loans for UK/Australia?',
        answer: 'Yes. We assist with education loans through leading nationalized banks (including SBI and Canara Bank) and foreign education loan NBFCs, issuing university bonafide certificates for loan sanction.',
      },
      {
        question: 'Is an in-person visit required to complete the admission?',
        answer: 'No. The complete process—from document submission to university offer letters and visa delivery—can be completed 100% online through our portal. In-person consultations are also available at our regional centers.',
      },
      {
        question: 'Are all partner universities GMC and WHO compliant?',
        answer: 'Yes. Every partner university is listed in WDOMS and complies with General Medical Council (GMC) and World Health Organization standards for global medical registration.',
      },
    ],
    'countries': [
      {
        question: 'Which are the top destinations requiring UCAT scores?',
        answer: 'The United Kingdom (over 35 medical schools) and Australia & New Zealand (over 12 medical programs) strictly require UCAT scores for undergraduate medical entry.',
      },
      {
        question: 'What is the total budget needed for studying medicine in the UK or Australia?',
        answer: 'Annual international tuition ranges from £35,000 to £48,000 in the UK and AUD 65,000 to AUD 85,000 in Australia. Living expenses average £12,000 to £15,000 per year.',
      },
      {
        question: 'Is the medium of instruction 100% in English?',
        answer: 'Yes. All lectures, lab practicals, hospital clinical rotations, and examinations are conducted 100% in English in both the UK and Australia.',
      },
      {
        question: 'Can international graduates practice medicine in the UK after MBBS?',
        answer: 'Yes. UK medical graduates enter the UK Foundation Programme (FY1 and FY2) with full GMC registration, receiving competitive NHS salary compensation during training.',
      },
      {
        question: 'Can I use UCAT scores for Australian universities as well?',
        answer: 'Yes. The UCAT UK score is accepted interchangeably by Australian medical universities (UCAT ANZ consortium) for international applicants applying through direct international portals.',
      },
    ],
    'student-life': [
      {
        question: 'What is campus life like for international medical students in the UK?',
        answer: 'UK medical schools feature collegiate campus accommodations, active Indian societies, NHS hospital clinical postings from Year 1, and dedicated international student welfare offices.',
      },
      {
        question: 'How does MBBS.NET assist students during travel and arrival?',
        answer: 'We assist with UK Student Visa (CAS issuance), biometrics, airport transfers, campus accommodation booking, NHS health surcharge registration, and setting up UK bank accounts.',
      },
      {
        question: 'Are part-time work rights allowed during medical studies?',
        answer: 'Yes. International students in the UK on a student visa can work up to 20 hours per week during term time and full-time during university vacation periods.',
      },
      {
        question: 'Is MMI interview preparation included in the UCAT program?',
        answer: 'Yes. Our intensive mentorship tracks include simulated Multiple Mini Interview (MMI) circuit stations covering medical ethics, communication, empathy, and data analysis.',
      },
      {
        question: 'What support is provided in case of medical emergencies abroad?',
        answer: 'All international students in the UK pay the Immigration Health Surcharge (IHS), granting free access to the UK National Health Service (NHS), GP visits, and emergency hospital care.',
      },
    ],
  };

  public get currentDisplayFaqs(): UcatFaq[] {
    const cat = this.activeFaqCategory();
    if (cat === 'ucat') return this.faqs;
    return this.categoryFaqsMap[cat] || this.faqs;
  }

  public selectFaqCategory(category: 'ucat' | 'services' | 'countries' | 'student-life'): void {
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

  // Toast Control
  public closeToast(): void {
    this.isToastVisible.set(false);
  }

  // Pricing Plan Navigation
  public setPlan(index: number): void {
    this.activePlanIndex.set(index);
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
  public readonly selectedGuideKey = signal<'study-abroad' | 'ucat-prep' | 'education-loan' | 'scholarship'>('ucat-prep');
  public readonly hasSubmittedGuidePhone = signal<boolean>(false);

  public get currentGuide(): StudyMaterialGuide {
    return UCAT_STUDY_MATERIAL_GUIDES[this.selectedGuideKey()] || UCAT_STUDY_MATERIAL_GUIDES['ucat-prep'];
  }

  public openGuideDownload(guideKey: 'study-abroad' | 'ucat-prep' | 'education-loan' | 'scholarship'): void {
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
      masterclass: 'ucat-prep-masterclass',
      demo: 'ucat-prep-demo',
      plan: 'ucat-prep-plan',
      advisor: 'ucat-prep-advisor',
    };
    const notesMap: Record<'advisor' | 'masterclass' | 'demo' | 'plan', string> = {
      masterclass: 'UCAT Prep 2026 Masterclass Registration',
      demo: 'UCAT Prep 2026 Free Demo Class Request',
      plan: 'UCAT Prep 2026 Study Plan Request',
      advisor: 'UCAT Prep Medical Advisor Callback',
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
    const notes = `UCAT 2026 Guide-Book Download Request: ${guide.title} (${guide.filename})`;
    this.cseService.submitExpertLead(cleaned, '+91', 'ucat-prep-guidebook', notes).subscribe({
      next: () => {},
      error: () => {},
    });
  }

  public triggerGuideDownload(guide?: StudyMaterialGuide): void {
    const targetGuide = guide || this.currentGuide;
    this.callbackModalOpen.set(false);
    this.callbackError.set('');
    this.mobileNumber.set('');
    this.toastMessage.set(`Your ${targetGuide.title} Guide is downloading.`);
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
