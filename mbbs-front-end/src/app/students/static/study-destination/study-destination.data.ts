import {
  SHEET_MEDICAL_PROGRAMS,
  SheetMedicalProgram,
} from '../../../shared/data/sheet-medical-universities.data';
import {
  UK_BRANCHES,
  UK_CONSULTANTS,
  UK_FAQS,
  UK_HIGHLIGHTS,
  UK_LIVING_COSTS,
  UK_PROGRAMS,
  UK_UNIVERSITIES,
  UkBranch,
  UkConsultant,
  UkFaqItem,
  UkLivingCostItem,
  UkProgram,
  UkUniversity,
} from '../study-in-uk/study-in-uk.data';

export interface DestinationPageData {
  readonly name: string;
  readonly slug: string;
  readonly flag: string;
  readonly heroLightBg?: string;
  readonly heroPrimaryColor?: string;
  readonly heroBorderColor?: string;
  readonly heroCardBg?: string;
  readonly accreditationBody: string;
  readonly entranceExam: string;
  readonly heroTitle: string;
  readonly heroP1: string;
  readonly heroP2: string;
  readonly heroP3: string;
  readonly heroP4: string;
  readonly panoramicImg: string;
  readonly panoramicText: string;
  readonly highlights: readonly string[];
  readonly dreamTitle: string;
  readonly dreamSubtext: string;
  readonly programsTitle: string;
  readonly programsIntro: string;
  readonly programs: readonly UkProgram[];
  readonly universitiesTitle: string;
  readonly universitiesIntro: string;
  readonly universities: readonly UkUniversity[];
  readonly midBannerPitch: string;
  readonly midBannerProof: string;
  readonly livingCostsIntro: string;
  readonly livingCostsColHeader: string;
  readonly livingCosts: readonly UkLivingCostItem[];
  readonly faqs: readonly UkFaqItem[];
}

export { UK_BRANCHES as DESTINATION_BRANCHES, UK_CONSULTANTS as DESTINATION_CONSULTANTS };

function formatTuition(fee: string, currency: string, durationMonths: number): string {
  if (!fee || fee === 'NA' || fee === 'TBC') return 'Fee on Request';
  const val = parseInt(fee, 10);
  if (isNaN(val)) return fee;
  const years = durationMonths ? Math.round(durationMonths / 12) : 5;
  const perYear = Math.round(val / years);
  const sym =
    currency === 'GBP'
      ? '£'
      : currency === 'EUR'
      ? '€'
      : currency === 'USD'
      ? '$'
      : currency === 'AUD'
      ? 'A$'
      : currency === 'NZD'
      ? 'NZ$'
      : currency === 'MYR'
      ? 'RM '
      : currency === 'PLN'
      ? 'PLN '
      : currency === 'RON'
      ? 'RON '
      : currency === 'CZK'
      ? 'CZK '
      : currency + ' ';
  return `${sym}${perYear.toLocaleString('en-US')} / yr (Total: ${sym}${val.toLocaleString('en-US')})`;
}

export function buildProgramsForCountry(countryName: string): UkProgram[] {
  if (countryName.toLowerCase() === 'uk' || countryName.toLowerCase() === 'united kingdom') {
    return UK_PROGRAMS;
  }
  const matches = SHEET_MEDICAL_PROGRAMS.filter(
    (p) => p.country.toLowerCase() === countryName.toLowerCase()
  );
  if (matches.length === 0) {
    if (countryName.toLowerCase() === 'caribbean') {
      return [
        {
          title: "St. George's University School of Medicine (Grenada) - Doctor of Medicine (MD)",
          category: 'md',
          duration: '4-5 Years',
          intakes: 'January / May / August',
          feeGbp: '$36,000 / yr (Total: $180,000)',
          feeInr: '₹30 L / year',
          requirement: '12th PCB 75%+ / Bachelors in Life Sciences | NEET Qualified',
          description:
            'Leading international medical school with CAAM-HP accreditation and USMLE-focused clinical curriculum. Over 1,000 US residency matches annually with clinical rotations in top US and UK hospitals.',
          highlights: [
            'CAAM-HP & WFME Recognized',
            'Clinical Rotations in US & UK Teaching Hospitals',
            'Over 90% US Residency Match Rate',
            'Rolling Intakes in Jan, May & August',
          ],
        },
        {
          title: 'American University of Antigua (AUA) College of Medicine - Doctor of Medicine (MD)',
          category: 'md',
          duration: '4 Years',
          intakes: 'February / August',
          feeGbp: '$29,500 / yr (Total: $118,000)',
          feeInr: '₹24.5 L / year',
          requirement: '12th PCB 70%+ / Bachelor of Science | NEET Qualified',
          description:
            'CAAM-HP and New York State Education Department recognized MD curriculum featuring modern simulation centers and integrated USMLE preparation with US teaching hospital clerkships.',
          highlights: [
            'USMLE Step 1 Integrated Coaching',
            'US Teaching Hospital Rotations',
            'NMC & WHO Recognized',
            'Merit Scholarships Available',
          ],
        },
      ];
    }
    return [];
  }
  return matches.map((p) => {
    const isMd =
      p.courseName.toLowerCase().includes('md') ||
      p.courseName.toLowerCase().includes('doctor') ||
      p.courseName.toLowerCase().includes('graduate') ||
      p.courseName.toLowerCase().includes('master');
    const years = Math.round(p.durationMonths / 12) || 5;
    const feeStr = formatTuition(p.fees, p.currency, p.durationMonths);
    return {
      title: `${p.university} - ${p.courseName}`,
      category: isMd ? 'md' : 'mbbs',
      duration: `${years} Years (${p.durationMonths} Months)`,
      intakes: p.intake && p.intake !== 'NA' ? p.intake : 'September / February',
      feeGbp: feeStr,
      feeInr: 'Affordable International Tuition',
      requirement:
        p.grade12 && p.grade12 !== 'NA'
          ? p.grade12
          : '12th Standard PCB 70%+ | NEET Qualified',
      description: `Globally recognized medical program accredited by ${p.accreditation}. Features extensive bedside clinical rotations, modern clinical simulation laboratories, and direct eligibility for international medical licensing.`,
      highlights: [
        `${p.accreditation} Accredited`,
        `${years}-Year Comprehensive Clinical Training`,
        p.englishWaiver === 'Y'
          ? 'English Language Waiver Available'
          : 'English Medium Instruction',
        'Direct Eligibility for NMC, WHO & Global Licensing',
      ],
    };
  });
}

