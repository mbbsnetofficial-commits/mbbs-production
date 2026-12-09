export type FaqCategory = 'services' | 'countries' | 'student-life';

export interface FaqCategoryTab {
  id: FaqCategory;
  label: string;
}

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

export const FAQ_CATEGORIES: readonly FaqCategoryTab[] = [
  { id: 'services', label: 'Our Services' },
  { id: 'countries', label: 'Countries' },
  { id: 'student-life', label: 'Student Life' },
];

export const FAQ_ITEMS: readonly FaqItem[] = [
  // ==========================================
  // TAB 1: OUR SERVICES
  // ==========================================
  {
    id: 'services-1',
    category: 'services',
    question: 'How does MBBS.NET handle the MBBS admission process?',
    answer:
      'We manage your entire admission in 5 clear steps: eligibility check, university shortlisting, document apostille & translation, official university admission letter, and visa stamping with escorted airport departure.',
  },
  {
    id: 'services-2',
    category: 'services',
    question: 'Does MBBS.NET charge any consultancy or agent fees?',
    answer:
      'No. Profile evaluation, university shortlisting, and counseling are 100% free. Tuition fees are paid directly to the university official bank account with zero donation and no hidden agent commissions.',
  },
  {
    id: 'services-3',
    category: 'services',
    question: 'Do you provide assistance with securing education loans?',
    answer:
      'Yes. We assist with education loans through leading nationalized banks (including SBI and Canara Bank) and the Vidya Lakshmi portal, issuing official university bonafide certificates for pre-visa loan sanction.',
  },
  {
    id: 'services-4',
    category: 'services',
    question: 'Is an in-person visit required to complete the admission?',
    answer:
      'No. The complete process—from document submission to university offer letters and visa delivery—can be completed 100% online through our portal. In-person consultations are also available at our regional centers.',
  },
  {
    id: 'services-5',
    category: 'services',
    question: 'Are all partner universities NMC and WHO compliant?',
    answer:
      'Yes. Every partner university is listed in WDOMS and complies with NMC FMGL 2021 regulations: a 54-month medical course, 12-month clinical internship, 100% English medium, and host-country practice rights.',
  },

  // ==========================================
  // TAB 2: COUNTRIES
  // ==========================================
  {
    id: 'countries-1',
    category: 'countries',
    question: 'Which are the top countries for studying MBBS abroad?',
    answer:
      'Georgia, Russia, Uzbekistan, Kazakhstan, and Romania are the most preferred destinations, offering 100% English-medium programs, high safety rankings, affordable government tuition, and large Indian student communities.',
  },
  {
    id: 'countries-2',
    category: 'countries',
    question: 'What is the total budget needed for a 6-year MBBS abroad?',
    answer:
      'Total 6-year tuition packages range from ₹15 Lakhs to ₹36 Lakhs depending on the country. Living expenses (hostel accommodation, Indian food, and medical insurance) typically average ₹1.5L to ₹2.5L per year.',
  },
  {
    id: 'countries-3',
    category: 'countries',
    question: 'Is the medium of instruction 100% in English?',
    answer:
      'Yes. All lectures, lab practicals, textbooks, and exams are conducted 100% in English. Universities teach conversational local language as a supplementary subject solely for hospital patient interaction during clinical years.',
  },
  {
    id: 'countries-4',
    category: 'countries',
    question: 'Is NEET qualification mandatory, and what is its validity?',
    answer:
      'Yes. Qualifying NEET-UG is strictly mandatory as per NMC guidelines to study medicine abroad. Your NEET-UG qualification remains officially valid for 3 consecutive academic years from the result declaration date.',
  },
  {
    id: 'countries-5',
    category: 'countries',
    question: 'Will the foreign MBBS degree allow me to practice in the host country?',
    answer:
      'Yes. In strict compliance with NMC FMGL 2021 Regulation 4(d), our partner universities award an MD/MBBS degree that grants full legal eligibility to register and practice medicine in the host country.',
  },

  // ==========================================
  // TAB 3: STUDENT LIFE
  // ==========================================
  {
    id: 'student-life-1',
    category: 'student-life',
    question: 'Are Indian food and campus hostels available?',
    answer:
      'Yes. Universities provide secure campus hostels with Wi-Fi and central heating, along with dedicated on-campus Indian messes serving fresh North and South Indian vegetarian and non-vegetarian meals daily.',
  },
  {
    id: 'student-life-2',
    category: 'student-life',
    question: 'How does MBBS.NET assist students during travel and arrival?',
    answer:
      'We arrange escorted batch flights from major Indian airports with an MBBS.NET representative. On arrival, our local team handles airport pickup, university hostel check-in, local SIM cards, and biometric residence permits.',
  },
  {
    id: 'student-life-3',
    category: 'student-life',
    question: 'How safe are overseas campuses for Indian students?',
    answer:
      'Campuses maintain 24/7 CCTV surveillance, biometric hostel entry, resident wardens, and zero-tolerance anti-ragging policies. Local Indian student associations and Indian embassy helplines provide continuous support.',
  },
  {
    id: 'student-life-4',
    category: 'student-life',
    question: 'Is coaching for India NExT and USMLE provided?',
    answer:
      'Yes. Partner universities integrate NExT (FMGE) and USMLE coaching into the curriculum from Year 2 onwards, supported by top Indian clinical question banks and faculty-led mock tests.',
  },
  {
    id: 'student-life-5',
    category: 'student-life',
    question: 'What support is provided in case of a medical emergency?',
    answer:
      'All students receive comprehensive international health insurance covering outpatient care and hospitalization. On-campus medical clinics and 24/7 MBBS.NET local student coordinators provide immediate assistance.',
  },
];
