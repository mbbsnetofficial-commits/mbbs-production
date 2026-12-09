export interface GoStudyBankCard {
  id: string;
  name: string;
  shortName: string;
  question: string;
  benefits: string[];
  ctaText: string;
}

export interface GoStudyConsultant {
  name: string;
  image: string;
  p1: string;
  p2: string;
  tag1: string;
  tag2: string;
}

export interface StudyAbroadAdvisor {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly image: string;
  readonly whatsappUrl: string;
}

export interface LoanStep {
  stepNumber: string;
  title: string;
  subtitle: string;
  description: string;
  timeline: string;
}

export interface GoStudyFaq {
  question: string;
  answer: string;
}

export const GOSTUDY_BANK_CARDS: GoStudyBankCard[] = [
  {
    id: 'avanse_card',
    name: 'Avanse',
    shortName: 'Avanse',
    question: 'Benefits of choosing Avanse Education Loan through MBBS.net?',
    benefits: [
      'Complete loan processing in 4 to 10 working days',
      'Get Pre Approved loan approval up to ₹60 lakhs within 5 days',
      'Access funds with no collateral required',
      'Partial Simple Interest Rs. 2,000 to Rs. 5,000/month',
      'Loans are available even with CIBIL deviations',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'hdfc_card',
    name: 'Credila',
    shortName: 'Credila',
    question: 'Benefits of choosing Credila through MBBS.net?',
    benefits: [
      'Partial Simple Interest of Rs. 5,000 per month',
      'Collateral-Free Loan Up to Upto 60 Lakhs',
      'Loans are disbursed within 4 to 10 working days',
      'Eligible for tax claims under the Income Tax Act',
      'Secure loans even before admission',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'axis_card',
    name: 'Axis Bank',
    shortName: 'Axis',
    question: 'Benefits of choosing Axis education loan through MBBS.net?',
    benefits: [
      'Repayment options: moratorium for the course plus 1 year',
      'Secure up to ₹75 lakhs without any collaterals',
      'Interest rates begin at 9.99%, with competitive fees offered',
      'Loans are processed within 15 days',
      'Eligible for tax benefits under the Income Tax Act',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'bob_card',
    name: 'Bank of Baroda',
    shortName: 'Bank of Baroda',
    question: 'Benefits of choosing Bank of Baroda through MBBS.net?',
    benefits: [
      'Repayment period ranges from 10 to 15 years',
      'Offers up to ₹1.5 crore with collateral for students',
      'Interest rates start from BRLLR + 1.75%',
      'No processing fees for loans up to ₹7.50 lakhs',
      'Loans are processed and disbursed within 15 working days',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'icici_card',
    name: 'ICICI',
    shortName: 'ICICI',
    question: 'Benefits of choosing ICICI Education Loan through MBBS.net?',
    benefits: [
      'Repayment tenure ranges from 10 to 14 years',
      'Up to ₹3 crore without collateral for students',
      'No margin requirement for loans to students',
      'Easy and hassle-free digital process, with no branch visits required',
      'Tailored educational loan products',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'auxilo_card',
    name: 'Auxilo',
    shortName: 'Auxilo',
    question: 'Benefits of choosing Auxilo through MBBS.net?',
    benefits: [
      'Various repayment options to fit your financial situation',
      'Up to 100% financing available without collateral',
      'Benefit from competitive interest rates starting at 11.5%',
      'Fast loan processing and disbursal to ensure timely access',
      'Provides additional perks such as pre-visa disbursement',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'idfc_card',
    name: 'IDFC First',
    shortName: 'IDFC',
    question: 'Benefits of choosing IDFC Education Loan through MBBS.net?',
    benefits: [
      'Repayment tenure ranges from 10 to 14 years',
      'Up to 75 lakhs without collateral for category-based institutions',
      'Offers up to 100% of the Education Cost with collateral',
      'Easy and hassle-free digital process, with no branch visits required',
      'Provides education loans across most parts of India',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'incred_card',
    name: 'INCRED',
    shortName: 'INCRED',
    question: 'Benefits of choosing INCRED Education Loan through MBBS.net?',
    benefits: [
      'No Upper-Limit in the Loan Amount',
      'Best Interest Rates in the Market',
      'Minimal documentation for Collateral Loans',
      'Loan Processing on Priority basis',
      'Customized Loan Packages and Services',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'mpower_card',
    name: 'MPower',
    shortName: 'MPower',
    question: 'Benefits of choosing MPower Education Loan through MBBS.net?',
    benefits: [
      'Low interest-rate Loans with High Limit',
      '6-month post graduation grace period',
      'Completely Online and Hassle-free Process',
      'All your expenses covered under one roof',
      'No CIBIL Score criteria',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'prodigy_card',
    name: 'Prodigy',
    shortName: 'Prodigy',
    question: 'Benefits of choosing Prodigy Education Loan through MBBS.net?',
    benefits: [
      'Cheapest Interest Rate',
      'No Penalty for Early Payment',
      'Covers Entire Study Expenses',
      'No Marginal Cost',
      'Acceptance Document not needed for Collateral free Loans',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'sbi_card',
    name: 'SBI',
    shortName: 'SBI',
    question: 'Benefits of choosing SBI Education Loan through MBBS.net?',
    benefits: [
      'Repayment period ranges from 10 to 15 years',
      'Offers up to ₹1.5 crore with collateral for students',
      'Loans are disbursed within 30 working days',
      'SBI offers pre-admission sanction letters based on the student’s profile',
      'Loan sanction before i20/CAS/Visa',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'tata_card',
    name: 'Tata Capital',
    shortName: 'Tata Capital',
    question: 'Benefits of choosing Tata Capital Through MBBS.net?',
    benefits: [
      'Cover the rising costs of quality education',
      'Flexible, customized financing options are available',
      'Access specialized overseas study loan schemes',
      'Enjoy tax benefits on interest payments',
      'Benefit from Post-Study Moratorium Period',
    ],
    ctaText: 'Talk to an our expert',
  },
  {
    id: 'yes_card',
    name: 'Yes Bank',
    shortName: 'Yes Bank',
    question: 'Benefits of choosing Yes Bank through MBBS.net?',
    benefits: [
      'No Collateral Required for Loan Approval',
      'Flexible Repayment Options',
      '1-Minute In-Principle Loan Approval',
      'Quick Loan Disbursal for Immediate Needs',
      'Competitive interest rates',
    ],
    ctaText: 'Talk to an our expert',
  },
];

export const LOAN_PROCESS_STEPS: LoanStep[] = [
  {
    stepNumber: '01',
    title: 'Profile Assessment',
    subtitle: 'Academic & Financial Evaluation',
    description:
      'We evaluate your NEET score, university admission letter, destination country, and co-applicant financial standing to shortlist the top pre-approved lenders.',
    timeline: 'Day 1 • 30 Mins',
  },
  {
    stepNumber: '02',
    title: 'Lender & Rate Matching',
    subtitle: 'Competitive Interest Rate Discovery',
    description:
      'We compare 13+ partner banks and NBFCs simultaneously to secure the lowest interest rate and maximum non-collateral limit without multiple credit enquiries.',
    timeline: 'Day 2 • 24 Hours',
  },
  {
    stepNumber: '03',
    title: 'Pre-Visa Sanction Letter',
    subtitle: 'Official Financial Guarantee',
    description:
      'Get your official sanction letter delivered digitally in 3 to 5 business days, fulfilling the mandatory embassy visa proof of funds and tuition requirements.',
    timeline: 'Days 3 - 5 • Sanction Issued',
  },
  {
    stepNumber: '04',
    title: 'University Fee Disbursal',
    subtitle: 'Direct International Wire',
    description:
      'Funds are wired directly to your overseas medical university bank account for tuition fees, with maintenance and living allowances credited to your student account.',
    timeline: 'Day 7 • Wire Complete',
  },
];

export const STUDY_ABROAD_ADVISORS: readonly StudyAbroadAdvisor[] = [
  {
    id: 'sanjay',
    name: 'SANJAY',
    role: 'Senior Medical Admissions Advisor',
    image: '/images/counselors/advisor-sanjay-ai.jpg',
    whatsappUrl:
      'https://wa.me/917810028959?text=Hi%20MBBS.net,%20I%20would%20like%20to%20chat%20with%20SANJAY%20for%20study%20abroad%20guidance',
  },
  {
    id: 'ajay',
    name: 'AJAY',
    role: 'Overseas University Specialist',
    image: '/images/counselors/advisor-ajay-ai.jpg',
    whatsappUrl:
      'https://wa.me/917810028959?text=Hi%20MBBS.net,%20I%20would%20like%20to%20chat%20with%20AJAY%20for%20study%20abroad%20guidance',
  },
  {
    id: 'swethaa',
    name: 'SWETHAA',
    role: 'International Admissions Consultant',
    image: '/images/counselors/advisor-swethaa-ai.jpg',
    whatsappUrl:
      'https://wa.me/917810028959?text=Hi%20MBBS.net,%20I%20would%20like%20to%20chat%20with%20SWETHAA%20for%20study%20abroad%20guidance',
  },
];

export const GOSTUDY_CONSULTANTS: GoStudyConsultant[] = [
  {
    name: 'Ajith',
    image: '/assets/education-loan/consultants/ajith.png',
    p1: 'With 7 years of innovative expertise, Ajith is a trusted educational loan specialist offering expert financial support.',
    p2: 'His commitment to finding the best financial solutions makes him an invaluable resource.',
    tag1: 'Loan Specialist',
    tag2: 'Strategist',
  },
  {
    name: 'Bharath',
    image: '/assets/education-loan/consultants/bharath.png',
    p1: 'With 4 years of experience, Bharath specialises in securing essential approvals for educational loans.',
    p2: 'He provides tailored guidance to align your profile with your financial needs.',
    tag1: 'Approval Expert',
    tag2: 'Focused',
  },
  {
    name: 'Kamalanathan M',
    image: '/assets/education-loan/consultants/kamal.png',
    p1: 'With over 20 years of experience, Kamalanathan expertly guides students through securing educational loans.',
    p2: 'His unwavering dedication ensures top-notch support throughout the entire process.',
    tag1: 'Industry Pro',
    tag2: 'Experienced',
  },
  {
    name: 'Karthik SP',
    image: '/assets/education-loan/consultants/karthick.png',
    p1: 'With four years of student-focused experience, Karthick efficiently addresses and resolves educational loan queries.',
    p2: 'His expertise ensures you receive tailored solutions for securing your financial aid.',
    tag1: 'Loan guide',
    tag2: 'Problem Solver',
  },
  {
    name: 'Naveen Santhosh',
    image: '/assets/education-loan/consultants/santhosh.png',
    p1: 'With years of expertise in managing student loans, Naveen provides exceptional support with confidence and positivity.',
    p2: 'His remarkable assurance helps students navigate the loan process smoothly and successfully.',
    tag1: 'Expert handling',
    tag2: 'Reliable',
  },
];

export const GOSTUDY_FAQS: GoStudyFaq[] = [
  {
    question: 'What interest rates are applicable for educational loans?',
    answer:
      'Interest rates vary depending on the lender, loan type, and financial profile. We will help you understand the rates available and find the most favourable terms starting from 8.85% p.a.',
  },
  {
    question: 'How long does it take to get an educational loan approved?',
    answer:
      'The approval time varies based on the lender and documentation completeness. With our pre-vetted banking relationships, in-principle sanction letters are issued within 3 to 7 working days.',
  },
  {
    question: 'What are the eligibility criteria for an educational loan?',
    answer:
      'Eligibility typically depends on factors such as the MBBS course, recognized medical university, academic track record, NEET qualification, and financial standing of the co-signer.',
  },
  {
    question: 'What documents are required to apply for an educational loan?',
    answer:
      'Commonly required documents include university offer letter, fee structure, academic marksheets, KYC identification proof, co-applicant income statements, and ITR records.',
  },
  {
    question: 'What is the loan repayment process and tenure?',
    answer:
      'Repayment tenures range from 7 to 15 years. Typically, repayments begin after a moratorium period (course duration plus 6 to 12 months grace period), allowing students to graduate before full EMI starts.',
  },
];

export const MEDIA_LOGOS = [
  { name: 'Times Now', src: '/assets/education-loan/media/times-now-black.png' },
  { name: 'CNBC', src: '/assets/education-loan/media/cnbc-black.png' },
  { name: 'Economic Times', src: '/assets/education-loan/media/economic-times-black.png' },
  { name: 'Outlook', src: '/assets/education-loan/media/outlook-black.png' },
  { name: 'Republic', src: '/assets/education-loan/media/republic-black.png' },
  { name: 'The Hindu', src: '/assets/education-loan/media/the-hindu-black.png' },
];

export const UNIVERSITY_LOGOS_ROW1 = [
  '3is.webp',
  'Aivancity.webp',
  'American-College-Dublin.webp',
  'Athlone-Institute-of-Technology.webp',
  'Atlantic-Technological-University.webp',
  'audencia.webp',
  'BHMS-Switzerland.webp',
];

export const UNIVERSITY_LOGOS_ROW2 = [
  'Brescia-University-College.webp',
  'Burgundy-School-of-Business.webp',
  'CCT-College-Dublin.webp',
  'CY-Tech.webp',
  'Coventry-University.webp',
  'DBS.webp',
  'DCU.webp',
];

export const UNIVERSITY_LOGOS_ROW3 = [
  'Dorset-College.webp',
  'Dundalk-Institute-of-Technology.webp',
  'EAE.webp',
  'EDC.webp',
  'EM-Normandie.webp',
  'epita.webp',
  'galway.webp',
];

export const UNIVERSITY_LOGOS_ROW4 = [
  'griffith.webp',
  'Heriot-Watt-University.webp',
  'Lancaster-University.webp',
  'limerick.webp',
  'maynooth.webp',
  'UCC.webp',
  'UCd.webp',
];