export function buildUniversitiesForCountry(countryName: string): UkUniversity[] {
  if (countryName.toLowerCase() === 'uk' || countryName.toLowerCase() === 'united kingdom') {
    return UK_UNIVERSITIES;
  }
  const matches = SHEET_MEDICAL_PROGRAMS.filter(
    (p) => p.country.toLowerCase() === countryName.toLowerCase()
  );
  if (matches.length === 0) {
    if (countryName.toLowerCase() === 'caribbean') {
      return [
        {
          name: "St. George's University School of Medicine",
          logo: '/images/mbbs-logo.png',
          city: 'Grenada, Caribbean',
          worldRank: 'CAAM-HP & WFME Recognized',
          medicalRank: 'Accreditation: CAAM-HP',
          popularCourse: 'Doctor of Medicine (MD)',
          tuitionFeeRange: '$36,000 / yr (Total: $180,000)',
          ucatNeet: 'Exam: NEET / MCAT Optional | 12th: 75% PCB',
          ieltsScore: 'IELTS 7.0 / TOEFL 90 | Waiver: Y',
        },
        {
          name: 'American University of Antigua (AUA)',
          logo: '/images/mbbs-logo.png',
          city: 'Antigua, Caribbean',
          worldRank: 'CAAM-HP & NYSED Recognized',
          medicalRank: 'Accreditation: CAAM-HP',
          popularCourse: 'Doctor of Medicine (MD)',
          tuitionFeeRange: '$29,500 / yr (Total: $118,000)',
          ucatNeet: 'Exam: NEET Qualified | 12th: 70% PCB',
          ieltsScore: 'English Medium Instruction',
        },
      ];
    }
    return [];
  }
  const seen = new Set<string>();
  const list: UkUniversity[] = [];
  for (const p of matches) {
    const key = `${p.university}_${p.courseName}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      name: p.university,
      logo: p.logo || '/images/mbbs-logo.png',
      city: p.country,
      worldRank: `${p.accreditation} & WHO Recognized`,
      medicalRank: `Accreditation: ${p.accreditation}`,
      popularCourse: p.courseName,
      tuitionFeeRange: formatTuition(p.fees, p.currency, p.durationMonths),
      ucatNeet:
        p.grade12 && p.grade12 !== 'NA'
          ? `12th: ${p.grade12} | Exam: ${p.exam}`
          : `Exam: ${p.exam} | NEET Required for Indian Students`,
      ieltsScore:
        p.englishExam && p.englishExam !== 'NA'
          ? `${p.englishExam} | Waiver: ${p.englishWaiver}`
          : 'English Medium Instruction',
    });
  }
  return list;
}


export const DESTINATION_PAGES_DATA: Record<string, DestinationPageData> = {
  'australia': {
    name: "Australia",
    slug: "australia",
    flag: "\ud83c\udde6\ud83c\uddfa",
    accreditationBody: "AMC (Australian Medical Council), WFME & WHO",
    entranceExam: "UCAT ANZ / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Australia?",
    heroP1: "Studying medicine in Australia offers world-class clinical training, internationally acclaimed degrees (MBBS and Doctor of Medicine - MD), and access to 7 of the world's top 100 medical universities.",
    heroP2: "Australia's medical curriculum integrates cutting-edge clinical simulations, bedside hospital rotations, and problem-based learning across major metropolitan healthcare networks. Medical degrees are accredited by the Australian Medical Council (AMC) and recognized by the NMC and WHO.",
    heroP3: "International medical graduates in Australia benefit from high graduate starting salaries (A$80,000 to A$95,000+ for intern medical officers), extensive postgraduate specialty training opportunities, and up to 4 to 5 years of Post-Study Work (PSW) rights in regional cities.",
    heroP4: "With part-time work rights permitted up to 48 hours per fortnight during semesters and unlimited hours during breaks, generous university merit scholarships, and direct pathways to AMC registration and Permanent Residency (PR), Australia is a premier destination for ambitious medical students.",
    panoramicImg: "/banner-destination/australia.png",
    panoramicText: "Australia offers a world-renowned blend of academic distinction, advanced clinical research, and an exceptional outdoor lifestyle. Australian medical faculties deliver integrated biomedical sciences and clinical immersion in premier public teaching hospital networks. International students benefit from supportive multicultural campuses, modern anatomical dissection suites, and structured pathways into junior doctor internship training.",
    highlights: ["7 of the world's top 100 medical universities located across Australia", "AMC (Australian Medical Council) & WHO recognized medical degrees (MBBS / BMed / MD)", "Direct eligibility for Medical Board of Australia registration and NMC India approval", "High graduate doctor starting salaries (A$80,000\u2013A$95,000+ for intern physicians)", "Up to 4 to 5 years Post-Study Work (PSW) rights with regional study incentives", "Modern clinical simulation centres and bedside hospital immersion from early years", "Part-time work permitted up to 48 hours per fortnight during academic terms", "Substantial university merit scholarships and tuition grants up to A$10,000\u2013A$20,000", "Direct pathways to Permanent Residency (PR) via Healthcare Skilled Migration streams", "Globally transferable qualifications recognized in the UK (GMC), USA (USMLE), and Canada"],
    dreamTitle: "Everything you need for your Australia Dream",
    dreamSubtext: "Download free Australia medical admissions guides curated by our senior expert doctors and counselors.",
    programsTitle: "Top MBBS & MD Programs to Study in Australia",
    programsIntro: "MBBS.net specializes in premier Australian medical admissions. Explore AMC-accredited undergraduate primary medical qualifications (MBBS, BMedSci / MD) and postgraduate Doctor of Medicine (MD) programs across Australia's leading Go8 and partner medical faculties. Every featured institution complies with Australian Medical Council standards and qualifies graduates for global licensing.",
    programs: buildProgramsForCountry("Australia"),
    universitiesTitle: "Top Medical Universities to Study Medicine in Australia",
    universitiesIntro: "Australia is home to world-renowned medical faculties recognized globally by AMC, NMC, WHO, and ECFMG. Explore verified Australian university medical programs below, complete with 12th board requirements, entrance tests, and international tuition fees.",
    universities: buildUniversitiesForCountry("Australia"),
    midBannerPitch: "Top AMC-Accredited Australian Medical Schools are your priority? It's ours too! Get 100% free expert guidance for UCAT ANZ coaching, university applications, G8 medical admissions, and Australian Student Visa (Subclass 500).",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living expenses in Australia vary based on the city and accommodation style. Outside Sydney and Melbourne, regional university towns offer significantly lower accommodation and transport costs. Student concession travel cards and part-time earnings (minimum wage A$23.23/hour) help students comfortably manage day-to-day expenses.",
    livingCostsColHeader: "Regional Australia / Outer Metro (AUD)",
    livingCosts: [{"category": "Student Accommodation (University Halls / Shared Flat)", "londonGbp": "A$1,200 \u2013 A$1,800", "outerLondonGbp": "A$800 \u2013 A$1,300", "inrEstimate": "\u20b944,000 \u2013 \u20b972,000 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "A$400 \u2013 A$600", "outerLondonGbp": "A$320 \u2013 A$480", "inrEstimate": "\u20b918,000 \u2013 \u20b927,000 / mo"}, {"category": "Local Public Transport (Student Concession Opal / Myki)", "londonGbp": "A$140 \u2013 A$200", "outerLondonGbp": "A$90 \u2013 A$150", "inrEstimate": "\u20b95,000 \u2013 \u20b98,500 / mo"}, {"category": "Utilities, Electricity, Heating & High-Speed Mobile Data", "londonGbp": "A$160 \u2013 A$250", "outerLondonGbp": "A$120 \u2013 A$190", "inrEstimate": "\u20b96,800 \u2013 \u20b910,800 / mo"}, {"category": "Books, Clinical Scrubs, Stethoscope & Supplies", "londonGbp": "A$80 \u2013 A$150", "outerLondonGbp": "A$60 \u2013 A$110", "inrEstimate": "\u20b93,400 \u2013 \u20b96,200 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "A$180 \u2013 A$300", "outerLondonGbp": "A$120 \u2013 A$220", "inrEstimate": "\u20b96,800 \u2013 \u20b912,500 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "A$2,160 \u2013 A$3,300", "outerLondonGbp": "A$1,510 \u2013 A$2,450", "inrEstimate": "\u20b984,000 \u2013 \u20b91,37,000 / mo"}, {"category": "Official Australian Student Visa Financial Capacity Proof", "londonGbp": "A$29,710 / year", "outerLondonGbp": "A$29,710 / year", "inrEstimate": "\u20b916.5 Lakhs / yr (Dept of Home Affairs)"}],
    faqs: [{"question": "Can Indian students study MBBS in Australia with NEET qualification?", "answer": "Yes! Qualifying NEET is mandatory for Indian citizens intending to practice medicine in India upon completion under NMC guidelines. Australian universities assess your 12th PCB marks (typically 85%\u201390%+ for CBSE/ICSE), UCAT ANZ score, and medical interview performance, while NEET qualification secures your NMC compliance in India."}, {"question": "Is UCAT ANZ mandatory for admission to Australian medical schools?", "answer": "For undergraduate-entry medical programs in Australia, the University Clinical Aptitude Test (UCAT ANZ) is required by most top universities, including Curtin University, Monash, and Newcastle. Our specialized MBBS.net test prep mentors coach students specifically on UCAT ANZ subtests to achieve competitive percentiles."}, {"question": "What is the duration of medical programs in Australia?", "answer": "Australia offers two primary pathways: Undergraduate Entry (5 to 6 years Bachelor of Medical Studies / Doctor of Medicine BMed/MD or MBBS) straight after 12th standard, and Graduate Entry (4-year Doctor of Medicine MD) for students who have completed an undergraduate degree in biomedical sciences."}, {"question": "Can international medical graduates practice in Australia after graduation?", "answer": "Yes! Graduates of AMC-accredited Australian medical degrees are eligible for provisional registration with the Medical Board of Australia and progress directly into paid intern doctor positions (PGY1) in Australian state public health systems with starting salaries of A$80,000\u2013A$95,000+."}, {"question": "What are the Post-Study Work (PSW) visa rights in Australia for medical graduates?", "answer": "Medical and healthcare graduates in Australia receive 4 to 5 years of Post-Study Work rights (Subclass 485 Temporary Graduate Visa), especially when studying in designated regional cities. Australia also prioritizes medical doctors on its Skilled Occupation and Permanent Residency lists."}, {"question": "How does MBBS.NET assist students targeting medical admissions in Australia?", "answer": "MBBS.NET provides complete 360-degree support: medical university profiling, UCAT ANZ coaching, SOP and personal statement refinement, MMI interview training, non-collateral education loan sanctions, Australian Student Visa Subclass 500 filing, and pre-departure clinical orientation."}],
  },
  'austria': {
    name: "Austria",
    slug: "austria",
    flag: "\ud83c\udde6\ud83c\uddf9",
    accreditationBody: "AQ Austria, European Union & WHO Recognized",
    entranceExam: "University Entrance Exam / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Austria?",
    heroP1: "Austria is one of Europe's most prestigious centres of medical excellence, home to historic faculties that pioneered modern clinical pathology, psychoanalysis, and surgical innovation.",
    heroP2: "With English-medium medical degrees accredited under the European Union Directive 2005/36/EC, students receive an EU-recognized primary medical qualification with automatic mobility across all 27 EU member states, the UK, and global healthcare bodies.",
    heroP3: "Austria offers outstanding clinical hospital rotations in Vienna, Krems, and St. P\u00f6lten, state-of-the-art diagnostic anatomy laboratories, and an unmatched quality of life. Vienna consistently ranks #1 in the world on the Mercer Quality of Living index.",
    heroP4: "Graduates earn globally recognized European medical qualifications that qualify directly for GMC (UK) registration, USMLE (USA), and NMC India licensing, backed by cost-effective living expenses and generous European student travel subsidies.",
    panoramicImg: "/banner-destination/austria.png",
    panoramicText: "Austria blends centuries of classical European culture with world-leading medical innovation. International medical students train in modern university teaching hospitals, benefit from small clinical group teaching (1:8 staff-to-student ratio), and enjoy the highest standards of safety, public transit, and alpine nature in Central Europe.",
    highlights: ["Full European Union (EU/EEA) recognition under EU Directive 2005/36/EC", "Accredited by AQ Austria and listed in the World Directory of Medical Schools (WDOMS)", "English-medium Bachelor of Medical Science + Master of Human Medicine pathways", "Vienna ranked #1 most liveable city in the world with superior safety and healthcare", "Extensive bedside clinical rotations at University Hospital Tulln, St. P\u00f6lten & Krems", "Direct eligibility to sit for USMLE (USA), PLAB/UKMLA (UK), and NMC NExT (India)", "Generous student discounts on Austrian public transit, dining, and cultural venues", "Central European location with seamless rail connectivity to Germany, Italy, and Switzerland", "Part-time student employment permitted up to 20 hours per week under Austrian student regulations", "Direct progression to European medical residency and specialist clinical doctor training"],
    dreamTitle: "Everything you need for your Austria Dream",
    dreamSubtext: "Download free Austrian medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Austria",
    programsIntro: "Explore AQ Austria accredited medical programs taught in English. Featuring consecutive Bachelor of Medical Science and Master of Human Medicine degrees with comprehensive clinical hospital placements and direct European licensure.",
    programs: buildProgramsForCountry("Austria"),
    universitiesTitle: "Top Medical Universities in Austria",
    universitiesIntro: "Explore verified Austrian medical faculties with European Union accreditation, state-of-the-art simulation centres, and international English medicine curriculum.",
    universities: buildUniversitiesForCountry("Austria"),
    midBannerPitch: "Top European-Accredited Austrian Medical Schools are your priority? It's ours too! Get 100% free guidance for Austrian university admissions, entrance prep, visa documentation, and clinical placements.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Austria is highly cost-effective compared to Western European nations like the UK or Switzerland. OeAD student residences provide subsidized accommodation, while Vienna's annual student transit pass costs just \u20ac1 per day.",
    livingCostsColHeader: "Austrian University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (OeAD Dormitory / Studio Apartment)", "londonGbp": "\u20ac450 \u2013 \u20ac750", "outerLondonGbp": "\u20ac350 \u2013 \u20ac580", "inrEstimate": "\u20b931,500 \u2013 \u20b952,000 / mo"}, {"category": "Food, Groceries & University Mensa Dining", "londonGbp": "\u20ac280 \u2013 \u20ac400", "outerLondonGbp": "\u20ac220 \u2013 \u20ac320", "inrEstimate": "\u20b919,800 \u2013 \u20b928,800 / mo"}, {"category": "Semester Public Transport (Wiener Linien Student Pass)", "londonGbp": "\u20ac30 \u2013 \u20ac50", "outerLondonGbp": "\u20ac20 \u2013 \u20ac40", "inrEstimate": "\u20b91,800 \u2013 \u20b93,600 / mo"}, {"category": "Utilities, Heating, Electricity & Mobile Internet", "londonGbp": "\u20ac70 \u2013 \u20ac110", "outerLondonGbp": "\u20ac50 \u2013 \u20ac80", "inrEstimate": "\u20b94,500 \u2013 \u20b97,200 / mo"}, {"category": "Books, Clinical Scrubs & Medical Equipment", "londonGbp": "\u20ac40 \u2013 \u20ac80", "outerLondonGbp": "\u20ac30 \u2013 \u20ac60", "inrEstimate": "\u20b92,700 \u2013 \u20b95,400 / mo"}, {"category": "Leisure, Alpine Sports & Personal Expenses", "londonGbp": "\u20ac120 \u2013 \u20ac220", "outerLondonGbp": "\u20ac80 \u2013 \u20ac150", "inrEstimate": "\u20b97,200 \u2013 \u20b913,500 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac990 \u2013 \u20ac1,610", "outerLondonGbp": "\u20ac750 \u2013 \u20ac1,230", "inrEstimate": "\u20b967,500 \u2013 \u20b91,10,000 / mo"}, {"category": "Official Austrian Student Residence Permit Proof", "londonGbp": "\u20ac12,500 / year", "outerLondonGbp": "\u20ac12,500 / year", "inrEstimate": "\u20b911.2 Lakhs / yr (Held in Austrian bank)"}],
    faqs: [{"question": "Are Austrian medical degrees taught in English?", "answer": "Yes! Premier institutions like Karl Landsteiner University of Health Sciences and Danube Private University offer consecutive English-language programs in Human Medicine that fully comply with European Union directives and qualify graduates for European medical practice."}, {"question": "Is NEET mandatory for Indian students studying medicine in Austria?", "answer": "Yes. Qualifying NEET is mandatory under National Medical Commission regulations for Indian citizens wishing to practice in India upon graduation. Austrian medical faculties assess your 12th standard PCB merit and interview performance, while NEET ensures full NMC eligibility."}, {"question": "Can Austrian medical graduates practice across the European Union?", "answer": "Yes! Austria is a member of the European Union, meaning medical degrees issued by recognized Austrian faculties fall under EU Directive 2005/36/EC for automatic mutual recognition across all 27 EU member states, including Germany, France, and Ireland."}, {"question": "Can international graduates practice in the UK or USA after Austria?", "answer": "Yes. Because Austrian universities are listed in the World Directory of Medical Schools (WDOMS) and accredited by AQ Austria, graduates are eligible to take the USMLE for residency in the United States and the GMC UKMLA / PLAB for practice in the United Kingdom."}, {"question": "What is the cost of living for international students in Austria?", "answer": "Austria offers very reasonable living expenses for a high-income European country. Most students spend between \u20ac750 and \u20ac1,100 per month, covering subsidized OeAD university dorms, groceries, and local transport."}, {"question": "How does MBBS.NET assist students with Austrian medical admissions?", "answer": "MBBS.NET manages university profiling, application dossier certification, German language introductory orientation, entrance test guidance, Austrian student residence permit filing, and accommodation coordination."}],
  },
  'bulgaria': {
    name: "Bulgaria",
    slug: "bulgaria",
    flag: "\ud83c\udde7\ud83c\uddec",
    accreditationBody: "NEAA (Bulgaria), WDOMS, WHO & NMC Recognized",
    entranceExam: "University Entrance Test (Bio/Chem) / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Bulgaria?",
    heroP1: "Bulgaria has emerged as one of Europe's most popular destinations for medical education, offering 6-year English-medium Doctor of Medicine (MD) degrees at highly affordable European tuition fees.",
    heroP2: "Bulgarian medical universities are fully accredited by the National Evaluation and Accreditation Agency (NEAA), recognized by the European Union, and listed in the World Directory of Medical Schools (WDOMS). Degrees comply with EU Directive 2005/36/EC.",
    heroP3: "Students gain hands-on clinical experience in large university teaching hospitals in cities like Pleven, Plovdiv, Sofia, and Varna, treating high volumes of diverse medical and surgical cases.",
    heroP4: "With annual tuition starting from \u20ac7,500 to \u20ac10,000 and living costs under \u20ac500 per month, Bulgaria provides an exceptional European medical degree with direct pathways to UK (GMC), US (USMLE), and India (NMC) licensing.",
    panoramicImg: "/banner-destination/bulgaria.png",
    panoramicText: "Bulgaria offers a welcoming European lifestyle, rich Balkan history, and modern medical simulation facilities. International students study in 100% English medium cohorts, benefit from cadaveric anatomy dissection, and enjoy safe, affordable student communities across Plovdiv, Pleven, and Sofia.",
    highlights: ["Affordable European medical tuition starting from \u20ac7,500 to \u20ac10,000 per annum", "100% English-medium 6-year Doctor of Medicine (MD / Master in Medicine) curriculum", "Full European Union recognition under EU Directive 2005/36/EC across all 27 EU nations", "Accredited by NEAA, recognized by WHO, and listed in WDOMS and NMC directories", "Very economical living costs (\u20ac400\u2013\u20ac600/month) with subsidized university hostels", "Hands-on clinical training and cadaveric dissection in major regional teaching hospitals", "Direct eligibility for GMC registration (UKMLA/PLAB), USMLE (USA), and NExT (India)", "Safe, student-friendly cities with vibrant international student communities from 50+ nations", "Straightforward admission process based on 12th PCB marks and basic science entrance test", "Direct progression to European medical residency without additional conversion exams"],
    dreamTitle: "Everything you need for your Bulgaria Dream",
    dreamSubtext: "Download free Bulgarian medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Bulgaria",
    programsIntro: "Explore NEAA-accredited 6-year English Doctor of Medicine (MD) programs across Dr. Assen Zlatarov University, Medical University of Pleven, Plovdiv, and Sofia. Offering comprehensive clinical rotations and direct European licensure.",
    programs: buildProgramsForCountry("Bulgaria"),
    universitiesTitle: "Top Medical Universities in Bulgaria",
    universitiesIntro: "Explore verified Bulgarian medical faculties with modern simulation centres, extensive hospital bed capacities, and affordable European tuition fees.",
    universities: buildUniversitiesForCountry("Bulgaria"),
    midBannerPitch: "Top European-Accredited Bulgarian Medical Schools are your priority? It's ours too! Get 100% free guidance for university applications, entrance prep, visa documentation, and clinical placements.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Bulgaria is one of the most affordable countries in the European Union. University student hostels cost as little as \u20ac100 to \u20ac180 per month, and daily dining, transport, and utilities are exceptionally economical.",
    livingCostsColHeader: "Bulgarian University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (University Hostel / Private Studio)", "londonGbp": "\u20ac220 \u2013 \u20ac380", "outerLondonGbp": "\u20ac140 \u2013 \u20ac250", "inrEstimate": "\u20b912,600 \u2013 \u20b922,500 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "\u20ac180 \u2013 \u20ac280", "outerLondonGbp": "\u20ac130 \u2013 \u20ac210", "inrEstimate": "\u20b911,700 \u2013 \u20b918,900 / mo"}, {"category": "Local Public Transport (Student Monthly Transit Pass)", "londonGbp": "\u20ac18 \u2013 \u20ac30", "outerLondonGbp": "\u20ac12 \u2013 \u20ac22", "inrEstimate": "\u20b91,100 \u2013 \u20b92,000 / mo"}, {"category": "Utilities, Heating, Electricity & Fast Fiber Internet", "londonGbp": "\u20ac50 \u2013 \u20ac80", "outerLondonGbp": "\u20ac35 \u2013 \u20ac60", "inrEstimate": "\u20b93,100 \u2013 \u20b95,400 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "\u20ac30 \u2013 \u20ac60", "outerLondonGbp": "\u20ac20 \u2013 \u20ac40", "inrEstimate": "\u20b91,800 \u2013 \u20b93,600 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "\u20ac70 \u2013 \u20ac140", "outerLondonGbp": "\u20ac50 \u2013 \u20ac90", "inrEstimate": "\u20b94,500 \u2013 \u20b98,100 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac568 \u2013 \u20ac970", "outerLondonGbp": "\u20ac387 \u2013 \u20ac672", "inrEstimate": "\u20b934,800 \u2013 \u20b960,000 / mo"}, {"category": "Official Bulgarian Student Visa Financial Capacity Proof", "londonGbp": "\u20ac5,000 / year", "outerLondonGbp": "\u20ac5,000 / year", "inrEstimate": "\u20b94.5 Lakhs / yr (Bulgarian Bank Proof)"}],
    faqs: [{"question": "Is the medical degree in Bulgaria recognized in the UK and Europe?", "answer": "Yes! Bulgaria is a full member state of the European Union. Medical qualifications granted by Bulgarian medical universities fall under European Directive 2005/36/EC, ensuring mutual recognition across all 27 EU countries and eligibility for General Medical Council (GMC) registration in the UK."}, {"question": "Is NEET required for Indian students to study MBBS in Bulgaria?", "answer": "Yes, Indian students must qualify NEET in order to practice in India upon graduation, pursuant to the National Medical Commission (NMC) Foreign Medical Graduate regulations. Bulgarian universities base admissions on 12th PCB marks and entrance exams."}, {"question": "What is the medium of instruction for medicine in Bulgaria?", "answer": "The entire 6-year Doctor of Medicine program is taught in 100% English. Students also learn conversational Bulgarian in their first two years to effectively interact with local patients during bedside clinical rounds in years 3 through 6."}, {"question": "What is the total duration of the medical course in Bulgaria?", "answer": "The medical program lasts 6 years (12 semesters), comprising 2 years of pre-clinical biomedical sciences, 3 years of clinical hospital training, and a final 1-year clinical rotation (state internship) covering surgery, internal medicine, paediatrics, and obstetrics/gynaecology."}, {"question": "What is the living expense for an Indian student in Bulgaria?", "answer": "Bulgaria is among the most economical destinations in Europe. Students comfortably live on \u20ac350 to \u20ac550 per month, which includes university accommodation, meals, transport, and utilities."}, {"question": "How does MBBS.NET help with Bulgarian medical university admissions?", "answer": "MBBS.NET provides complete legalization and apostille of educational documents, submission to Bulgarian Ministry of Education, entrance test preparation in Biology and Chemistry, Bulgarian Student Visa Type D assistance, and on-arrival airport pickup and hostel allocation."}],
  },
  'caribbean': {
    name: "Caribbean",
    slug: "caribbean",
    flag: "\ud83c\udfdd\ufe0f",
    accreditationBody: "CAAM-HP, ACCM, ECFMG & WHO Recognized",
    entranceExam: "NEET / MCAT Optional",
    heroTitle: "Why Study Medicine & Higher Education in the Caribbean?",
    heroP1: "The Caribbean is the world's most proven fast-track gateway to practicing medicine in the United States, Canada, and the United Kingdom, educating over 20% of all practicing physicians in the US healthcare system.",
    heroP2: "Top Caribbean medical schools like St. George's University (SGU) and American University of Antigua (AUA) feature modern USMLE-integrated curricula, CAAM-HP accreditation, and 2 years of clinical clerkships in ACGME-accredited US and UK teaching hospitals.",
    heroP3: "Caribbean medical universities boast exceptional US residency match rates (over 90% first-time match into internal medicine, paediatrics, surgery, and family medicine), supported by small cohorts and intensive USMLE Step 1 and Step 2 CK coaching.",
    heroP4: "With rolling intakes in January, May, and August, flexible entrance criteria without MCAT mandates for international students, and generous merit scholarships, the Caribbean is an outstanding path for doctors focused on American residency.",
    panoramicImg: "/banner-destination/caribbean.png",
    panoramicText: "The Caribbean provides modern state-of-the-art medical campuses surrounded by tranquil island settings conducive to intensive medical study. Students complete 2 years of basic medical sciences before transitioning directly into clinical clerkships across premier teaching hospitals in New York, Florida, California, and the UK NHS.",
    highlights: ["Over 90% first-time US and Canadian residency match rate for clinical graduates", "Accredited by CAAM-HP and recognized by ECFMG, WFME, WHO, and NMC India", "2 years of basic sciences followed by 2 years of clinical clerkships in US & UK hospitals", "Direct alignment with USMLE Step 1 and Step 2 CK clinical board examinations", "Rolling intakes three times per year (January, May, and August) for maximum flexibility", "MCAT optional for international and Indian students; admission based on 12th/BSc merit", "Over 20,000 alumni actively practicing medicine across the United States and Canada", "Generous international merit scholarships and tuition grants up to $20,000\u2013$50,000", "Modern anatomical dissection suites, high-fidelity patient simulation labs, and US faculty", "Global mobility with practice eligibility across the USA, Canada, UK, and India"],
    dreamTitle: "Everything you need for your Caribbean Dream",
    dreamSubtext: "Download free Caribbean USMLE pathway guides curated by our senior American medical admissions advisors.",
    programsTitle: "Top Doctor of Medicine (MD) Programs in the Caribbean",
    programsIntro: "Explore CAAM-HP accredited Doctor of Medicine (MD) programs designed specifically for USMLE excellence and US hospital clinical rotations. Featuring 4-year and 5-year MD tracks with direct ACGME hospital affiliations.",
    programs: buildProgramsForCountry("Caribbean"),
    universitiesTitle: "Top Medical Universities in the Caribbean",
    universitiesIntro: "Explore premier Caribbean medical faculties with proven track records of US residency placements and world-class island campuses.",
    universities: buildUniversitiesForCountry("Caribbean"),
    midBannerPitch: "Top USMLE-Aligned Caribbean Medical Schools are your priority? It's ours too! Get 100% free guidance for SGU & AUA admissions, US hospital rotations, and USMLE preparation.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living costs in the Caribbean vary by island. Universities provide safe on-campus residences with modern amenities, round-the-clock security, university shuttle buses, and high-speed internet.",
    livingCostsColHeader: "Caribbean Campus Communities (USD)",
    livingCosts: [{"category": "Student Accommodation (On-Campus Residence / Partner Apartments)", "londonGbp": "$850 \u2013 $1,400", "outerLondonGbp": "$600 \u2013 $950", "inrEstimate": "$700 / mo (\u20b958,000)"}, {"category": "Food, Groceries & Campus Meal Plans", "londonGbp": "$350 \u2013 $550", "outerLondonGbp": "$280 \u2013 $420", "inrEstimate": "$350 / mo (\u20b929,000)"}, {"category": "Local Transport / University Shuttle Bus Service", "londonGbp": "$60 \u2013 $120", "outerLondonGbp": "$40 \u2013 $80", "inrEstimate": "$60 / mo (\u20b95,000)"}, {"category": "Utilities, Air Conditioning, Water & Fiber Wi-Fi", "londonGbp": "$120 \u2013 $220", "outerLondonGbp": "$90 \u2013 $150", "inrEstimate": "$120 / mo (\u20b910,000)"}, {"category": "Books, First Aid USMLE Materials & Clinical Scrubs", "londonGbp": "$80 \u2013 $150", "outerLondonGbp": "$50 \u2013 $100", "inrEstimate": "$75 / mo (\u20b96,200)"}, {"category": "Leisure, Fitness, Beach Sports & Personal Expenses", "londonGbp": "$150 \u2013 $250", "outerLondonGbp": "$100 \u2013 $180", "inrEstimate": "$135 / mo (\u20b911,200)"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "$1,610 \u2013 $2,690", "outerLondonGbp": "$1,160 \u2013 $1,880", "inrEstimate": "$1,440 / mo (\u20b91,20,000)"}, {"category": "Official Student Immigration Financial Maintenance Proof", "londonGbp": "$15,000 / year", "outerLondonGbp": "$15,000 / year", "inrEstimate": "\u20b912.5 Lakhs / yr (Bank Balance)"}],
    faqs: [{"question": "How do Caribbean medical schools provide a pathway to practice in the USA?", "answer": "Accredited Caribbean institutions provide a 4-year or 5-year Doctor of Medicine (MD) program structured after the US model: 2 years of basic medical sciences on island, followed by 2 years of clinical clerkships in ACGME-accredited teaching hospitals across the United States. Students sit for USMLE Step 1 and Step 2 CK and participate in the National Resident Matching Program (NRMP)."}, {"question": "Is NEET mandatory for Indian students studying in the Caribbean?", "answer": "Yes. Qualifying NEET is mandatory under the National Medical Commission (NMC) regulations for Indian passport holders who plan to return or obtain eligibility in India. The universities also use NEET scores as an indicator of academic aptitude."}, {"question": "What is the accreditation status of Caribbean medical universities?", "answer": "Top Caribbean medical faculties are accredited by the Caribbean Accreditation Authority for Education in Medicine and other Health Professions (CAAM-HP) and the Accreditation Commission on Colleges of Medicine (ACCM), which are formally recognized by the World Federation for Medical Education (WFME) and ECFMG."}, {"question": "Can graduates practice in the UK or India after graduating from the Caribbean?", "answer": "Yes! Because these universities are recognized by WHO and listed in WDOMS, graduates can sit for the UK General Medical Council (GMC) UKMLA / PLAB exams and the Indian Foreign Medical Graduate Examination (FMGE / NExT)."}, {"question": "Are scholarships available for international students in the Caribbean?", "answer": "Yes. Premier schools like St. George's University and American University of Antigua offer competitive merit-based and humanitarian scholarships ranging from $15,000 up to $60,000 across the duration of the program."}, {"question": "How does MBBS.NET assist with Caribbean medical applications?", "answer": "MBBS.NET provides direct liaison with Caribbean medical school deans of admissions, scholarship application handling, USMLE pathway counselling, visa processing, and non-collateral education loan sanctions."}],
  },
  'croatia': {
    name: "Croatia",
    slug: "croatia",
    flag: "\ud83c\udded\ud83c\uddf7",
    accreditationBody: "AZVO, ASHE, WDOMS & ECFMG Recognized",
    entranceExam: "Faculty Entrance Exam / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Croatia?",
    heroP1: "Croatia has rapidly become a premier European medical destination, offering world-class 6-year English-taught Doctor of Medicine (MD) programs at the prestigious Universities of Zagreb, Rijeka, and Split.",
    heroP2: "Graduates earn a primary medical qualification that complies fully with European Union Directive 2005/36/EC, providing an unrestricted European medical license valid for practice across all 27 EU member states, Germany, and the UK.",
    heroP3: "Medical faculties feature modern clinical skills academies, anatomy simulation suites, and bedside rotations in large university hospital centres (KBC Zagreb, KBC Split, KBC Rijeka) overlooking the scenic Adriatic coastline.",
    heroP4: "With affordable tuition fees (\u20ac12,000/year), low living expenses, and full recognition by GMC, USMLE, and NMC, Croatia delivers an elite European medical qualification with Mediterranean lifestyle quality.",
    panoramicImg: "/banner-destination/croatia.png",
    panoramicText: "Croatia offers an exceptional standard of medical education in historic Mediterranean coastal and central European cities. Students enjoy clean air, safe university campuses, and direct clinical mentorship from leading European clinicians in university hospital centres.",
    highlights: ["University of Zagreb School of Medicine founded in 1917, one of Europe's top clinical faculties", "Automatic mutual recognition of medical license across all 27 European Union member states", "100% English-medium 6-year Doctor of Medicine (MD) curriculum with extensive hospital rounds", "Full compliance with EU Directive 2005/36/EC, GMC (UK), and USMLE (USA) criteria", "Affordable European tuition (\u20ac12,000 per annum) with fixed semester payment schedules", "Modern university clinical hospital centres (KBC) with trauma, cardiology, and oncology units", "Safe, stunning Mediterranean Adriatic coastal cities (Zagreb, Split, Rijeka)", "Low student-to-professor ratio (1:6) ensuring individualized clinical bedside training", "Direct eligibility for GMC registration (UKMLA/PLAB) and NMC Foreign Medical Graduate exams", "Subsidized student dining (Menza restaurants) with three-course meals under \u20ac2"],
    dreamTitle: "Everything you need for your Croatia Dream",
    dreamSubtext: "Download free Croatian medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Croatia",
    programsIntro: "Explore AZVO and ASHE-accredited 6-year English Doctor of Medicine (MD) degrees across University of Zagreb, University of Rijeka, and University of Split. Featuring integrated clinical hospital clerkships and European licensure.",
    programs: buildProgramsForCountry("Croatia"),
    universitiesTitle: "Top Medical Universities in Croatia",
    universitiesIntro: "Explore verified Croatian medical faculties with premier hospital networks, modern clinical skills labs, and high European licensing success.",
    universities: buildUniversitiesForCountry("Croatia"),
    midBannerPitch: "Top EU-Accredited Croatian Medical Schools are your priority? It's ours too! Get 100% free guidance for University of Zagreb and Split entrance prep, admissions, and Croatian residence permit filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Croatia is highly affordable. Subsidized student cafeterias (Menza) provide nutritious hot meals for \u20ac1.50 to \u20ac2.50, and shared flats or student residences in Zagreb and Split cost significantly less than Western Europe.",
    livingCostsColHeader: "Croatian University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (Student Dormitory / Private Flat)", "londonGbp": "\u20ac350 \u2013 \u20ac600", "outerLondonGbp": "\u20ac240 \u2013 \u20ac420", "inrEstimate": "\u20b921,500 \u2013 \u20b938,000 / mo"}, {"category": "Food, Groceries & Subsidized Menza Dining", "londonGbp": "\u20ac200 \u2013 \u20ac320", "outerLondonGbp": "\u20ac160 \u2013 \u20ac240", "inrEstimate": "\u20b914,400 \u2013 \u20b921,600 / mo"}, {"category": "Local Public Transport (ZET Zagreb / Promet Split Pass)", "londonGbp": "\u20ac20 \u2013 \u20ac35", "outerLondonGbp": "\u20ac15 \u2013 \u20ac28", "inrEstimate": "\u20b91,350 \u2013 \u20b92,500 / mo"}, {"category": "Utilities, Heating, Electricity & Mobile Internet", "londonGbp": "\u20ac60 \u2013 \u20ac100", "outerLondonGbp": "\u20ac45 \u2013 \u20ac75", "inrEstimate": "\u20b94,000 \u2013 \u20b96,750 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "\u20ac35 \u2013 \u20ac70", "outerLondonGbp": "\u20ac25 \u2013 \u20ac50", "inrEstimate": "\u20b92,250 \u2013 \u20b94,500 / mo"}, {"category": "Leisure, Adriatic Coast Trips & Personal Expenses", "londonGbp": "\u20ac90 \u2013 \u20ac180", "outerLondonGbp": "\u20ac65 \u2013 \u20ac120", "inrEstimate": "\u20b95,850 \u2013 \u20b910,800 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac755 \u2013 \u20ac1,305", "outerLondonGbp": "\u20ac550 \u2013 \u20ac933", "inrEstimate": "\u20b949,500 \u2013 \u20b984,000 / mo"}, {"category": "Official Croatian Temporary Residence Permit Proof", "londonGbp": "\u20ac7,200 / year", "outerLondonGbp": "\u20ac7,200 / year", "inrEstimate": "\u20b96.5 Lakhs / yr (Bank statement proof)"}],
    faqs: [{"question": "Can I practice medicine across Europe with a Croatian MD degree?", "answer": "Yes! Croatia is an EU member state and Croatian medical faculties operate under European Directive 2005/36/EC. Upon graduation and obtaining your medical license, you can practice across all 27 EU countries, including Germany, Sweden, Ireland, and France, without re-taking licensing exams."}, {"question": "Is NEET mandatory for Indian applicants targeting medicine in Croatia?", "answer": "Yes. Indian students must qualify NEET to maintain eligibility with the National Medical Commission (NMC). Universities evaluate admission through high school PCB marks and their faculty entrance examination."}, {"question": "Are classes and clinical rotations conducted in English in Croatia?", "answer": "Yes. The entire curriculum (lectures, seminars, laboratory work, and hospital rounds) is conducted in English. Croatian language courses are included in the early semesters to ensure fluent communication with local hospital patients during bedside rounds."}, {"question": "How competitive is admission to the University of Zagreb Medical School?", "answer": "University of Zagreb is highly sought after and requires students to clear a faculty entrance exam covering Biology, Chemistry, and Physics. MBBS.net provides targeted coaching and previous year question bank prep to ensure top entrance scores."}, {"question": "What are the total living costs for an international student in Croatia?", "answer": "Most international students in Zagreb or Split spend between \u20ac550 and \u20ac850 per month, covering housing, food, transport, and leisure. Subsidized student restaurants (Menza) make eating out exceptionally inexpensive."}, {"question": "How does MBBS.NET support students applying to Croatian universities?", "answer": "MBBS.NET guides students through entrance examination preparation, document apostille, Croatian Ministry nostrification, student visa filing, and on-ground housing arrangements in Zagreb, Split, or Rijeka."}],
  },
  'cyprus': {
    name: "Cyprus",
    slug: "cyprus",
    flag: "\ud83c\udde8\ud83c\uddfe",
    accreditationBody: "CYQAA, WFME, WDOMS, FAIMER & GMC Recognized",
    entranceExam: "High School PCB Merit / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Cyprus?",
    heroP1: "Cyprus offers world-class medical education in a sun-drenched, English-speaking European island setting, attracting students from over 80 countries.",
    heroP2: "Premier universities like European University Cyprus (EUC) and University of Nicosia (UNIC) maintain academic affiliations with leading British institutions (such as St George's University of London) and hold full WFME and CYQAA accreditation.",
    heroP3: "Cyprus medical students benefit from clinical training attachments across Cyprus, the UK, Israel, and the United States, utilizing advanced anatomy dissection suites, robotic simulation centres, and leading teaching hospital wards.",
    heroP4: "With English widely spoken as an official business language, high safety rankings, and direct eligibility for GMC (UK), USMLE (USA), and NMC (India), Cyprus is an outstanding Mediterranean medical study hub.",
    panoramicImg: "/banner-destination/cyprus.png",
    panoramicText: "Cyprus is a modern European island nation renowned for its safe student cities (Nicosia, Limassol, Larnaca), English-speaking society, and modern medical simulation facilities. International medical cohorts study in high-tech simulation hospitals with direct clinical hospital immersion from Year 2.",
    highlights: ["Affiliated curriculum with St George's Hospital Medical School, University of London", "CYQAA and WFME accredited 6-year Doctor of Medicine (MD) and 4-year Graduate Entry MD", "100% English-medium instruction with English universally spoken across the island", "Clinical training affiliations across top hospitals in Cyprus, the UK, Israel, and the USA", "Full compliance with EU Directive 2005/36/EC for direct medical practice across Europe", "Advanced anatomical dissection suites and robotic clinical simulation centres", "Safe, sun-drenched Mediterranean lifestyle with 300+ days of sunshine annually", "Direct eligibility to take USMLE (USA), GMC UKMLA/PLAB (UK), and NMC NExT (India)", "Generous university merit scholarships and fee concessions up to 20%\u201330%", "Over 99% graduate career placement rate into European, British, and American hospitals"],
    dreamTitle: "Everything you need for your Cyprus Dream",
    dreamSubtext: "Download free Cyprus medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Cyprus",
    programsIntro: "Explore CYQAA and WFME-accredited Doctor of Medicine (MD) programs at European University Cyprus, University of Nicosia, and Girne American University. Offering 6-year undergraduate and 4-year graduate medical tracks.",
    programs: buildProgramsForCountry("Cyprus"),
    universitiesTitle: "Top Medical Universities in Cyprus",
    universitiesIntro: "Explore verified Cypriot medical faculties featuring state-of-the-art simulation hospitals, international hospital partnerships, and high graduate licensing outcomes.",
    universities: buildUniversitiesForCountry("Cyprus"),
    midBannerPitch: "Top WFME-Accredited Cyprus Medical Schools are your priority? It's ours too! Get 100% free guidance for EUC & UNIC admissions, scholarship applications, and Cyprus student visa processing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Cyprus is comfortable and affordable. Modern student dormitories are equipped with swimming pools, fitness centres, and study lounges. Groceries, Mediterranean produce, and local bus transit are very reasonably priced.",
    livingCostsColHeader: "Cypriot University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (Modern Studio / University Dorm)", "londonGbp": "\u20ac450 \u2013 \u20ac750", "outerLondonGbp": "\u20ac320 \u2013 \u20ac550", "inrEstimate": "\u20b928,800 \u2013 \u20b949,500 / mo"}, {"category": "Food, Mediterranean Groceries & Dining", "londonGbp": "\u20ac240 \u2013 \u20ac380", "outerLondonGbp": "\u20ac180 \u2013 \u20ac280", "inrEstimate": "\u20b916,200 \u2013 \u20b925,200 / mo"}, {"category": "Local Public Transport (Student Bus Card)", "londonGbp": "\u20ac25 \u2013 \u20ac45", "outerLondonGbp": "\u20ac15 \u2013 \u20ac30", "inrEstimate": "\u20b91,350 \u2013 \u20b92,700 / mo"}, {"category": "Utilities, Air Conditioning, Electricity & Wi-Fi", "londonGbp": "\u20ac80 \u2013 \u20ac140", "outerLondonGbp": "\u20ac60 \u2013 \u20ac100", "inrEstimate": "\u20b95,400 \u2013 \u20b99,000 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Supplies", "londonGbp": "\u20ac40 \u2013 \u20ac80", "outerLondonGbp": "\u20ac30 \u2013 \u20ac60", "inrEstimate": "\u20b92,700 \u2013 \u20b95,400 / mo"}, {"category": "Leisure, Beach Activities & Personal Expenses", "londonGbp": "\u20ac100 \u2013 \u20ac200", "outerLondonGbp": "\u20ac70 \u2013 \u20ac140", "inrEstimate": "\u20b96,300 \u2013 \u20b912,600 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac935 \u2013 \u20ac1,595", "outerLondonGbp": "\u20ac675 \u2013 \u20ac1,160", "inrEstimate": "\u20b960,750 \u2013 \u20b91,04,000 / mo"}, {"category": "Official Cyprus Student Visa Financial Capacity Proof", "londonGbp": "\u20ac8,500 / year", "outerLondonGbp": "\u20ac8,500 / year", "inrEstimate": "\u20b97.6 Lakhs / yr (Cyprus Migration Requirement)"}],
    faqs: [{"question": "Are medical programs in Cyprus recognized in the UK and European Union?", "answer": "Yes! Cyprus is a member of the European Union, and its medical degrees are recognized under EU Directive 2005/36/EC. European University Cyprus and University of Nicosia are fully listed in WDOMS and recognized by the General Medical Council (GMC) in the UK."}, {"question": "Is NEET mandatory for Indian medical students in Cyprus?", "answer": "Yes, Indian students must qualify NEET to maintain eligibility under NMC regulations for practice in India. Admissions criteria in Cyprus also consider 12th standard PCB scores and a personal interview."}, {"question": "Is English widely spoken in Cyprus?", "answer": "Yes. English is an official language of business, education, and healthcare in Cyprus, spoken fluently by over 80% of the population. All lectures, exams, and clinical hospital rotations are conducted entirely in English."}, {"question": "Can students complete clinical rotations in the UK or USA from Cyprus?", "answer": "Yes. Leading Cypriot medical faculties have structured clinical exchange and elective partnerships with teaching hospitals in the UK, United States, and Israel, allowing students to gain valuable international clinical exposure."}, {"question": "What is the tuition fee structure for medicine in Cyprus?", "answer": "Annual tuition fees typically range from \u20ac18,000 to \u20ac24,000 per year for 6-year MD programs, with early applicant scholarships and academic merit discounts available up to 20%."}, {"question": "How does MBBS.NET assist students targeting medical study in Cyprus?", "answer": "MBBS.NET handles university application submission, scholarship profiling, academic transcript evaluation, Cyprus entry visa documentation, medical fitness verification, and airport reception."}],
  },
  'czech-republic': {
    name: "Czech Republic",
    slug: "czech-republic",
    flag: "\ud83c\udde8\ud83c\uddff",
    accreditationBody: "NAB (Czech Republic), WFME, GMC, ECFMG & NMC Recognized",
    entranceExam: "Faculty Entrance Examination (Bio/Chem) / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Czech Republic?",
    heroP1: "The Czech Republic is one of the most prestigious bastions of medical education in the world. Charles University in Prague, founded by Holy Roman Emperor Charles IV in 1348, is one of the oldest and most respected universities on earth.",
    heroP2: "Czech medical faculties offer 6-year English-medium Doctor of Medicine (General Medicine) degrees accredited by the National Accreditation Bureau (NAB), compliant with EU Directive 2005/36/EC, and approved by GMC (UK), ECFMG (USA), and NMC (India).",
    heroP3: "Students undergo rigorous anatomical dissection, problem-based medical sciences, and clinical hospital training across renowned university hospital networks (General University Hospital Prague, Motol University Hospital, and University Hospital Brno).",
    heroP4: "Graduates possess an unrestricted European medical license and enjoy outstanding placement rates into UK NHS Foundation training, German residency, and American hospital fellowships.",
    panoramicImg: "/banner-destination/czech-republic.png",
    panoramicText: "The Czech Republic combines centuries of gothic architectural grandeur with cutting-edge biomedical research. Medical students train in world-renowned hospital facilities in Prague, Hradec Kr\u00e1lov\u00e9, Pilsen, and Brno, surrounded by safe, culturally rich central European student life.",
    highlights: ["Charles University founded in 1348: Central Europe's oldest & most prestigious university", "Automatic mutual recognition of medical license across all 27 European Union nations", "100% English-medium 6-year General Medicine Doctor of Medicine (MUDr. / MD) curriculum", "Full accreditation by NAB, WFME, GMC (UK), ECFMG (USA), and NMC (India)", "Exceptional match rate for graduates into UK NHS Foundation training and US residencies", "Bedside training at Motol University Hospital: one of Europe's largest medical complexes", "Rigorous classical anatomical dissection and modern clinical simulation facilities", "Affordable central European cost of living compared to Western European capitals", "Central European travel connectivity: direct train links to Berlin, Vienna, and Budapest", "Over 40 years of experience educating international medical doctors in English"],
    dreamTitle: "Everything you need for your Czech Republic Dream",
    dreamSubtext: "Download free Czech medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Czech Republic",
    programsIntro: "Explore NAB-accredited 6-year English Doctor of Medicine (General Medicine) degrees across Charles University (Hradec Kr\u00e1lov\u00e9, Pilsen) and Masaryk University Brno. Offering rigorous clinical hospital training and direct European licensure.",
    programs: buildProgramsForCountry("Czech Republic"),
    universitiesTitle: "Top Medical Universities in Czech Republic",
    universitiesIntro: "Explore verified Czech medical faculties with centuries of academic excellence, world-class teaching hospital networks, and global clinical recognition.",
    universities: buildUniversitiesForCountry("Czech Republic"),
    midBannerPitch: "Top World-Ranked Czech Medical Schools are your priority? It's ours too! Get 100% free guidance for Charles University entrance exam prep, syllabus coverage, and Czech student visa filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "The Czech Republic offers high European living standards at reasonable costs. Prague and regional cities like Hradec Kr\u00e1lov\u00e9 and Brno provide affordable student dormitories, inexpensive university canteens (Menza), and cheap student transit passes.",
    livingCostsColHeader: "Czech University Cities (CZK)",
    livingCosts: [{"category": "Student Accommodation (Charles Univ. Dorm / Private Room)", "londonGbp": "11,000 \u2013 16,000 CZK", "outerLondonGbp": "7,000 \u2013 12,000 CZK", "inrEstimate": "\u20b925,000 \u2013 \u20b943,000 / mo"}, {"category": "Food, Groceries & Campus Menza Dining", "londonGbp": "6,000 \u2013 8,500 CZK", "outerLondonGbp": "4,500 \u2013 6,500 CZK", "inrEstimate": "\u20b916,000 \u2013 \u20b923,000 / mo"}, {"category": "Local Public Transport (Student Transit Card)", "londonGbp": "500 \u2013 800 CZK", "outerLondonGbp": "350 \u2013 600 CZK", "inrEstimate": "\u20b91,300 \u2013 \u20b92,200 / mo"}, {"category": "Utilities, Heating, Electricity & Mobile Internet", "londonGbp": "2,000 \u2013 3,200 CZK", "outerLondonGbp": "1,400 \u2013 2,400 CZK", "inrEstimate": "\u20b95,000 \u2013 \u20b98,500 / mo"}, {"category": "Medical Books, Scrubs & Anatomy Instruments", "londonGbp": "1,000 \u2013 1,800 CZK", "outerLondonGbp": "800 \u2013 1,400 CZK", "inrEstimate": "\u20b92,800 \u2013 \u20b95,000 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "2,500 \u2013 4,500 CZK", "outerLondonGbp": "1,800 \u2013 3,200 CZK", "inrEstimate": "\u20b96,500 \u2013 \u20b911,500 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "23,000 \u2013 34,800 CZK", "outerLondonGbp": "15,850 \u2013 26,100 CZK", "inrEstimate": "\u20b956,600 \u2013 \u20b993,200 / mo"}, {"category": "Official Czech Long-Term Student Visa Financial Proof", "londonGbp": "156,500 CZK / yr", "outerLondonGbp": "156,500 CZK / yr", "inrEstimate": "\u20b95.6 Lakhs / yr (Czech MOI requirement)"}],
    faqs: [{"question": "How prestigious is a medical degree from Charles University in the Czech Republic?", "answer": "Charles University is globally regarded as one of Europe's top tier medical institutions, ranked in the world's top 150 for Medicine by QS World University Rankings. Its medical degree commands immense respect worldwide, with alumni successfully entering NHS training in the UK and residencies in the US and Germany."}, {"question": "What is the entrance examination process for Czech medical schools?", "answer": "Admission is based on a written multiple-choice entrance examination covering Biology, Chemistry, and either Physics or Maths, followed by a short motivational interview. MBBS.net provides comprehensive entrance syllabus blueprints, mock exams, and past paper coaching."}, {"question": "Is NEET mandatory for Indian applicants targeting Czech medical universities?", "answer": "Yes, under NMC Foreign Medical Graduate regulations, qualifying NEET is mandatory for Indian students wanting to practice medicine in India upon completion."}, {"question": "Can Czech medical graduates practice in the UK without PLAB?", "answer": "Graduates from recognized Czech faculties hold primary European medical qualifications. Following recent UK regulatory updates, European graduates register with the GMC through standardized pathways, with Charles University graduates maintaining high pass rates on the UKMLA."}, {"question": "Are lectures and clinical hospital training conducted in English?", "answer": "Yes, all lectures, clinical seminars, lab practicals, and exams are conducted in 100% English. Czech language instruction is provided in years 1 and 2 to prepare students for patient bedside interactions during hospital clinical rounds."}, {"question": "How does MBBS.NET assist students with Czech medical admissions?", "answer": "MBBS.NET conducts specialized entrance exam preparation classes, handles certified Czech nostrification of high school diplomas, processes long-term Czech Student Visa applications, and coordinates student accommodation."}],
  },
  'estonia': {
    name: "Estonia",
    slug: "estonia",
    flag: "\ud83c\uddea\ud83c\uddea",
    accreditationBody: "HAKA (Estonian Quality Agency), WFME & WHO Recognized",
    entranceExam: "Bio/Chem Entrance Test + Interview / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Estonia?",
    heroP1: "Estonia is Northern Europe's leading digital innovation powerhouse and home to the world-renowned University of Tartu, ranked in the top 1% of the world's research universities.",
    heroP2: "The University of Tartu Faculty of Medicine delivers a world-class 6-year English-taught Doctor of Medicine (MD) program, pioneering digital healthcare technologies, biobanking, medical genomics, and personalized medicine.",
    heroP3: "Students train in small tutorial groups (1:6 teacher-to-student ratio) at Tartu University Hospital, the sole university hospital in Estonia providing tertiary healthcare across all medical sub-specialties.",
    heroP4: "With full European Union recognition under Directive 2005/36/EC, unmatched societal safety, clean Nordic air, and affordable European living, Estonia delivers an elite Nordic medical education.",
    panoramicImg: "/banner-destination/estonia.png",
    panoramicText: "Estonia provides a high-tech Nordic student lifestyle in the historic university town of Tartu. Students benefit from digitized hospitals, electronic health record integration, personalized patient clinical mentoring, and direct European medical licensure.",
    highlights: ["University of Tartu ranked among the top 1% of the world's most cited research universities", "Full European Union recognition under EU Directive 2005/36/EC for practice across 27 EU nations", "100% English-medium 6-year Doctor of Medicine (MD) program with Nordic clinical excellence", "Pioneer in digital health systems, electronic medical records, and medical genomics", "Small student cohort sizes (1:6 staff ratio) ensuring personalized clinical mentoring", "Clinical training at Tartu University Hospital, Estonia's premier tertiary healthcare centre", "Ranked among the safest countries in the world with pristine air and clean natural environment", "Direct eligibility for GMC registration (UKMLA/PLAB), USMLE (USA), and NMC NExT (India)", "Affordable European living costs (\u20ac500\u2013\u20ac750/month) with modern student village residences", "Direct progression to European medical residency without conversion examinations"],
    dreamTitle: "Everything you need for your Estonia Dream",
    dreamSubtext: "Download free Estonian medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Estonia",
    programsIntro: "Explore HAKA and WFME-accredited 6-year English Doctor of Medicine (MD) at the University of Tartu Faculty of Medicine. Featuring advanced clinical rotations, digital genomics integration, and European licensure.",
    programs: buildProgramsForCountry("Estonia"),
    universitiesTitle: "Top Medical Universities in Estonia",
    universitiesIntro: "Explore verified Estonian medical faculties featuring Nordic clinical standards, world-leading research citation rankings, and premier tertiary teaching hospitals.",
    universities: buildUniversitiesForCountry("Estonia"),
    midBannerPitch: "Top Nordic-Accredited Estonian Medical Schools are your priority? It's ours too! Get 100% free guidance for University of Tartu admissions, entrance prep, and Estonian residence permit filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Estonia is very reasonable compared to Scandinavian neighbors like Sweden or Finland. The Tartu Student Village offers modern dormitories for \u20ac150 to \u20ac300 per month, and student discounts make transit and meals highly affordable.",
    livingCostsColHeader: "Estonian University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (Tartu Student Village / Studio Flat)", "londonGbp": "\u20ac350 \u2013 \u20ac600", "outerLondonGbp": "\u20ac200 \u2013 \u20ac400", "inrEstimate": "\u20b918,000 \u2013 \u20b936,000 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "\u20ac220 \u2013 \u20ac350", "outerLondonGbp": "\u20ac180 \u2013 \u20ac280", "inrEstimate": "\u20b916,200 \u2013 \u20b925,200 / mo"}, {"category": "Local Public Transport (Student Transit Card)", "londonGbp": "\u20ac20 \u2013 \u20ac35", "outerLondonGbp": "\u20ac12 \u2013 \u20ac25", "inrEstimate": "\u20b91,100 \u2013 \u20b92,250 / mo"}, {"category": "Utilities, Heating, Electricity & Nordic Fiber Internet", "londonGbp": "\u20ac70 \u2013 \u20ac120", "outerLondonGbp": "\u20ac50 \u2013 \u20ac90", "inrEstimate": "\u20b94,500 \u2013 \u20b98,100 / mo"}, {"category": "Books, Clinical Scrubs & Diagnostic Gear", "londonGbp": "\u20ac35 \u2013 \u20ac70", "outerLondonGbp": "\u20ac25 \u2013 \u20ac50", "inrEstimate": "\u20b92,250 \u2013 \u20b94,500 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "\u20ac80 \u2013 \u20ac160", "outerLondonGbp": "\u20ac60 \u2013 \u20ac120", "inrEstimate": "\u20b95,400 \u2013 \u20b910,800 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac775 \u2013 \u20ac1,335", "outerLondonGbp": "\u20ac527 \u2013 \u20ac965", "inrEstimate": "\u20b947,450 \u2013 \u20b986,850 / mo"}, {"category": "Official Estonian Student Residence Permit Financial Proof", "londonGbp": "\u20ac6,500 / year", "outerLondonGbp": "\u20ac6,500 / year", "inrEstimate": "\u20b95.8 Lakhs / yr (Police and Border Guard)"}],
    faqs: [{"question": "What is the ranking and reputation of the University of Tartu Faculty of Medicine?", "answer": "The University of Tartu is ranked among the top 250 universities globally in the QS World University Rankings and within the top 1% of the most cited research institutions. Its medical faculty is known worldwide for genomics, neuroscience, and digital healthcare integration."}, {"question": "Is the Estonian medical qualification valid across the European Union?", "answer": "Yes! Estonia is an EU member state. The Doctor of Medicine qualification complies fully with EU Directive 2005/36/EC, granting automatic professional recognition across all 27 EU member countries and eligibility for GMC (UK) and USMLE (USA)."}, {"question": "Is NEET mandatory for Indian applicants targeting medicine in Estonia?", "answer": "Yes. Indian students must qualify NEET under NMC regulations. Admission to the University of Tartu also requires strong 12th PCB scores, an online SAT/Bio-Chem test, and an interview."}, {"question": "How are clinical rotations conducted at Tartu University Hospital?", "answer": "Tartu University Hospital is the national referral hospital of Estonia. Students begin clinical patient observation from Year 2 and undertake extensive bedside rotations across surgery, internal medicine, paediatrics, and emergency care in years 3 through 6."}, {"question": "What language is used during hospital clinical training in Estonia?", "answer": "Academic courses are 100% in English. The university integrates Estonian medical language courses in the early semesters to ensure students can communicate smoothly with patients during hospital clinical rotations."}, {"question": "How does MBBS.NET assist students targeting medical study in Estonia?", "answer": "MBBS.NET oversees university application submission, motivational letter perfection, entrance exam preparation, Estonian temporary residence permit (TRP) filing, and accommodation coordination."}],
  },
  'greece': {
    name: "Greece",
    slug: "greece",
    flag: "\ud83c\uddec\ud83c\uddf7",
    accreditationBody: "HAHE (Hellenic Authority), WFME, WDOMS & NMC Recognized",
    entranceExam: "12th PCB Merit + Interview / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Greece?",
    heroP1: "Greece is the historic birthplace of Western medicine, where Hippocrates first established the ethical foundation and clinical observation methodology of the medical profession.",
    heroP2: "Today, leading public medical faculties like the National and Kapodistrian University of Athens, Aristotle University of Thessaloniki, and University of Crete offer prestigious 6-year English-taught Doctor of Medicine (MD) programs.",
    heroP3: "Medical students train in colossal university hospital centres with over 1,000 beds, gaining unparalleled exposure to diverse clinical pathologies, trauma, oncology, and subspecialty surgeries.",
    heroP4: "With full European Union recognition under Directive 2005/36/EC, affordable tuition fees (\u20ac12,000\u2013\u20ac15,000/year), and a rich Mediterranean lifestyle, Greece is an extraordinary European destination for aspiring medical doctors.",
    panoramicImg: "/banner-destination/greece.png",
    panoramicText: "Greece provides classical academic heritage alongside modern clinical immersion. International medical students study in English, rotate through university hospital complexes in Athens, Thessaloniki, and Heraklion, and enjoy healthy Mediterranean cuisine and high student safety.",
    highlights: ["Study in the historic homeland of Hippocratic medicine and classical anatomical science", "National & Kapodistrian University of Athens: ranked among Europe's premier medical faculties", "Automatic mutual recognition of medical license across all 27 European Union member states", "100% English-medium 6-year Doctor of Medicine (MD) curriculum with extensive hospital rounds", "Extensive bedside clinical rotations across major university hospitals with 1,000+ beds", "Full accreditation by HAHE, WFME, GMC (UK), ECFMG (USA), and NMC (India)", "Direct eligibility to take USMLE (USA), GMC UKMLA/PLAB (UK), and NMC NExT (India)", "Healthy, affordable Mediterranean student lifestyle with world-renowned cuisine and safety", "Affordable European tuition (\u20ac12,000\u2013\u20ac15,000/year) compared to UK, US, or Australian rates", "Direct pathway to European medical residency and specialist clinical doctor training"],
    dreamTitle: "Everything you need for your Greece Dream",
    dreamSubtext: "Download free Greek medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Greece",
    programsIntro: "Explore HAHE and WFME-accredited 6-year English Doctor of Medicine (MD) programs across National & Kapodistrian University of Athens, Aristotle University of Thessaloniki, and University of Crete. Offering premier clinical rotations and European licensure.",
    programs: buildProgramsForCountry("Greece"),
    universitiesTitle: "Top Medical Universities in Greece",
    universitiesIntro: "Explore verified Greek medical faculties featuring massive teaching hospital networks, modern clinical skills labs, and prestigious European clinical reputations.",
    universities: buildUniversitiesForCountry("Greece"),
    midBannerPitch: "Top European-Accredited Greek Medical Schools are your priority? It's ours too! Get 100% free guidance for University of Athens & Aristotle admissions, entrance prep, and Greek student visa processing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living expenses in Greece are among the lowest in Southern Europe. Renting student apartments in Athens, Thessaloniki, or Crete is very affordable, and fresh Mediterranean groceries and student public transport discounts keep monthly costs low.",
    livingCostsColHeader: "Greek University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (Shared Apartment / Studio Flat)", "londonGbp": "\u20ac350 \u2013 \u20ac600", "outerLondonGbp": "\u20ac250 \u2013 \u20ac450", "inrEstimate": "\u20b922,500 \u2013 \u20b940,500 / mo"}, {"category": "Food, Mediterranean Groceries & Dining", "londonGbp": "\u20ac220 \u2013 \u20ac350", "outerLondonGbp": "\u20ac170 \u2013 \u20ac270", "inrEstimate": "\u20b915,300 \u2013 \u20b924,300 / mo"}, {"category": "Local Public Transport (Student Transit Card)", "londonGbp": "\u20ac20 \u2013 \u20ac35", "outerLondonGbp": "\u20ac15 \u2013 \u20ac28", "inrEstimate": "\u20b91,350 \u2013 \u20b92,500 / mo"}, {"category": "Utilities, Electricity, Heating & Wi-Fi", "londonGbp": "\u20ac70 \u2013 \u20ac120", "outerLondonGbp": "\u20ac50 \u2013 \u20ac90", "inrEstimate": "\u20b94,500 \u2013 \u20b98,100 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "\u20ac35 \u2013 \u20ac70", "outerLondonGbp": "\u20ac25 \u2013 \u20ac50", "inrEstimate": "\u20b92,250 \u2013 \u20b94,500 / mo"}, {"category": "Leisure, Mediterranean Travel & Personal Expenses", "londonGbp": "\u20ac90 \u2013 \u20ac180", "outerLondonGbp": "\u20ac65 \u2013 \u20ac130", "inrEstimate": "\u20b95,850 \u2013 \u20b911,700 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac785 \u2013 \u20ac1,355", "outerLondonGbp": "\u20ac575 \u2013 \u20ac1,018", "inrEstimate": "\u20b951,750 \u2013 \u20b991,620 / mo"}, {"category": "Official Greek Student Visa Financial Capacity Proof", "londonGbp": "\u20ac6,000 / year", "outerLondonGbp": "\u20ac6,000 / year", "inrEstimate": "\u20b95.4 Lakhs / yr (Greek Bank Proof)"}],
    faqs: [{"question": "Are medical programs in Greece taught entirely in English?", "answer": "Yes! The international medical programs at National and Kapodistrian University of Athens, Aristotle University, and University of Crete are designed specifically for international students and taught 100% in English."}, {"question": "Is NEET mandatory for Indian medical aspirants in Greece?", "answer": "Yes, Indian students must qualify NEET under National Medical Commission regulations to practice in India upon graduation. Admissions committees in Greece evaluate 12th standard PCB merit and conduct an interview."}, {"question": "Is a Greek medical degree recognized across the European Union and the UK?", "answer": "Yes! Greece is an EU member state. Medical degrees from recognized Greek universities comply with EU Directive 2005/36/EC, granting direct mutual recognition across all 27 EU nations and eligibility for GMC (UK) and USMLE (USA)."}, {"question": "How extensive is clinical hospital training in Greek medical faculties?", "answer": "Greek medical schools are affiliated with some of Europe's largest public hospital complexes (such as Attikon University Hospital and Laiko General Hospital), featuring over 1,000 beds and emergency trauma centres where students gain intense clinical patient experience."}, {"question": "What are the average living expenses for students in Greece?", "answer": "Greece is one of Europe's most economical countries. Students live comfortably on \u20ac550 to \u20ac850 per month in Athens or Thessaloniki, covering accommodation, food, transport, and leisure."}, {"question": "How does MBBS.NET assist students with Greek medical university admissions?", "answer": "MBBS.NET manages application file translations, certification with Greek consulates, entrance interview preparation, Greek National Visa Type D processing, and accommodation assistance."}],
  },
  'hungary': {
    name: "Hungary",
    slug: "hungary",
    flag: "\ud83c\udded\ud83c\uddfa",
    accreditationBody: "MAB (Hungarian Accreditation Committee), WFME, GMC & NMC Recognized",
    entranceExam: "University Entrance Exam / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Hungary?",
    heroP1: "Hungary is one of Europe's top global medical education hubs, boasting over 35 years of experience educating international medical doctors in English.",
    heroP2: "Semmelweis University in Budapest is ranked among the world's top 200 universities for Medicine (QS World Rankings). Along with the Universities of Debrecen, Szeged, and P\u00e9cs, Hungarian medical degrees are accredited by MAB, WFME, and recognized across the EU, UK, and USA.",
    heroP3: "Remarkably, graduates from top Hungarian medical schools can register with the UK General Medical Council (GMC) through established direct European pathways, and enjoy exceptional pass rates on the USMLE for American residency.",
    heroP4: "With central European lifestyle affordability, generous Stipendium Hungaricum government scholarships, and high-tech clinical simulation centres, Hungary is a premier choice for ambitious doctors.",
    panoramicImg: "/banner-destination/hungary.png",
    panoramicText: "Hungary offers a vibrant central European academic atmosphere in historic student hubs like Budapest, Debrecen, and P\u00e9cs. International medical students benefit from classical European anatomical dissection, modern robotic surgery simulation, and high teacher-to-student ratios.",
    highlights: ["Semmelweis University Budapest: Ranked among the world's top 200 universities for Medicine", "Over 35 years of educating international medical doctors in 100% English medium", "Automatic mutual recognition of medical license across all 27 European Union member states", "Direct GMC (UK) registration route available without mandatory PLAB examination", "Full accreditation by MAB, WFME, ECFMG (USA), and recognized by NMC (India)", "High pass rates on the United States Medical Licensing Examination (USMLE Steps 1 & 2)", "Stipendium Hungaricum Government Scholarships covering 100% tuition and living stipends", "Vibrant central European student cities (Budapest, Debrecen, P\u00e9cs, Szeged)", "Modern university clinical hospital complexes with extensive bedside training", "Affordable European living costs (\u20ac600\u2013\u20ac850/month) with subsidized student transit"],
    dreamTitle: "Everything you need for your Hungary Dream",
    dreamSubtext: "Download free Hungarian medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Hungary",
    programsIntro: "Explore MAB and WFME-accredited 6-year English Doctor of Medicine (MD) programs across Semmelweis University, University of Debrecen, University of P\u00e9cs, and University of Szeged. Featuring comprehensive clinical hospital training and direct European licensure.",
    programs: buildProgramsForCountry("Hungary"),
    universitiesTitle: "Top Medical Universities in Hungary",
    universitiesIntro: "Explore verified Hungarian medical faculties with world-class medical rankings, premier university hospital networks, and proven global licensing outcomes.",
    universities: buildUniversitiesForCountry("Hungary"),
    midBannerPitch: "Top World-Ranked Hungarian Medical Schools are your priority? It's ours too! Get 100% free guidance for Semmelweis & Debrecen entrance prep, syllabus coverage, and Hungarian student visa filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Hungary is highly affordable. Budapest and university towns like Debrecen and P\u00e9cs offer cost-effective student dormitories, inexpensive university canteens, and monthly student transit passes for around \u20ac10.",
    livingCostsColHeader: "Hungarian University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (University Dorm / Private Apartment)", "londonGbp": "\u20ac350 \u2013 \u20ac600", "outerLondonGbp": "\u20ac240 \u2013 \u20ac420", "inrEstimate": "\u20b921,500 \u2013 \u20b938,000 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "\u20ac220 \u2013 \u20ac340", "outerLondonGbp": "\u20ac170 \u2013 \u20ac260", "inrEstimate": "\u20b915,300 \u2013 \u20b923,400 / mo"}, {"category": "Local Public Transport (Student Monthly BKK Transit Pass)", "londonGbp": "\u20ac15 \u2013 \u20ac30", "outerLondonGbp": "\u20ac10 \u2013 \u20ac22", "inrEstimate": "\u20b9900 \u2013 \u20b92,000 / mo"}, {"category": "Utilities, Heating, Electricity & Fast Fiber Internet", "londonGbp": "\u20ac60 \u2013 \u20ac100", "outerLondonGbp": "\u20ac45 \u2013 \u20ac75", "inrEstimate": "\u20b94,000 \u2013 \u20b96,750 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "\u20ac35 \u2013 \u20ac70", "outerLondonGbp": "\u20ac25 \u2013 \u20ac50", "inrEstimate": "\u20b92,250 \u2013 \u20b94,500 / mo"}, {"category": "Leisure, Thermal Baths & Personal Expenses", "londonGbp": "\u20ac80 \u2013 \u20ac160", "outerLondonGbp": "\u20ac60 \u2013 \u20ac120", "inrEstimate": "\u20b95,400 \u2013 \u20b910,800 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac760 \u2013 \u20ac1,300", "outerLondonGbp": "\u20ac550 \u2013 \u20ac947", "inrEstimate": "\u20b949,500 \u2013 \u20b985,000 / mo"}, {"category": "Official Hungarian Student Visa Financial Capacity Proof", "londonGbp": "\u20ac7,000 / year", "outerLondonGbp": "\u20ac7,000 / year", "inrEstimate": "\u20b96.3 Lakhs / yr (Hungarian OIF Proof)"}],
    faqs: [{"question": "How recognized is a medical degree from Semmelweis University?", "answer": "Semmelweis University is ranked in the world's top 200 for Medicine and is internationally renowned. Its graduates practice in premier hospital systems across the United States, Germany, the UK, and Switzerland."}, {"question": "Can Hungarian medical graduates practice in the UK without PLAB?", "answer": "Yes, under current General Medical Council (GMC) regulations for recognized European qualifications, graduates from designated Hungarian medical faculties can apply for GMC registration without sitting for the PLAB examination."}, {"question": "Is NEET mandatory for Indian students studying medicine in Hungary?", "answer": "Yes, under NMC regulations, qualifying NEET is mandatory for Indian students intending to practice in India upon graduation. Hungarian faculties evaluate admissions through high school PCB marks and an entrance exam."}, {"question": "What is the format of the entrance examination for Hungarian medical universities?", "answer": "The entrance exam consists of multiple-choice tests in Biology and Chemistry, followed by an oral interview with a faculty professor covering fundamental biomedical concepts and medical motivation. MBBS.net provides specialized coaching for these exams."}, {"question": "Are scholarships available to study medicine in Hungary?", "answer": "Yes! The Hungarian Government offers the prestigious Stipendium Hungaricum Scholarship, which covers full tuition fees, monthly living allowances, accommodation support, and medical insurance."}, {"question": "How does MBBS.NET assist students targeting medical study in Hungary?", "answer": "MBBS.NET provides comprehensive entrance test preparation, past exam papers, application dossier filing, Hungarian student visa assistance, and airport reception in Budapest or Debrecen."}],
  },
  'ireland': {
    name: "Ireland",
    slug: "ireland",
    flag: "\ud83c\uddee\ud83c\uddea",
    accreditationBody: "Medical Council of Ireland (IMC), GMC, WFME & NMC Recognized",
    entranceExam: "HPAT-Ireland / NEET / High School PCB",
    heroTitle: "Why Study Medicine & Higher Education in Ireland?",
    heroP1: "Ireland is an elite English-speaking European hub for medicine, home to centuries-old medical faculties like the Royal College of Surgeons in Ireland (RCSI), Trinity College Dublin, and University College Cork.",
    heroP2: "All Irish universities are ranked in the top 3% globally. Irish primary medical qualifications (MB, BCh, BAO) are recognized worldwide by the Irish Medical Council (IMC), GMC (UK), USMLE (USA), and NMC (India).",
    heroP3: "Students benefit from integrated clinical training across world-class teaching hospitals, extensive simulation centres, and direct eligibility for the 2-Year Post-Study Work Visa (Stamp 1G) and paid Irish medical intern doctor posts.",
    heroP4: "With a high-income healthcare system, English as the native language, and over 1,000 multinational medical technology companies based in Dublin, Ireland delivers an exceptional medical career launchpad.",
    panoramicImg: "/banner-destination/ireland.png",
    panoramicText: "Ireland combines renowned Celtic warmth, vibrant student cities (Dublin, Cork, Galway), and world-class clinical training. International medical students train alongside Irish colleagues in state-of-the-art clinical simulation hospitals, with direct pathways into intern physician training.",
    highlights: ["All Irish medical universities ranked in the top 3% of institutions globally", "Prestigious primary medical qualifications (MB, BCh, BAO) with global recognition", "Full accreditation by the Irish Medical Council (IMC), GMC (UK), and WFME", "100% English-speaking nation with native English medical instruction and hospital rounds", "2-Year Post-Study Work Visa (Third Level Graduate Scheme Stamp 1G) upon graduation", "Direct eligibility to compete for paid Irish hospital intern doctor positions (starting \u20ac40,000+)", "World-leading clinical simulation facilities at RCSI and Trinity College Dublin", "Home to 9 of the world's top 10 pharmaceutical and medical device corporations", "Direct eligibility for US residency matching (USMLE) and UK NHS foundation training (UKMLA)", "Generous university excellence scholarships and tuition fee waivers up to \u20ac5,000\u2013\u20ac10,000"],
    dreamTitle: "Everything you need for your Ireland Dream",
    dreamSubtext: "Download free Irish medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Ireland",
    programsIntro: "Explore IMC-accredited 5-year and 6-year primary medical degrees (MB, BCh, BAO) at Royal College of Surgeons in Ireland (RCSI), Trinity College Dublin, University College Cork, and University College Dublin. Featuring world-class clinical clerkships.",
    programs: buildProgramsForCountry("Ireland"),
    universitiesTitle: "Top Medical Universities in Ireland",
    universitiesIntro: "Explore verified Irish medical faculties with world-leading QS rankings, premier clinical teaching hospitals, and high international residency match rates.",
    universities: buildUniversitiesForCountry("Ireland"),
    midBannerPitch: "Top World-Ranked Irish Medical Schools are your priority? It's ours too! Get 100% free guidance for RCSI & Trinity College Dublin admissions, interview coaching, and Irish Student Visa (Stamp 2) filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Ireland provides high European quality of life. Outside Dublin, university cities like Cork and Galway offer lower accommodation costs. Part-time work (up to 20 hours/week at the Irish National Minimum Wage of \u20ac12.70/hour) helps students manage living expenses.",
    livingCostsColHeader: "Regional Ireland / Cork / Galway (EUR)",
    livingCosts: [{"category": "Student Accommodation (University Residence / PBSA)", "londonGbp": "\u20ac850 \u2013 \u20ac1,300", "outerLondonGbp": "\u20ac600 \u2013 \u20ac950", "inrEstimate": "\u20b954,000 \u2013 \u20b985,500 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "\u20ac300 \u2013 \u20ac450", "outerLondonGbp": "\u20ac240 \u2013 \u20ac360", "inrEstimate": "\u20b921,600 \u2013 \u20b932,400 / mo"}, {"category": "Local Public Transport (Student Leap Card)", "londonGbp": "\u20ac70 \u2013 \u20ac120", "outerLondonGbp": "\u20ac50 \u2013 \u20ac80", "inrEstimate": "\u20b94,500 \u2013 \u20b97,200 / mo"}, {"category": "Utilities, Heating, Electricity & Mobile Internet", "londonGbp": "\u20ac80 \u2013 \u20ac140", "outerLondonGbp": "\u20ac60 \u2013 \u20ac100", "inrEstimate": "\u20b95,400 \u2013 \u20b99,000 / mo"}, {"category": "Books, Clinical Scrubs, Stethoscope & Attire", "londonGbp": "\u20ac50 \u2013 \u20ac90", "outerLondonGbp": "\u20ac40 \u2013 \u20ac70", "inrEstimate": "\u20b93,600 \u2013 \u20b96,300 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "\u20ac120 \u2013 \u20ac220", "outerLondonGbp": "\u20ac90 \u2013 \u20ac160", "inrEstimate": "\u20b98,100 \u2013 \u20b914,400 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac1,470 \u2013 \u20ac2,320", "outerLondonGbp": "\u20ac1,080 \u2013 \u20ac1,720", "inrEstimate": "\u20b997,200 \u2013 \u20b91,54,800 / mo"}, {"category": "Official Irish Student Visa (Stamp 2) Financial Proof", "londonGbp": "\u20ac10,000 / year", "outerLondonGbp": "\u20ac10,000 / year", "inrEstimate": "\u20b99.0 Lakhs / yr (Held in bank for INIS)"}],
    faqs: [{"question": "What primary medical qualification is awarded by Irish universities?", "answer": "Irish medical schools award the historic MB, BCh, BAO degrees (Bachelor of Medicine, Bachelor of Surgery, and Bachelor of Obstetrics), equivalent to the standard MBBS degree and recognized by medical councils worldwide."}, {"question": "Can international medical graduates practice in Ireland upon graduation?", "answer": "Yes! International graduates can apply for paid intern doctor posts (intern year) in Irish hospital networks, earning starting salaries of \u20ac40,000 to \u20ac45,000+, and are eligible for the 2-Year Post-Study Work Visa (Stamp 1G)."}, {"question": "Is NEET mandatory for Indian citizens studying medicine in Ireland?", "answer": "Yes. Qualifying NEET is mandatory under National Medical Commission regulations for Indian citizens wishing to practice in India upon graduation. Irish universities assess 12th standard PCB merit (typically 85%\u201390%+), personal statements, and interviews."}, {"question": "How are Irish medical degrees recognized in the UK and USA?", "answer": "Irish medical degrees are directly recognized by the UK General Medical Council (GMC). Furthermore, Irish medical schools have a storied history of placing graduates into top US residency programs through the USMLE and Canadian residency through CaRMS."}, {"question": "Can students work part-time while studying medicine in Ireland?", "answer": "Yes. International students on a Stamp 2 student visa are legally permitted to work up to 20 hours per week during academic terms and full-time (up to 40 hours per week) during official holiday periods at a minimum wage of \u20ac12.70 per hour."}, {"question": "How does MBBS.NET assist students targeting medical study in Ireland?", "answer": "MBBS.NET oversees university shortlisting, personal statement and CV perfection, MMI interview coaching, Irish Stamp 2 visa processing, and non-collateral education loan sanctions."}],
  },
  'latvia': {
    name: "Latvia",
    slug: "latvia",
    flag: "\ud83c\uddf1\ud83c\uddfb",
    accreditationBody: "AIC (Latvian Quality Agency), WFME, WDOMS, GMC & NMC Recognized",
    entranceExam: "12th PCB Merit + Interview / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Latvia?",
    heroP1: "Latvia has become one of Northern Europe's top destinations for medical study, with Riga Stradi\u0146\u0161 University (RSU) educating over 2,600 international medical students from Germany, Sweden, Norway, and India.",
    heroP2: "Latvian medical degrees are accredited under European Union Directive 2005/36/EC, ensuring an unrestricted European medical license valid for clinical practice across all 27 EU member states, Scandinavia, and the UK.",
    heroP3: "RSU features the state-of-the-art Medical Education Technology Centre (MITC), offering 3D virtual dissection, high-fidelity patient simulation, and bedside clinical rounds across Riga East Clinical University Hospital.",
    heroP4: "With affordable tuition fees (\u20ac12,500\u2013\u20ac15,000/year), low living expenses, and full recognition by GMC, USMLE, and NMC, Latvia delivers Scandinavian-standard clinical education at competitive European costs.",
    panoramicImg: "/banner-destination/latvia.png",
    panoramicText: "Latvia offers a pristine Baltic student experience in the art-nouveau capital of Riga. International medical students train in advanced simulation hospitals, benefit from small clinical group sizes (1:8 staff ratio), and enjoy clean, safe European student living.",
    highlights: ["Riga Stradi\u0146\u0161 University (RSU) hosts over 2,600 international medical students", "Automatic mutual recognition of medical license across all 27 European Union nations", "100% English-medium 6-year Medical Doctor (MD) curriculum with extensive hospital rounds", "Modern Medical Education Technology Centre (MITC) with 3D virtual anatomical dissection", "Full accreditation by AIC, WFME, GMC (UK), ECFMG (USA), and recognized by NMC (India)", "Clinical hospital rotations at Riga East Clinical University Hospital with 2,000+ beds", "Affordable European tuition (\u20ac12,500\u2013\u20ac15,000/year) with transparent semester fees", "Low Baltic cost of living (\u20ac450\u2013\u20ac700/month) with subsidized student residences", "Direct eligibility to sit for USMLE (USA), GMC UKMLA/PLAB (UK), and NMC NExT (India)", "Direct progression to European medical residency and specialist physician training"],
    dreamTitle: "Everything you need for your Latvia Dream",
    dreamSubtext: "Download free Latvian medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Latvia",
    programsIntro: "Explore AIC and WFME-accredited 6-year English Medical Doctor (MD) programs at Riga Stradi\u0146\u0161 University (RSU) and University of Latvia. Offering comprehensive clinical rotations and direct European licensure.",
    programs: buildProgramsForCountry("Latvia"),
    universitiesTitle: "Top Medical Universities in Latvia",
    universitiesIntro: "Explore verified Latvian medical faculties featuring Northern Europe's leading clinical skills simulation centres and premier hospital networks.",
    universities: buildUniversitiesForCountry("Latvia"),
    midBannerPitch: "Top Baltic-Accredited Latvian Medical Schools are your priority? It's ours too! Get 100% free guidance for RSU admissions, transcript evaluation, and Latvian residence permit filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Latvia is highly affordable compared to Western European nations. RSU student residences in Riga cost \u20ac180 to \u20ac350 per month, and public transport, meals, and utilities are very reasonably priced.",
    livingCostsColHeader: "Latvian University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (RSU Dormitory / Private Flat)", "londonGbp": "\u20ac320 \u2013 \u20ac550", "outerLondonGbp": "\u20ac180 \u2013 \u20ac350", "inrEstimate": "\u20b916,200 \u2013 \u20b931,500 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "\u20ac200 \u2013 \u20ac320", "outerLondonGbp": "\u20ac150 \u2013 \u20ac240", "inrEstimate": "\u20b913,500 \u2013 \u20b921,600 / mo"}, {"category": "Local Public Transport (R\u012bgas Satiksme Student Card)", "londonGbp": "\u20ac16 \u2013 \u20ac30", "outerLondonGbp": "\u20ac12 \u2013 \u20ac22", "inrEstimate": "\u20b91,100 \u2013 \u20b92,000 / mo"}, {"category": "Utilities, Heating, Electricity & Fast Fiber Internet", "londonGbp": "\u20ac60 \u2013 \u20ac100", "outerLondonGbp": "\u20ac45 \u2013 \u20ac75", "inrEstimate": "\u20b94,000 \u2013 \u20b96,750 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "\u20ac35 \u2013 \u20ac70", "outerLondonGbp": "\u20ac25 \u2013 \u20ac50", "inrEstimate": "\u20b92,250 \u2013 \u20b94,500 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "\u20ac80 \u2013 \u20ac160", "outerLondonGbp": "\u20ac60 \u2013 \u20ac110", "inrEstimate": "\u20b95,400 \u2013 \u20b99,900 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac711 \u2013 \u20ac1,230", "outerLondonGbp": "\u20ac472 \u2013 \u20ac847", "inrEstimate": "\u20b942,500 \u2013 \u20b976,200 / mo"}, {"category": "Official Latvian Student Visa Financial Capacity Proof", "londonGbp": "\u20ac6,000 / year", "outerLondonGbp": "\u20ac6,000 / year", "inrEstimate": "\u20b95.4 Lakhs / yr (Office of Citizenship OCMA)"}],
    faqs: [{"question": "How widely recognized is a medical degree from Riga Stradi\u0146\u0161 University?", "answer": "RSU is one of Northern Europe's most respected medical universities, with over 30% of its student body originating from Germany, Sweden, and Norway. Its medical degree is recognized across the European Union, the UK GMC, the US ECFMG, and NMC India."}, {"question": "Is NEET mandatory for Indian medical applicants targeting Latvia?", "answer": "Yes, Indian students must qualify NEET under National Medical Commission regulations to practice in India upon graduation. RSU evaluates applicants on 12th standard PCB marks, English proficiency, and personal statements."}, {"question": "What is the duration and structure of the medical program in Latvia?", "answer": "The Medical Doctor (MD) program lasts 6 years (12 semesters). Pre-clinical biomedical subjects occupy years 1 and 2, followed by 4 years of clinical hospital clerkships in university teaching hospitals in Riga."}, {"question": "Can graduates practice across the European Union after graduating from Latvia?", "answer": "Yes! Because Latvia is an EU member state, the medical degree complies with EU Directive 2005/36/EC, allowing graduates to practice across all 27 EU member countries without taking local licensing conversion exams."}, {"question": "What are the average living expenses for students in Riga, Latvia?", "answer": "Riga is an affordable European capital. Most international students spend between \u20ac450 and \u20ac750 per month, covering housing in modern university student residences, groceries, transport, and utilities."}, {"question": "How does MBBS.NET assist students with Latvian medical admissions?", "answer": "MBBS.NET oversees university application handling, certified translations, academic equivalence verification with the Latvian Academic Information Centre (AIC), student visa filing, and hostel placement."}],
  },
  'lithuania': {
    name: "Lithuania",
    slug: "lithuania",
    flag: "\ud83c\uddf1\ud83c\uddf9",
    accreditationBody: "SKVC (Lithuanian Quality Agency), WFME, GMC & NMC Recognized",
    entranceExam: "Faculty Entrance Examination in Bio/Chem / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Lithuania?",
    heroP1: "Lithuania offers elite medical education in Northern Europe, anchored by two world-renowned research faculties: Lithuanian University of Health Sciences (LSMU Kaunas) and Vilnius University.",
    heroP2: "Lithuanian medical degrees comply with European Union Directive 2005/36/EC, granting an unrestricted European medical license valid for practice across all 27 EU member states, Germany, and the UK.",
    heroP3: "LSMU Kaunas is home to Kauno Klinikos, the largest medical hospital in the Baltic states with over 2,200 beds and specialized surgical centres. Students learn through modern Problem-Based Learning (PBL) Scandinavian methodology.",
    heroP4: "With affordable tuition fees (\u20ac12,000\u2013\u20ac14,000/year), low living expenses, and full recognition by GMC, USMLE, and NMC, Lithuania is a top choice for doctors seeking clinical excellence.",
    panoramicImg: "/banner-destination/lithuania.png",
    panoramicText: "Lithuania blends historic Baltic architectural charm in Vilnius and Kaunas with cutting-edge medical simulation. International students train in massive hospital complexes with 2,200+ beds, small clinical tutorial groups, and safe European student communities.",
    highlights: ["LSMU Kaunas: The largest biomedical university and healthcare complex in the Baltic states", "Kauno Klinikos hospital with over 2,200 beds and advanced clinical trauma & surgery units", "Automatic mutual recognition of medical license across all 27 European Union member states", "100% English-medium 6-year Medical Doctor (MSc in Health Sciences, MD) curriculum", "Problem-Based Learning (PBL) Scandinavian teaching methodology with early patient rounds", "Full accreditation by SKVC, WFME, GMC (UK), ECFMG (USA), and recognized by NMC (India)", "Direct eligibility for GMC registration (UKMLA/PLAB), USMLE (USA), and NMC NExT (India)", "Affordable European tuition fees (\u20ac12,000\u2013\u20ac14,000/year) with transparent payment schedules", "Low Baltic cost of living (\u20ac450\u2013\u20ac700/month) with modern university dormitories", "Direct progression into European medical residency and specialist clinical doctor training"],
    dreamTitle: "Everything you need for your Lithuania Dream",
    dreamSubtext: "Download free Lithuanian medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Lithuania",
    programsIntro: "Explore SKVC and WFME-accredited 6-year English Medical Doctor (MD) programs at Lithuanian University of Health Sciences (LSMU Kaunas) and Vilnius University. Featuring extensive hospital clerkships and European licensure.",
    programs: buildProgramsForCountry("Lithuania"),
    universitiesTitle: "Top Medical Universities in Lithuania",
    universitiesIntro: "Explore verified Lithuanian medical faculties featuring massive hospital complexes, Scandinavian PBL curriculum, and high European licensing success.",
    universities: buildUniversitiesForCountry("Lithuania"),
    midBannerPitch: "Top EU-Accredited Lithuanian Medical Schools are your priority? It's ours too! Get 100% free guidance for LSMU & Vilnius University entrance prep, admissions, and Lithuanian residence permit filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Lithuania is very economical. University dormitories in Kaunas and Vilnius cost between \u20ac150 and \u20ac300 per month, while public transit and dining are among the lowest priced in the European Union.",
    livingCostsColHeader: "Lithuanian University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (University Dormitory / Shared Flat)", "londonGbp": "\u20ac300 \u2013 \u20ac550", "outerLondonGbp": "\u20ac160 \u2013 \u20ac320", "inrEstimate": "\u20b914,400 \u2013 \u20b928,800 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "\u20ac200 \u2013 \u20ac320", "outerLondonGbp": "\u20ac150 \u2013 \u20ac240", "inrEstimate": "\u20b913,500 \u2013 \u20b921,600 / mo"}, {"category": "Local Public Transport (Student Transit Card)", "londonGbp": "\u20ac15 \u2013 \u20ac30", "outerLondonGbp": "\u20ac10 \u2013 \u20ac20", "inrEstimate": "\u20b9900 \u2013 \u20b91,800 / mo"}, {"category": "Utilities, Heating, Electricity & Fast Fiber Internet", "londonGbp": "\u20ac60 \u2013 \u20ac100", "outerLondonGbp": "\u20ac45 \u2013 \u20ac75", "inrEstimate": "\u20b94,000 \u2013 \u20b96,750 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "\u20ac35 \u2013 \u20ac70", "outerLondonGbp": "\u20ac25 \u2013 \u20ac50", "inrEstimate": "\u20b92,250 \u2013 \u20b94,500 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "\u20ac80 \u2013 \u20ac160", "outerLondonGbp": "\u20ac55 \u2013 \u20ac110", "inrEstimate": "\u20b94,950 \u2013 \u20b99,900 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac690 \u2013 \u20ac1,230", "outerLondonGbp": "\u20ac445 \u2013 \u20ac815", "inrEstimate": "\u20b940,050 \u2013 \u20b973,350 / mo"}, {"category": "Official Lithuanian Student Visa Financial Capacity Proof", "londonGbp": "\u20ac5,500 / year", "outerLondonGbp": "\u20ac5,500 / year", "inrEstimate": "\u20b94.9 Lakhs / yr (Migration Dept TRP)"}],
    faqs: [{"question": "How large is the teaching hospital at Lithuanian University of Health Sciences (LSMU)?", "answer": "LSMU's teaching hospital, Kauno Klinikos, is the largest medical institution in the Baltic States, featuring over 2,200 beds, 38 clinical departments, and performing over 70,000 surgical operations each year, giving students unmatched clinical exposure."}, {"question": "Is the Lithuanian medical qualification recognized across Europe and the UK?", "answer": "Yes! Lithuania is an EU member state and its medical degree complies with EU Directive 2005/36/EC. Graduates receive automatic recognition across all 27 EU countries and are eligible for General Medical Council (GMC) registration in the UK."}, {"question": "Is NEET mandatory for Indian medical aspirants targeting Lithuania?", "answer": "Yes. Indian students must qualify NEET under National Medical Commission regulations to practice in India upon graduation. LSMU and Vilnius University also conduct an online entrance exam covering Biology and Chemistry."}, {"question": "What teaching methodology is used in Lithuanian medical faculties?", "answer": "Lithuania utilizes modern Problem-Based Learning (PBL) adopted from Scandinavian medical schools, emphasizing clinical diagnostic reasoning, small group case discussions, and hands-on clinical simulation alongside bedside hospital training."}, {"question": "What is the average cost of living for international students in Lithuania?", "answer": "Lithuania is among the most cost-effective countries in Europe. Most international students in Kaunas or Vilnius live comfortably on \u20ac450 to \u20ac700 per month, covering housing, groceries, transport, and utilities."}, {"question": "How does MBBS.NET assist students with Lithuanian medical admissions?", "answer": "MBBS.NET provides entrance examination coaching in Biology and Chemistry, certified document apostille, submission to SKVC, Lithuanian Temporary Residence Permit (TRP) processing, and on-ground accommodation placement."}],
  },
  'malaysia': {
    name: "Malaysia",
    slug: "malaysia",
    flag: "\ud83c\uddf2\ud83c\uddfe",
    accreditationBody: "MQA, MMC (Malaysian Medical Council), GMC & AMC Recognized",
    entranceExam: "12th PCB Merit 80%+ / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Malaysia?",
    heroP1: "Malaysia has established itself as Asia's premier international education hub, hosting official branch campuses of top British and Australian medical faculties alongside prestigious national institutions.",
    heroP2: "Students can earn identical medical qualifications from world-renowned institutions\u2014such as Newcastle University Medicine Malaysia (NUMed UK) and Monash University Malaysia (Australia)\u2014at 60% lower tuition and living costs.",
    heroP3: "Medical programs in Malaysia are accredited by the Malaysian Medical Council (MMC), MQA, General Medical Council (GMC UK), Australian Medical Council (AMC), and recognized by NMC India and WHO.",
    heroP4: "With English as the universal language of medical instruction and healthcare, ultra-modern tertiary teaching hospitals, and close proximity to India, Malaysia delivers an elite British or Australian medical degree.",
    panoramicImg: "/banner-destination/malaysia.png",
    panoramicText: "Malaysia offers a cosmopolitan, modern Asian educational hub with world-class medical infrastructure in Kuala Lumpur, Johor Bahru, and Penang. International students study in 100% English medium, train in multi-specialty hospitals, and enjoy safe, affordable multicultural living.",
    highlights: ["Earn an identical UK (Newcastle NUMed) or Australian (Monash) MBBS degree at 60% lower tuition", "Accredited by Malaysian Medical Council (MMC), MQA, GMC (UK), AMC (Australia), and NMC (India)", "100% English-medium curriculum with English universally spoken across healthcare systems", "Training in multi-specialty tertiary teaching hospitals with diverse clinical case exposure", "Direct eligibility for GMC registration (UK) and Australian Medical Council pathways", "Very affordable living costs (RM 1,800\u2013RM 2,800 / \u20b935,000\u2013\u20b955,000 per month)", "Close geographical proximity to India with short direct flights from major Indian cities", "Safe, modern multicultural society with exceptional transportation infrastructure", "Over 100,000 international students studying across Malaysian higher education campuses", "Direct eligibility to take USMLE (USA), GMC UKMLA/PLAB (UK), and NMC NExT (India)"],
    dreamTitle: "Everything you need for your Malaysia Dream",
    dreamSubtext: "Download free Malaysian medical admissions guides curated by our senior Asian medical admissions advisors.",
    programsTitle: "Top MBBS Programs to Study in Malaysia",
    programsIntro: "Explore MMC and MQA-accredited MBBS and MD degrees across Newcastle University Medicine Malaysia, Monash University, IMU University, and Manipal University College Malaysia. Featuring British and Australian medical curricula.",
    programs: buildProgramsForCountry("Malaysia"),
    universitiesTitle: "Top Medical Universities in Malaysia",
    universitiesIntro: "Explore verified Malaysian medical faculties featuring international branch campuses, multi-specialty hospital networks, and premier global licensing credentials.",
    universities: buildUniversitiesForCountry("Malaysia"),
    midBannerPitch: "Top International Medical Schools in Malaysia are your priority? It's ours too! Get 100% free guidance for NUMed, Monash & IMU admissions, visa approvals via EMGS, and scholarship grants.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Malaysia offers outstanding value for money. Modern student condominiums with swimming pools and gyms cost between RM 600 and RM 1,200 per month, while delicious dining and transit are remarkably inexpensive.",
    livingCostsColHeader: "Malaysian University Cities (MYR)",
    livingCosts: [{"category": "Student Accommodation (Serviced Condo / Campus Dorm)", "londonGbp": "RM 1,000 \u2013 RM 1,600", "outerLondonGbp": "RM 600 \u2013 RM 1,100", "inrEstimate": "\u20b911,500 \u2013 \u20b921,000 / mo"}, {"category": "Food, Groceries & Asian / Western Dining", "londonGbp": "RM 700 \u2013 RM 1,100", "outerLondonGbp": "RM 500 \u2013 RM 850", "inrEstimate": "\u20b99,500 \u2013 \u20b916,000 / mo"}, {"category": "Local Public Transport (RapidKL Transit / Grab)", "londonGbp": "RM 150 \u2013 RM 250", "outerLondonGbp": "RM 100 \u2013 RM 180", "inrEstimate": "\u20b91,900 \u2013 \u20b93,400 / mo"}, {"category": "Utilities, Air Conditioning, Water & Fiber Wi-Fi", "londonGbp": "RM 200 \u2013 RM 320", "outerLondonGbp": "RM 140 \u2013 RM 240", "inrEstimate": "\u20b92,700 \u2013 \u20b94,600 / mo"}, {"category": "Books, Clinical Scrubs & Diagnostic Gear", "londonGbp": "RM 100 \u2013 RM 200", "outerLondonGbp": "RM 70 \u2013 RM 140", "inrEstimate": "\u20b91,350 \u2013 \u20b92,700 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "RM 250 \u2013 RM 450", "outerLondonGbp": "RM 180 \u2013 RM 300", "inrEstimate": "\u20b93,400 \u2013 \u20b95,700 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "RM 2,400 \u2013 RM 3,920", "outerLondonGbp": "RM 1,590 \u2013 RM 2,810", "inrEstimate": "\u20b930,350 \u2013 \u20b953,400 / mo"}, {"category": "Official Education Malaysia Global Services (EMGS) Proof", "londonGbp": "RM 15,000 / year", "outerLondonGbp": "RM 15,000 / year", "inrEstimate": "\u20b92.8 Lakhs / yr (EMGS Student Pass)"}],
    faqs: [{"question": "Can I obtain a UK or Australian medical degree in Malaysia?", "answer": "Yes! Newcastle University Medicine Malaysia (NUMed) awards the exact same GMC-accredited MBBS degree as Newcastle University UK. Similarly, Monash University Malaysia awards the exact same AMC-accredited BMedSci/MD degree as Monash Australia, at roughly 60% lower tuition fees."}, {"question": "Is NEET mandatory for Indian students studying medicine in Malaysia?", "answer": "Yes. Qualifying NEET is mandatory under National Medical Commission regulations for Indian citizens wishing to practice in India upon graduation. Malaysian faculties also require strong 12th PCB marks (typically 80%+)."}, {"question": "What is the medium of instruction for medicine in Malaysia?", "answer": "The entire curriculum\u2014lectures, practicals, exams, and clinical hospital rotations\u2014is conducted 100% in English. English is the primary language of healthcare and commerce across Malaysia."}, {"question": "Are Malaysian medical degrees recognized by the UK General Medical Council (GMC)?", "answer": "Yes. Branch campuses like NUMed carry direct GMC primary medical qualification status. National institutions like IMU and Manipal University College Malaysia are listed in WDOMS and qualify for GMC registration pathways."}, {"question": "What are the living expenses for an international student in Malaysia?", "answer": "Malaysia is one of the most cost-effective countries in Asia. Students live comfortably on RM 1,600 to RM 2,600 per month (approx. \u20b930,000 to \u20b950,000), covering condominium housing, food, and transport."}, {"question": "How does MBBS.NET assist students targeting medical study in Malaysia?", "answer": "MBBS.NET oversees university application handling, scholarship profiling, Education Malaysia Global Services (EMGS) visa approval letter (VAL) processing, and on-arrival hostel arrangements."}],
  },
  'malta': {
    name: "Malta",
    slug: "malta",
    flag: "\ud83c\uddf2\ud83c\uddf9",
    accreditationBody: "MFHEA, GMC, WFME & NMC Recognized",
    entranceExam: "UCAT / NEET / High School PCB",
    heroTitle: "Why Study Medicine & Higher Education in Malta?",
    heroP1: "Malta offers an extraordinary European medical education, combining a prestigious British medical curriculum with sunny Mediterranean island living.",
    heroP2: "Queen Mary University of London (QMUL) Malta Campus delivers the world-renowned Barts and The London 5-year MBBS curriculum in Malta. Graduates receive a primary medical qualification awarded by QMUL UK, fully accredited by the UK General Medical Council (GMC).",
    heroP3: "Students train at state-of-the-art clinical facilities, including the Gozo General Hospital and the 1,000-bed Mater Dei Hospital in Msida, enjoying early clinical patient exposure from Year 1.",
    heroP4: "With English as an official national language, full European Union mobility, and direct progression into the UK NHS 2-Year Foundation Training Programme, Malta provides an elite medical pathway.",
    panoramicImg: "/banner-destination/malta.png",
    panoramicText: "Malta is an English-speaking European island archipelago boasting 300 days of sunshine, historic fortified cities, and advanced British medical education. Students study the British GMC curriculum at QMUL Malta, train in modern simulation labs, and enjoy high safety and vibrant European island living.",
    highlights: ["Earn a prestigious Queen Mary University of London (QMUL) UK MBBS degree in Malta", "Direct accreditation by the UK General Medical Council (GMC) as a primary medical qualification", "Direct entry eligibility into the UK 2-Year NHS Foundation Training Programme (FY1 & FY2)", "Official national language is English: 100% of lectures, exams & hospital rounds in English", "Full European Union recognition under EU Directive 2005/36/EC across all 27 EU nations", "Extensive clinical bedside training at Mater Dei Hospital (1,000 beds) and Gozo Hospital", "Safe, sun-drenched Mediterranean lifestyle with over 300 days of annual sunshine", "High-tech anatomy dissection suites and state-of-the-art medical simulation laboratories", "Direct eligibility to take USMLE (USA), GMC UKMLA (UK), and NMC NExT (India)", "Generous student discounts on public buses (which are free for registered residents!)"],
    dreamTitle: "Everything you need for your Malta Dream",
    dreamSubtext: "Download free Malta medical admissions guides curated by our senior British & European medical education advisors.",
    programsTitle: "Top MBBS Programs to Study in Malta",
    programsIntro: "Explore GMC and MFHEA-accredited 5-year Medicine MBBS programs at Queen Mary University of London (QMUL) Malta Campus and the University of Malta. Featuring British medical curriculum and direct NHS Foundation eligibility.",
    programs: buildProgramsForCountry("Malta"),
    universitiesTitle: "Top Medical Universities in Malta",
    universitiesIntro: "Explore verified Maltese medical faculties featuring British medical accreditation, advanced clinical teaching hospitals, and high international residency placement rates.",
    universities: buildUniversitiesForCountry("Malta"),
    midBannerPitch: "Top UK-Accredited Medical Schools in Malta are your priority? It's ours too! Get 100% free guidance for QMUL Malta admissions, UCAT coaching, and Malta student visa processing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Malta is comfortable and affordable. International students enjoy clean island living with modern shared apartments. Public bus transport is free for registered student residents holding a personalised Tallinja card.",
    livingCostsColHeader: "Maltese University Towns (EUR)",
    livingCosts: [{"category": "Student Accommodation (Shared Apartment / Student Residence)", "londonGbp": "\u20ac450 \u2013 \u20ac750", "outerLondonGbp": "\u20ac350 \u2013 \u20ac580", "inrEstimate": "\u20b931,500 \u2013 \u20b952,000 / mo"}, {"category": "Food, Mediterranean Groceries & Dining", "londonGbp": "\u20ac240 \u2013 \u20ac380", "outerLondonGbp": "\u20ac190 \u2013 \u20ac290", "inrEstimate": "\u20b917,100 \u2013 \u20b926,100 / mo"}, {"category": "Local Public Transport (Tallinja Card - Free for registered residents!)", "londonGbp": "\u20ac10 \u2013 \u20ac25", "outerLondonGbp": "\u20ac0 \u2013 \u20ac15", "inrEstimate": "\u20b90 \u2013 \u20b91,350 / mo"}, {"category": "Utilities, Electricity, Water & High-Speed Wi-Fi", "londonGbp": "\u20ac70 \u2013 \u20ac120", "outerLondonGbp": "\u20ac50 \u2013 \u20ac90", "inrEstimate": "\u20b94,500 \u2013 \u20b98,100 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Supplies", "londonGbp": "\u20ac40 \u2013 \u20ac80", "outerLondonGbp": "\u20ac30 \u2013 \u20ac60", "inrEstimate": "\u20b92,700 \u2013 \u20b95,400 / mo"}, {"category": "Leisure, Diving, Beach Activities & Personal Expenses", "londonGbp": "\u20ac100 \u2013 \u20ac200", "outerLondonGbp": "\u20ac70 \u2013 \u20ac140", "inrEstimate": "\u20b96,300 \u2013 \u20b912,600 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac910 \u2013 \u20ac1,555", "outerLondonGbp": "\u20ac690 \u2013 \u20ac1,175", "inrEstimate": "\u20b962,100 \u2013 \u20b91,05,750 / mo"}, {"category": "Official Malta Student Visa Financial Capacity Proof", "londonGbp": "\u20ac8,000 / year", "outerLondonGbp": "\u20ac8,000 / year", "inrEstimate": "\u20b97.2 Lakhs / yr (Identity Malta Agency)"}],
    faqs: [{"question": "Is the MBBS from Queen Mary University of London (QMUL) Malta identical to the UK degree?", "answer": "Yes! QMUL Malta delivers the exact same curriculum as Barts and The London School of Medicine in the UK. Graduates are awarded a Bachelor of Medicine, Bachelor of Surgery (MBBS) degree by Queen Mary University of London, directly accredited by the UK General Medical Council (GMC)."}, {"question": "Are QMUL Malta graduates eligible for the UK Foundation Programme (FY1 & FY2)?", "answer": "Yes! Graduates of QMUL Malta are eligible to apply directly for the 2-Year NHS Foundation Training Programme (FY1 & FY2) in the UK through the UK Foundation Programme Office (UKFPO), earning paid starting doctor salaries of \u00a332,398\u2013\u00a337,303+."}, {"question": "Is English the medium of instruction in Malta?", "answer": "Yes. English is an official national language of Malta. All lectures, examinations, patient hospital interactions, and textbooks are 100% in English."}, {"question": "Is NEET mandatory for Indian students studying medicine in Malta?", "answer": "Yes, under NMC regulations, qualifying NEET is mandatory for Indian citizens intending to practice in India upon graduation. Admission also considers 12th standard PCB marks, UCAT, and an interview."}, {"question": "What is the cost of living for international students in Malta?", "answer": "Most international students in Malta spend between \u20ac700 and \u20ac1,100 per month, covering modern apartment accommodation, Mediterranean groceries, and personal expenses. Public bus transport is free for registered residents."}, {"question": "How does MBBS.NET assist students targeting medical study in Malta?", "answer": "MBBS.NET oversees UCAS/direct application processing, UCAT preparation, MMI interview practice, Identity Malta student visa filing, and on-ground housing coordination."}],
  },
  'new-zealand': {
    name: "New Zealand",
    slug: "new-zealand",
    flag: "\ud83c\uddf3\ud83c\uddff",
    accreditationBody: "MCNZ, AMC (Australian Medical Council) & WHO Recognized",
    entranceExam: "UCAT ANZ / First Year Health Sciences / NEET",
    heroTitle: "Why Study Medicine & Higher Education in New Zealand?",
    heroP1: "New Zealand is renowned worldwide for its pristine natural environment, unparalleled safety, and two world-top 100 medical faculties: the University of Auckland and the University of Otago.",
    heroP2: "Medical degrees in New Zealand (MB ChB) are accredited by the Medical Council of New Zealand (MCNZ) and the Australian Medical Council (AMC), allowing graduates direct practice reciprocity across both New Zealand and Australia.",
    heroP3: "Students undergo hands-on apprentice clinical rotations across public district health boards, gaining extensive bedside patient experience, community health exposure, and clinical research mentorship.",
    heroP4: "With prioritized medical post-study work visa rights, pathway to New Zealand Permanent Residency, and starting junior doctor salaries of NZ$75,000 to NZ$90,000+, New Zealand is a premier destination for healthcare careers.",
    panoramicImg: "/banner-destination/new-zealand.png",
    panoramicText: "New Zealand provides an awe-inspiring study setting with the highest quality of living ratings globally. Medical students train in modern university teaching hospitals in Auckland, Dunedin, Christchurch, and Wellington, benefiting from direct apprentice mentorship and clinical excellence.",
    highlights: ["University of Auckland & University of Otago ranked in the world's top 100 for Medicine", "Accredited jointly by the Medical Council of New Zealand (MCNZ) and Australian Medical Council (AMC)", "Automatic mutual reciprocity to practice medicine across both New Zealand and Australia", "High graduate junior doctor starting salaries (NZ$75,000\u2013NZ$90,000+ for intern doctors)", "Hands-on clinical apprentice model across public district health board hospitals", "Ranked among the top 3 safest and least corrupt nations in the world", "Prioritized pathways to New Zealand Permanent Residency via Green List Healthcare streams", "Generous post-study work rights (up to 3 years) for degree graduates", "Direct eligibility to take USMLE (USA), GMC UKMLA (UK), and NMC NExT (India)", "Part-time student work permitted up to 20 hours per week during terms at NZ$23.15/hour"],
    dreamTitle: "Everything you need for your New Zealand Dream",
    dreamSubtext: "Download free New Zealand medical admissions guides curated by our senior healthcare education advisors.",
    programsTitle: "Top MB ChB Programs to Study in New Zealand",
    programsIntro: "Explore MCNZ and AMC-accredited Bachelor of Medicine and Bachelor of Surgery (MB ChB) degrees at the University of Auckland and University of Otago. Offering world-class clinical hospital training and Australia-New Zealand practice reciprocity.",
    programs: buildProgramsForCountry("New Zealand"),
    universitiesTitle: "Top Medical Universities in New Zealand",
    universitiesIntro: "Explore verified New Zealand medical faculties with world-leading academic reputations, modern clinical research institutes, and direct Australian medical reciprocity.",
    universities: buildUniversitiesForCountry("New Zealand"),
    midBannerPitch: "Top World-Ranked New Zealand Medical Schools are your priority? It's ours too! Get 100% free guidance for Auckland & Otago admissions, UCAT ANZ coaching, and New Zealand Student Visa filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in New Zealand provides an exceptional quality of life. Student flats in Dunedin, Christchurch, and outer Auckland are reasonably priced, and student transport discounts and part-time earnings help students manage daily budgets.",
    livingCostsColHeader: "New Zealand University Cities (NZD)",
    livingCosts: [{"category": "Student Accommodation (University Halls / Shared Flatting)", "londonGbp": "NZ$ 1,100 \u2013 NZ$ 1,700", "outerLondonGbp": "NZ$ 750 \u2013 NZ$ 1,250", "inrEstimate": "\u20b938,000 \u2013 \u20b964,000 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "NZ$ 380 \u2013 NZ$ 580", "outerLondonGbp": "NZ$ 300 \u2013 NZ$ 450", "inrEstimate": "\u20b915,500 \u2013 \u20b923,000 / mo"}, {"category": "Local Public Transport (Student Transit Card)", "londonGbp": "NZ$ 130 \u2013 NZ$ 190", "outerLondonGbp": "NZ$ 90 \u2013 NZ$ 140", "inrEstimate": "\u20b94,600 \u2013 \u20b97,200 / mo"}, {"category": "Utilities, Electricity, Heating & High-Speed Fiber", "londonGbp": "NZ$ 150 \u2013 NZ$ 240", "outerLondonGbp": "NZ$ 110 \u2013 NZ$ 180", "inrEstimate": "\u20b95,600 \u2013 \u20b99,200 / mo"}, {"category": "Books, Clinical Scrubs & Diagnostic Gear", "londonGbp": "NZ$ 80 \u2013 NZ$ 150", "outerLondonGbp": "NZ$ 60 \u2013 NZ$ 110", "inrEstimate": "\u20b93,100 \u2013 \u20b95,600 / mo"}, {"category": "Leisure, Outdoor Adventures & Personal Expenses", "londonGbp": "NZ$ 160 \u2013 NZ$ 280", "outerLondonGbp": "NZ$ 110 \u2013 NZ$ 200", "inrEstimate": "\u20b95,600 \u2013 \u20b910,200 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "NZ$ 2,000 \u2013 NZ$ 3,140", "outerLondonGbp": "NZ$ 1,420 \u2013 NZ$ 2,330", "inrEstimate": "\u20b972,400 \u2013 \u20b91,19,200 / mo"}, {"category": "Official New Zealand Student Visa Financial Capacity Proof", "londonGbp": "NZ$ 20,000 / year", "outerLondonGbp": "NZ$ 20,000 / year", "inrEstimate": "\u20b910.2 Lakhs / yr (Immigration New Zealand)"}],
    faqs: [{"question": "Can New Zealand medical graduates practice in Australia without exams?", "answer": "Yes! Degrees from the University of Auckland and the University of Otago are accredited by the Australian Medical Council (AMC) jointly with MCNZ. Graduates can register directly with the Medical Board of Australia and take up intern doctor positions in Australia."}, {"question": "How does admission to medicine work in New Zealand?", "answer": "Students typically enter through a competitive First Year Health Sciences (FYHS at Otago) or Bachelor of Health Sciences / Biomedical Science (BHSc/BSc at Auckland), where selection into the 5-year professional MB ChB program is determined by first-year academic grades, UCAT ANZ scores, and an interview."}, {"question": "Is NEET mandatory for Indian citizens studying medicine in New Zealand?", "answer": "Yes. Qualifying NEET is mandatory under National Medical Commission regulations for Indian citizens wishing to practice in India upon graduation."}, {"question": "What starting salaries do junior doctors earn in New Zealand?", "answer": "First-year House Officers (intern doctors) in New Zealand public hospitals earn starting salaries of NZ$75,000 to NZ$90,000+ per year, which increases significantly with on-call shifts and progressing clinical years."}, {"question": "What post-study work rights do medical graduates receive in New Zealand?", "answer": "Graduates receive a 3-Year Post-Study Work Visa, allowing them to complete their junior doctor rotations, and are eligible for fast-track New Zealand Permanent Residency under the Green List Tier 1 Healthcare pathway."}, {"question": "How does MBBS.NET assist students targeting medical study in New Zealand?", "answer": "MBBS.NET oversees university application profiling, UCAT ANZ test preparation, MMI interview practice, New Zealand Student Visa processing, and pre-departure clinical orientation."}],
  },
  'poland': {
    name: "Poland",
    slug: "poland",
    flag: "\ud83c\uddf5\ud83c\uddf1",
    accreditationBody: "PKA (Polish Accreditation Committee), WFME, GMC & NMC Recognized",
    entranceExam: "Faculty Entrance Interview (Bio/Chem) / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Poland?",
    heroP1: "Poland is one of Europe's most established and successful medical education destinations, with over three decades of experience graduating international medical doctors in English.",
    heroP2: "Premier universities\u2014such as Jagiellonian University Medical College (established in 1364), Medical University of Gda\u0144sk, and Medical University of \u0141\u00f3d\u017a\u2014offer 6-year English Doctor of Medicine (MD) degrees accredited by PKA, WFME, and compliant with EU Directive 2005/36/EC.",
    heroP3: "Students benefit from small clinical group sizes (1:6 teacher-to-student ratio), classical cadaveric dissection, and clinical hospital clerkships in modern university hospital centres treating high clinical case volumes.",
    heroP4: "With affordable tuition fees (\u20ac11,000\u2013\u20ac14,000/year), low living expenses, and full recognition by GMC (UK), USMLE (USA), and NMC (India), Poland is a proven destination for aspiring physicians.",
    panoramicImg: "/banner-destination/poland.png",
    panoramicText: "Poland offers vibrant historic student cities like Krak\u00f3w, Gda\u0144sk, and \u0141\u00f3d\u017a with rich European culture and modern medical infrastructure. International medical students study in 100% English cohorts, train in high-tech simulation hospitals, and enjoy safe, affordable central European student life.",
    highlights: ["Jagiellonian University Medical College founded in 1364: Central Europe's premier medical faculty", "Automatic mutual recognition of medical license across all 27 European Union member states", "Over 30 years of experience graduating international medical doctors in 100% English medium", "Full compliance with EU Directive 2005/36/EC, GMC (UK), and USMLE (USA) criteria", "Low student-to-teacher ratio (1:6) ensuring intensive bedside clinical hospital instruction", "Modern anatomical dissection suites, high-fidelity patient simulation, and robotic surgery labs", "Affordable European tuition fees (\u20ac11,000\u2013\u20ac14,000/year) with fixed semester instalments", "Low central European cost of living (\u20ac450\u2013\u20ac700/month) with subsidized university dormitories", "Direct eligibility for GMC registration (UKMLA/PLAB), USMLE (USA), and NMC NExT (India)", "Direct progression to European medical residency and specialist clinical doctor training"],
    dreamTitle: "Everything you need for your Poland Dream",
    dreamSubtext: "Download free Polish medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Poland",
    programsIntro: "Explore PKA and WFME-accredited 6-year English Doctor of Medicine (MD) programs across Jagiellonian University, Medical University of Gda\u0144sk, \u0141\u00f3d\u017a, and Warsaw. Featuring extensive hospital clerkships and European licensure.",
    programs: buildProgramsForCountry("Poland"),
    universitiesTitle: "Top Medical Universities in Poland",
    universitiesIntro: "Explore verified Polish medical faculties with centuries of clinical prestige, premier university hospital networks, and proven global licensing success.",
    universities: buildUniversitiesForCountry("Poland"),
    midBannerPitch: "Top EU-Accredited Polish Medical Schools are your priority? It's ours too! Get 100% free guidance for Jagiellonian & Gda\u0144sk entrance prep, admissions, and Polish student visa filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Poland is remarkably affordable for an EU nation. University dormitories in Krak\u00f3w, Gda\u0144sk, and \u0141\u00f3d\u017a cost between 800 and 1,500 PLN per month, and student transport discounts and dining are very inexpensive.",
    livingCostsColHeader: "Polish University Cities (PLN)",
    livingCosts: [{"category": "Student Accommodation (University Dormitory / Private Flat)", "londonGbp": "1,400 \u2013 2,200 PLN", "outerLondonGbp": "800 \u2013 1,500 PLN", "inrEstimate": "\u20b916,800 \u2013 \u20b931,500 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "900 \u2013 1,300 PLN", "outerLondonGbp": "700 \u2013 1,000 PLN", "inrEstimate": "\u20b914,700 \u2013 \u20b921,000 / mo"}, {"category": "Local Public Transport (Student Monthly Transit Pass)", "londonGbp": "80 \u2013 140 PLN", "outerLondonGbp": "60 \u2013 100 PLN", "inrEstimate": "\u20b91,250 \u2013 \u20b92,100 / mo"}, {"category": "Utilities, Heating, Electricity & Mobile Internet", "londonGbp": "250 \u2013 400 PLN", "outerLondonGbp": "180 \u2013 300 PLN", "inrEstimate": "\u20b93,800 \u2013 \u20b96,300 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "150 \u2013 250 PLN", "outerLondonGbp": "100 \u2013 180 PLN", "inrEstimate": "\u20b92,100 \u2013 \u20b93,800 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "350 \u2013 650 PLN", "outerLondonGbp": "250 \u2013 450 PLN", "inrEstimate": "\u20b95,250 \u2013 \u20b99,450 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "3,130 \u2013 4,940 PLN", "outerLondonGbp": "2,090 \u2013 3,530 PLN", "inrEstimate": "\u20b943,900 \u2013 \u20b974,150 / mo"}, {"category": "Official Polish Student Visa (TRP) Financial Proof", "londonGbp": "10,000 PLN / yr", "outerLondonGbp": "10,000 PLN / yr", "inrEstimate": "\u20b92.1 Lakhs / yr (Voivodeship Office)"}],
    faqs: [{"question": "Is a medical degree from Poland recognized across the European Union and the UK?", "answer": "Yes! Poland is a full member state of the European Union. Its 6-year Doctor of Medicine (MD) degrees comply with EU Directive 2005/36/EC, granting automatic recognition across all 27 EU countries and eligibility for GMC (UK) and USMLE (USA)."}, {"question": "Is NEET mandatory for Indian medical students studying in Poland?", "answer": "Yes, under NMC Foreign Medical Graduate regulations, qualifying NEET is mandatory for Indian students intending to practice in India upon graduation. Polish universities evaluate applicants on 12th PCB marks and an entrance interview."}, {"question": "How are clinical rotations conducted in Polish medical faculties?", "answer": "Clinical hospital rotations begin in Year 3 and continue through Year 6 across university hospital complexes. Students are taught in small clinical groups of 6 to 8, rotating through surgery, internal medicine, paediatrics, gynaecology, and emergency trauma."}, {"question": "What is the medium of instruction for international students in Poland?", "answer": "All lectures, lab practicals, exams, and clinical case discussions are 100% in English. Polish medical language courses are provided in early semesters so students can communicate comfortably with patients during hospital rounds."}, {"question": "What are the average living expenses for international students in Poland?", "answer": "Poland offers high European living standards at low costs. Students typically spend between 2,200 and 3,500 PLN per month (approx. \u20ac500 to \u20ac800), covering dormitory accommodation, food, transit, and leisure."}, {"question": "How does MBBS.NET assist students with Polish medical university admissions?", "answer": "MBBS.NET oversees university application handling, document apostille, Polish Kuratorium education recognition, Polish National Student Visa Type D filing, and hostel placement."}],
  },
  'romania': {
    name: "Romania",
    slug: "romania",
    flag: "\ud83c\uddf7\ud83c\uddf4",
    accreditationBody: "ARACIS, WFME, WDOMS, GMC & NMC Recognized",
    entranceExam: "12th PCB Academic Dossier / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Romania?",
    heroP1: "Romania is the European Union's most cost-effective and rapidly growing destination for medical education, offering premier 6-year English and French-medium Doctor of Medicine (MD) degrees.",
    heroP2: "Universities such as Carol Davila University of Medicine in Bucharest, Iuliu Ha\u021bieganu University in Cluj-Napoca, and George Emil Palade University in T\u00e2rgu Mure\u0219 are accredited by ARACIS and compliant with EU Directive 2005/36/EC.",
    heroP3: "Medical students gain extensive bedside hospital experience, treating high volumes of diverse emergency and surgical cases across major university clinical hospital centres.",
    heroP4: "With annual tuition fees from \u20ac6,000 to \u20ac8,500 and living expenses under \u20ac450 per month, Romania provides an exceptional EU medical degree with direct pathways to UK (GMC), German residency, and NMC India licensing.",
    panoramicImg: "/banner-destination/romania.png",
    panoramicText: "Romania blends classical European architectural elegance in Bucharest, Cluj-Napoca, and Ia\u0219i with modern clinical simulation hospitals. International medical students train in large emergency referral hospitals with high clinical case diversity.",
    highlights: ["Most economical European Union medical education with tuition starting from \u20ac6,000/year", "Automatic mutual recognition of medical license across all 27 European Union member states", "100% English-medium 6-year Doctor of Medicine (MD) curriculum with extensive hospital rounds", "Full accreditation by ARACIS, WFME, GMC (UK), and recognized by NMC (India) and WHO", "High clinical patient volume and hands-on surgical emergency hospital training", "Direct eligibility for GMC registration (UKMLA/PLAB), USMLE (USA), and NMC NExT (India)", "Straightforward admission process based on 12th standard academic merit dossier", "Safe, welcoming European cities with vibrant international student communities from 60+ countries", "Low living expenses (\u20ac350\u2013\u20ac550/month) with subsidized university accommodation", "Direct pathway to medical residency in Germany, France, the UK, and across the EU"],
    dreamTitle: "Everything you need for your Romania Dream",
    dreamSubtext: "Download free Romanian medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Romania",
    programsIntro: "Explore ARACIS and WFME-accredited 6-year English Doctor of Medicine (MD) programs at Carol Davila University of Medicine Bucharest, George Emil Palade University, and Dun\u0103rea de Jos University. Featuring extensive hospital clerkships and European licensure.",
    programs: buildProgramsForCountry("Romania"),
    universitiesTitle: "Top Medical Universities in Romania",
    universitiesIntro: "Explore verified Romanian medical faculties featuring high patient volume teaching hospitals, modern clinical skills labs, and affordable European tuition fees.",
    universities: buildUniversitiesForCountry("Romania"),
    midBannerPitch: "Top European-Accredited Romanian Medical Schools are your priority? It's ours too! Get 100% free guidance for university application dossiers, Ministry letters of acceptance, and Romanian student visa processing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Romania is one of the most affordable nations in the European Union. University student hostels cost between \u20ac80 and \u20ac150 per month, while public transport, fresh groceries, and dining are remarkably inexpensive.",
    livingCostsColHeader: "Romanian University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (University Hostel / Studio Flat)", "londonGbp": "\u20ac220 \u2013 \u20ac380", "outerLondonGbp": "\u20ac120 \u2013 \u20ac240", "inrEstimate": "\u20b910,800 \u2013 \u20b921,600 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "\u20ac180 \u2013 \u20ac280", "outerLondonGbp": "\u20ac130 \u2013 \u20ac200", "inrEstimate": "\u20b911,700 \u2013 \u20b918,000 / mo"}, {"category": "Local Public Transport (Student Monthly Transit Pass)", "londonGbp": "\u20ac15 \u2013 \u20ac28", "outerLondonGbp": "\u20ac10 \u2013 \u20ac18", "inrEstimate": "\u20b9900 \u2013 \u20b91,620 / mo"}, {"category": "Utilities, Heating, Electricity & Fast Fiber Internet", "londonGbp": "\u20ac50 \u2013 \u20ac80", "outerLondonGbp": "\u20ac35 \u2013 \u20ac60", "inrEstimate": "\u20b93,150 \u2013 \u20b95,400 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "\u20ac30 \u2013 \u20ac60", "outerLondonGbp": "\u20ac20 \u2013 \u20ac40", "inrEstimate": "\u20b91,800 \u2013 \u20b93,600 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "\u20ac70 \u2013 \u20ac140", "outerLondonGbp": "\u20ac50 \u2013 \u20ac90", "inrEstimate": "\u20b94,500 \u2013 \u20b98,100 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac565 \u2013 \u20ac968", "outerLondonGbp": "\u20ac365 \u2013 \u20ac648", "inrEstimate": "\u20b932,850 \u2013 \u20b958,320 / mo"}, {"category": "Official Romanian Student Visa Financial Capacity Proof", "londonGbp": "\u20ac3,000 / year", "outerLondonGbp": "\u20ac3,000 / year", "inrEstimate": "\u20b92.7 Lakhs / yr (General Inspectorate IGI)"}],
    faqs: [{"question": "Is a medical degree from Romania recognized in the UK and European Union?", "answer": "Yes! Romania is an EU member state. Medical degrees awarded by accredited Romanian medical universities comply with EU Directive 2005/36/EC, ensuring mutual recognition across all 27 EU countries and eligibility for GMC (UK) registration."}, {"question": "Is NEET mandatory for Indian medical applicants targeting Romania?", "answer": "Yes. Indian students must qualify NEET under National Medical Commission regulations to practice in India upon graduation. Admission to Romanian faculties is based on 12th PCB marks through an academic evaluation dossier."}, {"question": "What is the duration and structure of the medical program in Romania?", "answer": "The Doctor of Medicine program lasts 6 years (12 semesters). Pre-clinical biomedical sciences occupy years 1 and 2, followed by 4 years of clinical hospital clerkships in university teaching hospitals."}, {"question": "What is the medium of instruction for medicine in Romania?", "answer": "Programs are taught 100% in English. Romanian language classes are incorporated into the first two years so students can easily converse with patients during bedside clinical rounds in years 3 through 6."}, {"question": "What are the average living expenses for students in Romania?", "answer": "Romania is one of Europe's most economical countries. Students live comfortably on \u20ac350 to \u20ac550 per month, covering hostel accommodation, meals, transport, and utilities."}, {"question": "How does MBBS.NET assist students with Romanian medical university admissions?", "answer": "MBBS.NET oversees application dossier compilation, submission to the Romanian Ministry of Education for the official Letter of Acceptance, Romanian Student Visa Type D processing, and hostel placement."}],
  },
  'slovakia': {
    name: "Slovakia",
    slug: "slovakia",
    flag: "\ud83c\uddf8\ud83c\uddf0",
    accreditationBody: "SAAVS, WFME, WDOMS, GMC & NMC Recognized",
    entranceExam: "University Entrance Exam (Bio/Chem) / NEET",
    heroTitle: "Why Study Medicine & Higher Education in Slovakia?",
    heroP1: "Slovakia is an established Central European destination for medical education, offering 6-year English-medium General Medicine Doctor of Medicine (MUDr.) programs with over 25 years of international prestige.",
    heroP2: "Comenius University in Bratislava (located just 50 km from Vienna) and Pavol Jozef \u0160af\u00e1rik University in Ko\u0161ice are fully accredited by SAAVS, compliant with EU Directive 2005/36/EC, and approved by GMC (UK), ECFMG (USA), and NMC (India).",
    heroP3: "Students train in modern university hospital centres equipped with clinical simulation suites, advanced anatomical dissection laboratories, and emergency trauma facilities.",
    heroP4: "With affordable tuition fees (\u20ac11,000\u2013\u20ac13,000/year), central European safety, low living expenses, and direct practice rights across the European Union, Slovakia is a top choice for medical doctors.",
    panoramicImg: "/banner-destination/slovakia.png",
    panoramicText: "Slovakia offers a safe, central European student lifestyle in Bratislava and Ko\u0161ice. Located just 45 minutes from Vienna International Airport, students benefit from modern university hospital complexes, small clinical group training, and direct European medical licensure.",
    highlights: ["Comenius University in Bratislava: Central Europe's historic medical faculty located near Vienna", "Automatic mutual recognition of medical license across all 27 European Union member states", "Over 25 years of graduating international medical doctors in 100% English medium", "Full compliance with EU Directive 2005/36/EC, GMC (UK), and USMLE (USA) criteria", "Training in university teaching hospitals with advanced trauma, cardiology, and surgical wards", "Rigorous anatomical dissection and modern clinical simulation technology", "Affordable European tuition fees (\u20ac11,000\u2013\u20ac13,000/year) with fixed semester instalments", "Low central European living expenses (\u20ac450\u2013\u20ac700/month) with university dormitories", "Direct eligibility for GMC registration (UKMLA/PLAB), USMLE (USA), and NMC NExT (India)", "Direct progression to European medical residency and specialist clinical doctor training"],
    dreamTitle: "Everything you need for your Slovakia Dream",
    dreamSubtext: "Download free Slovak medical admissions guides curated by our senior European education advisors.",
    programsTitle: "Top Medical Programs to Study in Slovakia",
    programsIntro: "Explore SAAVS and WFME-accredited 6-year English General Medicine (MUDr. / MD) programs across Comenius University in Bratislava, Jessenius Faculty of Medicine in Martin, and Pavol Jozef \u0160af\u00e1rik University in Ko\u0161ice. Featuring extensive hospital clerkships and European licensure.",
    programs: buildProgramsForCountry("Slovakia"),
    universitiesTitle: "Top Medical Universities in Slovakia",
    universitiesIntro: "Explore verified Slovak medical faculties featuring historic academic excellence, modern clinical skills labs, and premier university hospital networks.",
    universities: buildUniversitiesForCountry("Slovakia"),
    midBannerPitch: "Top EU-Accredited Slovak Medical Schools are your priority? It's ours too! Get 100% free guidance for Comenius University entrance exam prep, syllabus coverage, and Slovak residence permit filing.",
    midBannerProof: "25,000+ medical aspirants have trusted MBBS.NET with their medical career.",
    livingCostsIntro: "Living in Slovakia is very affordable compared to neighboring Austria. University dormitories in Bratislava and Ko\u0161ice cost between \u20ac150 and \u20ac300 per month, while public transit and dining are very economical.",
    livingCostsColHeader: "Slovak University Cities (EUR)",
    livingCosts: [{"category": "Student Accommodation (University Dormitory / Private Flat)", "londonGbp": "\u20ac320 \u2013 \u20ac550", "outerLondonGbp": "\u20ac180 \u2013 \u20ac350", "inrEstimate": "\u20b916,200 \u2013 \u20b931,500 / mo"}, {"category": "Food, Groceries & Campus Dining", "londonGbp": "\u20ac220 \u2013 \u20ac320", "outerLondonGbp": "\u20ac160 \u2013 \u20ac250", "inrEstimate": "\u20b914,400 \u2013 \u20b922,500 / mo"}, {"category": "Local Public Transport (Student Monthly Transit Pass)", "londonGbp": "\u20ac18 \u2013 \u20ac30", "outerLondonGbp": "\u20ac12 \u2013 \u20ac22", "inrEstimate": "\u20b91,100 \u2013 \u20b92,000 / mo"}, {"category": "Utilities, Heating, Electricity & Fast Fiber Internet", "londonGbp": "\u20ac60 \u2013 \u20ac100", "outerLondonGbp": "\u20ac45 \u2013 \u20ac75", "inrEstimate": "\u20b94,000 \u2013 \u20b96,750 / mo"}, {"category": "Books, Scrubs & Clinical Diagnostic Gear", "londonGbp": "\u20ac35 \u2013 \u20ac70", "outerLondonGbp": "\u20ac25 \u2013 \u20ac50", "inrEstimate": "\u20b92,250 \u2013 \u20b94,500 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "\u20ac80 \u2013 \u20ac160", "outerLondonGbp": "\u20ac60 \u2013 \u20ac110", "inrEstimate": "\u20b95,400 \u2013 \u20b99,900 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u20ac733 \u2013 \u20ac1,230", "outerLondonGbp": "\u20ac482 \u2013 \u20ac857", "inrEstimate": "\u20b943,380 \u2013 \u20b977,130 / mo"}, {"category": "Official Slovak Temporary Residence Permit Financial Proof", "londonGbp": "\u20ac4,500 / year", "outerLondonGbp": "\u20ac4,500 / year", "inrEstimate": "\u20b94.0 Lakhs / yr (Alien Police Bureau)"}],
    faqs: [{"question": "How recognized is a medical degree from Comenius University in Slovakia?", "answer": "Comenius University is Slovakia's oldest university (founded in 1919) and enjoys widespread international prestige. Its medical degree is recognized across the European Union, the UK General Medical Council (GMC), US ECFMG, and NMC India."}, {"question": "Is NEET mandatory for Indian applicants targeting Slovakia?", "answer": "Yes. Indian students must qualify NEET under National Medical Commission regulations to practice in India upon graduation. Admission also requires clearing a faculty entrance exam in Biology and Chemistry."}, {"question": "Can Slovak medical graduates practice across the European Union without conversion exams?", "answer": "Yes! Slovakia is an EU member state and its medical curriculum conforms to EU Directive 2005/36/EC, allowing graduates to practice across all 27 EU member countries without taking local licensing conversion exams."}, {"question": "How close is Bratislava to Vienna?", "answer": "Bratislava is located just 50 km from Vienna, Austria\u2014about 45 minutes by direct train or bus. International students often fly in and out of Vienna International Airport, benefiting from central European connectivity."}, {"question": "What is the average cost of living for international students in Slovakia?", "answer": "Slovakia is very affordable. International students spend between \u20ac450 and \u20ac750 per month, covering dormitory accommodation, meals, transport, and utilities."}, {"question": "How does MBBS.NET assist students targeting medical study in Slovakia?", "answer": "MBBS.NET conducts specialized entrance exam preparation classes, handles certified Slovak translations and nostrification, processes Slovak Temporary Residence Permits (TRP), and coordinates student accommodation."}],
  },
  'uk': {
    name: "UK",
    slug: "uk",
    flag: "\ud83c\uddec\ud83c\udde7",
    accreditationBody: "GMC (General Medical Council), WFME, WHO & NMC Recognized",
    entranceExam: "UCAT / NEET",
    heroTitle: "Why Study Medicine & Higher Education in the UK?",
    heroP1: "Studying in the UK offers numerous advantages and benefits, making it a premier choice for international students pursuing MBBS, Medicine, and world-class higher education.",
    heroP2: "The UK's education system emphasizes critical thinking, clinical excellence, and global perspectives, equipping students with skills essential for success in modern healthcare and competitive global industries. Students benefit from access to cutting-edge research opportunities, world-renowned Russell Group faculties, and structured NHS clinical hospital training.",
    heroP3: "UK qualifications are recognized globally by the General Medical Council (GMC), the National Medical Commission (NMC), and the World Health Organization (WHO). With intensive 1-year Master's degrees and direct entry into the 2-Year NHS Foundation Training Programme (FY1 & FY2), students save valuable time and start their careers early.",
    heroP4: "International students benefit from the 2-Year Post-Study Work Permit (Graduate Route), which requires no employer sponsorship. With generous scholarships up to \u00a310,000, English language waivers based on 12th standard marks, and the right to work part-time up to 20 hours per week, the UK delivers an unmatched return on investment.",
    panoramicImg: "/assets/gostudy/study-in-uk.jpg",
    panoramicText: "Studying in the UK offers a unique blend of academic excellence and cultural enrichment. UK universities are known for their rigorous standards and innovative research opportunities, supported by world-class facilities and expert faculty. Students benefit from a rich cultural environment, vibrant city life, and extensive support services, including career counseling and academic advice. With a strong global network and robust post-graduation opportunities, the UK provides a comprehensive educational experience that enhances both personal and professional growth, making it a premier choice for international students.",
    highlights: ["50 of the top 100 global universities are located in the United Kingdom", "GMC (General Medical Council) recognized primary medical qualifications (MBBS / MBChB)", "Affordable higher education starting from \u00a310,000\u2013\u00a314,000 per annum for medical sciences", "Study in the UK without IELTS with 70%+ in 12th Standard English at select top universities", "Generous merit scholarships and tuition waivers up to \u00a34,000\u2013\u00a310,000 (100% for PhDs)", "2-Year Post-Study Work Visa (Graduate Route) with no employer sponsorship needed", "Direct clinical placement pathway into the NHS 2-Year Foundation Training Programme (FY1 & FY2)", "High average graduate starting salary (\u00a335,000\u2013\u00a345,000+ for medical and clinical graduates)", "Part-time work permitted up to 20 hours/week during terms and 40 hours during holidays", "Direct progression to Permanent Residency (ILR) through the UK Skilled Worker Visa route"],
    dreamTitle: "Everything you need for your UK Dream",
    dreamSubtext: "Download free UK medical admissions guides curated by our senior expert doctors and counselors.",
    programsTitle: "Top MBBS & MD Programs to Study in the UK",
    programsIntro: "MBBS.net specializes exclusively in premier medical education admissions. Explore GMC-recognized undergraduate primary medical qualifications (MBBS, MBChB, BMBS) 5-year degrees and accelerated 4-year Doctor of Medicine (MD / Graduate Entry) programs across world-renowned British medical schools. Every featured institution is officially accredited by the General Medical Council (GMC), the National Medical Commission (NMC), and listed in the World Directory of Medical Schools (WDOMS), qualifying graduates directly for the 2-Year NHS Foundation Training Programme (FY1 & FY2) and global clinical practice.",
    programs: buildProgramsForCountry("UK"),
    universitiesTitle: "Top Medical Universities to Study Medicine & MBBS in the UK",
    universitiesIntro: "The UK is home to prestigious medical faculties recognized globally by the General Medical Council (GMC), the National Medical Commission (NMC), the World Health Organization (WHO), and ECFMG. British primary medical qualifications (MBBS, MBChB, BMBS) feature clinical anatomy dissection, patient-facing hospital placements from Year 1, and direct entry into the 2-Year NHS Foundation Training Programme (FY1 & FY2).",
    universities: buildUniversitiesForCountry("UK"),
    midBannerPitch: "Top GMC-Accredited UK Medical Schools are your priority? It's ours too! Get 100% free expert guidance for UCAT coaching, UCAS personal statement editing, university shortlisting & Tier 4 Student Visa.",
    midBannerProof: "25,000+ medical aspirants have trusted us with their career",
    livingCostsIntro: "International students planning to study in the UK should be aware of living costs to budget effectively and demonstrate sufficient funds. Living expenses can vary based on the city, type of accommodation, and personal lifestyle. On average, accommodation costs in the UK are around \u00a3500 per month outside London. Understanding these costs helps in planning and ensuring a smooth financial transition while studying abroad.",
    livingCostsColHeader: "Outer London / Regional UK",
    livingCosts: [{"category": "Student Accommodation (Single Room / PBSA)", "londonGbp": "\u00a3800 \u2013 \u00a31,200", "outerLondonGbp": "\u00a3450 \u2013 \u00a3750", "inrEstimate": "\u20b947,000 \u2013 \u20b91,25,000 / mo"}, {"category": "Food, Groceries & Dining", "londonGbp": "\u00a3200 \u2013 \u00a3300", "outerLondonGbp": "\u00a3150 \u2013 \u00a3220", "inrEstimate": "\u20b915,000 \u2013 \u20b931,000 / mo"}, {"category": "Local Transport (Student Oyster / Railcard)", "londonGbp": "\u00a380 \u2013 \u00a3140", "outerLondonGbp": "\u00a340 \u2013 \u00a370", "inrEstimate": "\u20b94,200 \u2013 \u20b914,500 / mo"}, {"category": "Utilities, Gas, Electricity & Mobile Internet", "londonGbp": "\u00a350 \u2013 \u00a390", "outerLondonGbp": "\u00a340 \u2013 \u00a370", "inrEstimate": "\u20b94,200 \u2013 \u20b99,400 / mo"}, {"category": "Books, Clinical Supplies, Stethoscope & Attire", "londonGbp": "\u00a340 \u2013 \u00a370", "outerLondonGbp": "\u00a330 \u2013 \u00a360", "inrEstimate": "\u20b93,100 \u2013 \u20b97,300 / mo"}, {"category": "Leisure, Fitness & Personal Expenses", "londonGbp": "\u00a3100 \u2013 \u00a3180", "outerLondonGbp": "\u00a360 \u2013 \u00a3120", "inrEstimate": "\u20b96,300 \u2013 \u20b918,900 / mo"}, {"category": "ESTIMATED TOTAL MONTHLY OUTLAY", "londonGbp": "\u00a31,270 \u2013 \u00a31,980", "outerLondonGbp": "\u00a3770 \u2013 \u00a31,290", "inrEstimate": "\u20b980,000 \u2013 \u20b91,80,000 / mo"}, {"category": "Official UKVI 9-Month Maintenance Proof", "londonGbp": "\u00a312,006 (\u00a31,334 / mo)", "outerLondonGbp": "\u00a39,207 (\u00a31,023 / mo)", "inrEstimate": "\u20b99.6 Lakhs \u2013 \u20b912.6 Lakhs (Held 28 days)"}],
    faqs: [{"question": "Can Indian students study MBBS in the UK with NEET scores?", "answer": "Yes! Qualifying NEET is mandatory for Indian students intending to practice in India upon graduation under NMC Foreign Medical Graduate regulations. UK universities evaluate your 12th CBSE/ICSE board marks in Physics, Chemistry, and Biology (typically 80%\u201385%+), your UCAT score, and your personal statement. Qualifying NEET ensures full NMC eligibility when you return to India."}, {"question": "Is UCAT mandatory for admission to UK medical schools?", "answer": "For almost all undergraduate MBBS / MBChB programs in the UK, the University Clinical Aptitude Test (UCAT) is mandatory. It tests verbal reasoning, decision making, quantitative reasoning, abstract reasoning, and situational judgement. Our in-house medical test prep team prepares students specifically for the UCAT to reach top percentiles."}, {"question": "Can I study in the UK without IELTS or TOEFL?", "answer": "Yes! Numerous leading UK universities offer an English language requirement waiver if you scored 70% or higher in English in your 12th standard (CBSE, ICSE, or select state boards) or completed your prior degree with English as the medium of instruction. Our admissions team will identify universities where you qualify for an immediate waiver."}, {"question": "What is the 28-day financial proof rule for the UK Student Visa?", "answer": "The UK Visas and Immigration (UKVI) requires that you demonstrate sufficient funds to cover your first year\u2019s remaining tuition fees plus 9 months of living expenses (\u00a312,006 for London or \u00a39,207 outside London). These funds must remain untouched in an acceptable bank account for a continuous period of at least 28 consecutive days, ending within 31 days of your visa application date."}, {"question": "What is the UK Graduate Route Post-Study Work Permit?", "answer": "The Graduate Route allows international students who complete an undergraduate degree (BSc, MBBS) or Master\u2019s (MSc, MPH, MBA) in the UK to stay and work for 2 full years without needing a sponsor employer. Doctoral (PhD) graduates receive 3 years. You can work in any role, at any skill level, or prepare for NHS specialty training, before switching into a Skilled Worker Visa."}, {"question": "Are international medical graduates guaranteed a place in the NHS Foundation Programme?", "answer": "Graduates from recognized UK medical schools with primary medical qualifications (MBBS / MBChB) are eligible for provisional GMC registration and routinely apply for the 2-Year NHS Foundation Programme (FY1 & FY2) through the UK Foundation Programme Office (UKFPO). This offers paid clinical training with starting salaries of \u00a332,398\u2013\u00a337,303 in FY1, progressing higher in FY2."}],
  },
};

export interface CountryHeroTheme {
  readonly heroLightBg: string;
  readonly heroPrimaryColor: string;
  readonly heroBorderColor: string;
  readonly heroCardBg: string;
}

export const COUNTRY_HERO_THEMES: Record<string, CountryHeroTheme> = {
  australia: {
    heroLightBg: '#EBF4FC',
    heroPrimaryColor: '#0A3161',
    heroBorderColor: 'rgba(10, 49, 97, 0.2)',
    heroCardBg: '#EBF4FC',
  },
  austria: {
    heroLightBg: '#FEE7E9',
    heroPrimaryColor: '#C9182B',
    heroBorderColor: 'rgba(201, 24, 43, 0.2)',
    heroCardBg: '#FEE7E9',
  },
  bulgaria: {
    heroLightBg: '#E6F8EE',
    heroPrimaryColor: '#00845A',
    heroBorderColor: 'rgba(0, 132, 90, 0.2)',
    heroCardBg: '#E6F8EE',
  },
  caribbean: {
    heroLightBg: '#E0F7FA',
    heroPrimaryColor: '#0891B2',
    heroBorderColor: 'rgba(8, 145, 178, 0.22)',
    heroCardBg: '#E0F7FA',
  },
  croatia: {
    heroLightBg: '#EEF0FF',
    heroPrimaryColor: '#4338CA',
    heroBorderColor: 'rgba(67, 56, 202, 0.2)',
    heroCardBg: '#EEF0FF',
  },
  cyprus: {
    heroLightBg: '#FEF3C7',
    heroPrimaryColor: '#D97706',
    heroBorderColor: 'rgba(217, 119, 6, 0.22)',
    heroCardBg: '#FEF3C7',
  },
  'czech-republic': {
    heroLightBg: '#E8F0FE',
    heroPrimaryColor: '#2563EB',
    heroBorderColor: 'rgba(37, 99, 235, 0.2)',
    heroCardBg: '#E8F0FE',
  },
  estonia: {
    heroLightBg: '#E0F2FE',
    heroPrimaryColor: '#0284C7',
    heroBorderColor: 'rgba(2, 132, 199, 0.2)',
    heroCardBg: '#E0F2FE',
  },
  greece: {
    heroLightBg: '#E0F2FE',
    heroPrimaryColor: '#0D5EAF',
    heroBorderColor: 'rgba(13, 94, 175, 0.22)',
    heroCardBg: '#E0F2FE',
  },
  hungary: {
    heroLightBg: '#E8F5E9',
    heroPrimaryColor: '#2D6A4F',
    heroBorderColor: 'rgba(45, 106, 79, 0.2)',
    heroCardBg: '#E8F5E9',
  },
  ireland: {
    heroLightBg: '#DCFCE7',
    heroPrimaryColor: '#15803D',
    heroBorderColor: 'rgba(21, 128, 61, 0.2)',
    heroCardBg: '#DCFCE7',
  },
  latvia: {
    heroLightBg: '#FFE4E6',
    heroPrimaryColor: '#881337',
    heroBorderColor: 'rgba(136, 19, 55, 0.2)',
    heroCardBg: '#FFE4E6',
  },
  lithuania: {
    heroLightBg: '#FEF9C3',
    heroPrimaryColor: '#B45309',
    heroBorderColor: 'rgba(180, 83, 9, 0.22)',
    heroCardBg: '#FEF9C3',
  },
  malaysia: {
    heroLightBg: '#EFF4FE',
    heroPrimaryColor: '#312E81',
    heroBorderColor: 'rgba(49, 46, 129, 0.2)',
    heroCardBg: '#EFF4FE',
  },
  malta: {
    heroLightBg: '#FEE2E2',
    heroPrimaryColor: '#BE123C',
    heroBorderColor: 'rgba(190, 18, 60, 0.2)',
    heroCardBg: '#FEE2E2',
  },
  'new-zealand': {
    heroLightBg: '#F1F5F9',
    heroPrimaryColor: '#0F172A',
    heroBorderColor: 'rgba(15, 23, 42, 0.2)',
    heroCardBg: '#F1F5F9',
  },
  poland: {
    heroLightBg: '#FFF1F2',
    heroPrimaryColor: '#E11D48',
    heroBorderColor: 'rgba(225, 29, 72, 0.2)',
    heroCardBg: '#FFF1F2',
  },
  romania: {
    heroLightBg: '#DBEAFE',
    heroPrimaryColor: '#1D4ED8',
    heroBorderColor: 'rgba(29, 78, 216, 0.2)',
    heroCardBg: '#DBEAFE',
  },
  slovakia: {
    heroLightBg: '#E0F2FE',
    heroPrimaryColor: '#0369A1',
    heroBorderColor: 'rgba(3, 105, 161, 0.2)',
    heroCardBg: '#E0F2FE',
  },
  uk: {
    heroLightBg: '#FFEBCC',
    heroPrimaryColor: '#1E3A8A',
    heroBorderColor: 'rgba(255, 179, 102, 0.35)',
    heroCardBg: '#FFEBCC',
  },
};

export function getCountryHeroTheme(countryNameOrSlug: string): CountryHeroTheme {
  if (!countryNameOrSlug) return COUNTRY_HERO_THEMES['uk'];
  const clean = countryNameOrSlug
    .toLowerCase()
    .replace(/^study-in-/, '')
    .trim()
    .replace(/\s+/g, '-');
  if (COUNTRY_HERO_THEMES[clean]) return COUNTRY_HERO_THEMES[clean];
  if (clean === 'czech') return COUNTRY_HERO_THEMES['czech-republic'];
  if (clean === 'united-kingdom') return COUNTRY_HERO_THEMES['uk'];
  return COUNTRY_HERO_THEMES['uk'];
}

export function getDestinationData(slugOrName: string): DestinationPageData {
  let base: DestinationPageData = DESTINATION_PAGES_DATA['uk'];
  if (slugOrName) {
    const clean = slugOrName
      .toLowerCase()
      .replace(/^study-in-/, '')
      .trim()
      .replace(/\s+/g, '-');
    if (DESTINATION_PAGES_DATA[clean]) {
      base = DESTINATION_PAGES_DATA[clean];
    } else {
      for (const key of Object.keys(DESTINATION_PAGES_DATA)) {
        if (DESTINATION_PAGES_DATA[key].name.toLowerCase() === slugOrName.toLowerCase()) {
          base = DESTINATION_PAGES_DATA[key];
          break;
        }
      }
    }
  }
  const theme = getCountryHeroTheme(base.slug || base.name);
  return {
    ...base,
    heroLightBg: theme.heroLightBg,
    heroPrimaryColor: theme.heroPrimaryColor,
    heroBorderColor: theme.heroBorderColor,
    heroCardBg: theme.heroCardBg,
  };
}
