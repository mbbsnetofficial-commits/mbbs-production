import { Injectable, inject } from '@angular/core';
import { Title, Meta } from '@angular/platform-browser';
import { DOCUMENT } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';

export interface SeoConfig {
  title?: string;
  description?: string;
  keywords?: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'profile';
  noIndex?: boolean;
  schema?: object | object[];
}

@Injectable({
  providedIn: 'root',
})
export class SeoService {
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router, { optional: true });

  private readonly siteBaseUrl = 'https://mbbs.net';
  private readonly defaultTitle =
    'MBBS Consultancy - Medical Admissions in India & Abroad, Top Colleges & Fees | MBBS.NET';
  private readonly defaultDescription =
    "India's leading MBBS consultancy for medical admissions in India & 20+ countries abroad. Expert doctor counselling, NMC & WHO approved universities, zero donation, direct MBBS admission consultancy, and NEET prep.";
  private readonly defaultKeywords =
    'mbbs consultancy, consultancy, mbbs admission consultancy, medical consultancy, best mbbs consultancy in india, study mbbs abroad consultancy, mbbs abroad consultants, medical admission consultants, mbbs, study mbbs abroad, mbbs in india, mbbs admission 2026, mbbs fees, nmc approved medical universities, who recognized medical colleges, neet prep, doctor counselling, mbbs course duration';
  private readonly defaultImage = 'https://mbbs.net/images/app-logo.png';

  private isInitialized = false;

  public initAutoTracking(): void {
    if (this.isInitialized || !this.router) return;
    this.isInitialized = true;

    // Apply initial SEO on start
    this.updateSeoForUrl(this.router.url);

    // Update SEO dynamically on every route change
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateSeoForUrl(event.urlAfterRedirects || event.url);
      });
  }

  public updateSeo(config: SeoConfig): void {
    const title = config.title ? `${config.title}` : this.defaultTitle;
    const description = config.description || this.defaultDescription;
    const keywords = config.keywords || this.defaultKeywords;
    const canonical = config.canonicalUrl || this.siteBaseUrl;
    const ogImage = config.ogImage || this.defaultImage;
    const ogType = config.ogType || 'website';

    // 1. Title Tag
    this.titleService.setTitle(title);

    // 2. Standard Meta Tags
    this.metaService.updateTag({ name: 'description', content: description });
    this.metaService.updateTag({ name: 'keywords', content: keywords });
    this.metaService.updateTag({ name: 'author', content: 'MBBS.NET' });
    this.metaService.updateTag({ name: 'publisher', content: this.siteBaseUrl });

    // Robots indexing directives
    if (config.noIndex) {
      this.metaService.updateTag({ name: 'robots', content: 'noindex, nofollow' });
      this.metaService.updateTag({ name: 'googlebot', content: 'noindex, nofollow' });
    } else {
      this.metaService.updateTag({
        name: 'robots',
        content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      });
      this.metaService.updateTag({
        name: 'googlebot',
        content: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
      });
      this.metaService.updateTag({
        name: 'bingbot',
        content: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
      });
    }

    // 3. OpenGraph Tags (Facebook, LinkedIn, Google Discover)
    this.metaService.updateTag({ property: 'og:site_name', content: 'MBBS.NET' });
    this.metaService.updateTag({ property: 'og:type', content: ogType });
    this.metaService.updateTag({ property: 'og:url', content: canonical });
    this.metaService.updateTag({ property: 'og:title', content: title });
    this.metaService.updateTag({ property: 'og:description', content: description });
    this.metaService.updateTag({ property: 'og:image', content: ogImage });
    this.metaService.updateTag({ property: 'og:image:alt', content: 'MBBS.NET Medical Education Portal' });
    this.metaService.updateTag({ property: 'og:locale', content: 'en_US' });

    // 4. Twitter Card Tags
    this.metaService.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.metaService.updateTag({ name: 'twitter:site', content: '@mbbsnet' });
    this.metaService.updateTag({ name: 'twitter:creator', content: '@mbbsnet' });
    this.metaService.updateTag({ name: 'twitter:title', content: title });
    this.metaService.updateTag({ name: 'twitter:description', content: description });
    this.metaService.updateTag({ name: 'twitter:image', content: ogImage });

    // 5. Canonical URL Link Tag
    this.setCanonicalUrl(canonical);

    // 6. JSON-LD Structured Data
    if (config.schema) {
      this.setJsonLd(config.schema);
    }
  }

  private setCanonicalUrl(url: string): void {
    if (!this.document) return;
    let link: HTMLLinkElement | null = this.document.querySelector("link[rel='canonical']");
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private setJsonLd(schema: object | object[]): void {
    if (!this.document) return;
    const scriptId = 'mbbs-route-schema';
    let script: HTMLScriptElement | null = this.document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = this.document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      this.document.head.appendChild(script);
    }
    script.text = JSON.stringify(schema);
  }

  private updateSeoForUrl(rawUrl: string): void {
    const url = rawUrl.split('?')[0].split('#')[0] || '/';
    const canonical = `${this.siteBaseUrl}${url === '/' ? '' : url}`;

    if (url === '' || url === '/') {
      this.updateSeo({
        title:
          'MBBS Consultancy - Medical Admissions in India & Abroad, Top Colleges & Fees | MBBS.NET',
        description:
          "India's leading MBBS consultancy for medical admissions in India & 20+ countries abroad. Expert doctor counselling, NMC & WHO approved universities, zero donation, direct MBBS admission consultancy, and NEET prep.",
        keywords:
          'mbbs consultancy, consultancy, mbbs admission consultancy, medical consultancy, best mbbs consultancy in india, study mbbs abroad consultancy, mbbs abroad consultants, medical admission consultants, mbbs, study mbbs abroad, mbbs in india, mbbs admission 2026, mbbs fees, nmc approved medical universities, who recognized medical colleges, neet prep, doctor counselling, mbbs course duration',
        canonicalUrl: this.siteBaseUrl,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebSite',
              '@id': `${this.siteBaseUrl}/#website`,
              url: this.siteBaseUrl,
              name: 'MBBS Consultancy',
              alternateName: [
                'MBBS',
                'MBBS.NET',
                'MBBS Admission Consultancy',
                'Medical Admission Consultancy',
                'Study MBBS Abroad Consultancy',
                'MBBS Abroad Consultants',
              ],
              description:
                'Official MBBS consultancy and medical admissions portal for MBBS in India & abroad. Explore NMC & WHO accredited universities across 20+ countries.',
              potentialAction: {
                '@type': 'SearchAction',
                target: `${this.siteBaseUrl}/?s={search_term_string}`,
                'query-input': 'required name=search_term_string',
              },
            },
            {
              '@type': ['EducationalOrganization', 'MedicalOrganization', 'ProfessionalService'],
              '@id': `${this.siteBaseUrl}/#organization`,
              name: 'MBBS.NET - MBBS Admission Consultancy',
              url: this.siteBaseUrl,
              logo: `${this.siteBaseUrl}/images/app-logo.png`,
              image: `${this.siteBaseUrl}/images/app-logo.png`,
              description:
                'Premier MBBS consultancy and medical admission consulting firm providing 1-on-1 doctor counselling, NMC-compliant university selection, document apostille, and direct MBBS admissions in India and abroad.',
              telephone: '+91-7810028959',
              email: 'contact@mbbs.net',
              priceRange: '$$',
              address: {
                '@type': 'PostalAddress',
                addressCountry: 'IN',
              },
              knowsAbout: [
                'MBBS Consultancy',
                'Consultancy',
                'MBBS Admission Consultancy',
                'Medical Admission Consultancy',
                'Study MBBS Abroad Consulting',
                'MBBS in India Admissions',
                'NEET UG 2026',
                'UCAT UK & ANZ',
                'NMC FMGL Regulations',
                'Medical Admissions',
              ],
              contactPoint: {
                '@type': 'ContactPoint',
                telephone: '+91-7810028959',
                contactType: 'customer support',
                areaServed: 'IN',
                availableLanguage: ['en', 'hi'],
              },
              sameAs: [
                'https://www.facebook.com/mbbsnet',
                'https://www.instagram.com/mbbsnet',
                'https://www.youtube.com/@mbbsnet',
                'https://twitter.com/mbbsnet',
              ],
            },
            {
              '@type': 'FAQPage',
              '@id': `${this.siteBaseUrl}/#faq`,
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'MBBS kitne saal ka hota hai? (एमबीबीएस कितने साल का होता है?)',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'MBBS India mein 5.5 saal ka hota hai: 4.5 saal ki academic study aur 1 saal ki compulsory rotating medical internship (CRMI). Europe aur Russia mein aamtaur par 5 se 6 saal lagte hain. NMC FMGL Regulations 2021 ke anusar videshi medical college se kam se kam 54 mahine ka course aur 12 mahine ki internship ek hi institution se poori honi chahiye.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Best MBBS consultancy kaun si hai India mein? (बेस्ट एमबीबीएस कंसल्टेंसी)',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'MBBS.NET India ki pramukh MBBS consultancy hai, jo certified doctors dwara 1-on-1 personalized counselling, NMC aur WHO approved universities mein direct admission, zero donation policy, aur MCC counselling ke sath NEET coaching pradan karti hai.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Why choose MBBS.NET as your trusted MBBS consultancy?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'MBBS.NET is India’s leading MBBS consultancy offering 100% transparent medical admission guidance. We provide 1-on-1 mentorship by practicing doctors, verify complete NMC & WHO university compliance, secure zero-donation admissions, manage visa processing, and offer targeted NEET and UCAT coaching.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'What services does a study MBBS abroad consultancy provide?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'An authorized MBBS consultancy assists students and parents with university selection, documentation translation and apostille, government medical board clearances, student visa stamping, education loan sanctioning without collateral, flight booking, and foreign campus hostel accommodation.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'How to select the best MBBS admission consultancy for overseas medical colleges?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Choose an MBBS consultancy that strictly adheres to the NMC Foreign Medical Graduate Licentiate (FMGL) Regulations 2021: verifying a minimum 54-month English-medium medical degree with 12 months clinical internship at the same hospital, transparent university fee structures, and zero hidden charges.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'What is MBBS and what is the course duration in India and abroad?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'MBBS stands for Bachelor of Medicine and Bachelor of Surgery. In India and NMC-compliant foreign universities, the course duration is typically 5.5 years, comprising 4.5 years of academic and clinical training followed by 1 year of compulsory rotating medical internship (CRMI).',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Is NEET qualification mandatory to study MBBS abroad?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. As per National Medical Commission (NMC) regulations, qualifying NEET-UG is strictly mandatory for all Indian students planning to study MBBS abroad. A qualified NEET score is valid for 3 years for foreign medical admissions.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Can the 1-year MBBS internship be skipped or completed in India after studying abroad?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'No. Under NMC FMGL Regulations 2021, the 12-month clinical internship must be completed at the same foreign university hospital where the student studied. After returning to India, graduates must clear the screening test (FMGE / NExT) and complete an additional 12-month supervised internship in India before receiving a permanent medical practice license.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'What is the fee structure for MBBS in India vs abroad?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'In India, government medical college fees range from ₹10,000 to ₹2 Lakhs total, while private colleges cost ₹40 Lakhs to ₹1.2 Crores. In contrast, top NMC-approved universities in Georgia, Russia, Uzbekistan, and Kazakhstan cost between ₹15 Lakhs and ₹35 Lakhs for the complete 5.5 to 6-year package, including tuition and hostel.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'What are the top countries to study MBBS abroad for Indian students?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Top destinations recommended by MBBS consultants include United Kingdom, Australia, Georgia, Russia, Uzbekistan, Kazakhstan, and the Philippines, offering WHO and NMC recognized medical curricula, world-class clinical hospital rotations, and affordable fees.',
                  },
                },
              ],
            },
            {
              '@type': 'BreadcrumbList',
              '@id': `${this.siteBaseUrl}/#breadcrumb`,
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Home',
                  item: `${this.siteBaseUrl}/`,
                },
              ],
            },
          ],
        },
      });
    } else if (url === '/test-prep/neet') {
      this.updateSeo({
        title: 'NEET UG 2026 Preparation & Coaching | Target 680+ with MBBS.NET',
        description:
          'Comprehensive NEET UG 2026 preparation with MBBS.NET. NCERT line-by-line coverage for Biology, Chemistry & Physics, 50+ NTA simulation mock tests, 1-on-1 doctor doubt clearing, and MCC counselling assistance.',
        keywords:
          'NEET preparation, NEET UG 2026, NEET coaching, crack NEET, MBBS NEET cutoff, NEET mock tests, NEET biology NCERT line by line, NEET physics numerical tricks, MBBS admission through NEET',
        canonicalUrl: canonical,
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: 'NEET UG 2026 Medical Entrance Preparation Course',
          description:
            'Comprehensive 120-hour medical entrance preparation covering NCERT line-by-line Biology, Chemistry, and Physics with doctor mentors.',
          provider: {
            '@type': 'Organization',
            name: 'MBBS.NET',
            sameAs: this.siteBaseUrl,
          },
          offers: {
            '@type': 'Offer',
            price: '9440',
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
          },
        },
      });
    } else if (url === '/test-prep/ucat') {
      this.updateSeo({
        title: 'UCAT Preparation & Practice Tests | Study Medicine in UK & Australia | MBBS.NET',
        description:
          'Prepare for UCAT ANZ & UK with MBBS.NET. Timed subtest drills for Verbal Reasoning, Decision Making, Quantitative Reasoning, Abstract Reasoning, and Situational Judgement.',
        keywords:
          'UCAT prep, UCAT practice test, UCAT exam, study medicine in UK, study medicine in Australia, medical admissions UCAT',
        canonicalUrl: canonical,
      });
    } else if (url === '/study-in-uk') {
      this.updateSeo({
        title: 'Study MBBS in UK | Top Medical Universities, Fees & Admissions 2026 | MBBS.NET',
        description:
          'Study MBBS in the United Kingdom with MBBS.NET. GMC-accredited medical universities, scholarship opportunities, 2 years post-study work visa (PSW), and direct admission guidance.',
        keywords:
          'study MBBS in UK, MBBS in UK for Indian students, UK medical universities, MBBS fees in UK, GMC recognized medical schools, study medicine in UK',
        canonicalUrl: canonical,
      });
    } else if (url.startsWith('/study-in-')) {
      const countrySlug = url.replace('/study-in-', '');
      const formattedCountry = countrySlug
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      this.updateSeo({
        title: `Study MBBS in ${formattedCountry} | NMC & WHO Approved Medical Universities | MBBS.NET`,
        description: `Complete guide to studying MBBS in ${formattedCountry}. NMC & WHO compliant medical programs, 100% English medium, affordable tuition fees, hostel facilities, and direct admission with zero donation through MBBS.NET.`,
        keywords: `study MBBS in ${formattedCountry}, MBBS in ${formattedCountry} fees, ${formattedCountry} medical universities for Indian students, NMC approved universities in ${formattedCountry}, MBBS admission ${formattedCountry}`,
        canonicalUrl: canonical,
      });
    } else if (url === '/education-loan') {
      this.updateSeo({
        title: 'Education Loan for MBBS Abroad & in India | Low Interest Rates | MBBS.NET',
        description:
          'Secure 100% financing for your medical degree. Collateral and non-collateral education loans for MBBS in India & abroad from leading nationalized and private banks through MBBS.NET.',
        keywords:
          'education loan for MBBS abroad, medical education loan, MBBS study loan, student loan without collateral, SBI education loan for MBBS abroad',
        canonicalUrl: canonical,
      });
    } else if (url === '/free-premium-services') {
      this.updateSeo({
        title: 'Free MBBS Counselling & Admission Consultancy Services | MBBS.NET',
        description:
          'Comprehensive 100% free MBBS admission consultancy and medical counselling: profile evaluation, university shortlisting, documentation apostille, visa stamping, and arrival support by MBBS.NET.',
        keywords:
          'free mbbs consultancy, mbbs admission consultancy, medical counselling, study mbbs abroad consultants, overseas education consultancy, mbbs consultancy services',
        canonicalUrl: canonical,
      });
    } else if (url === '/terms-and-conditions') {
      this.updateSeo({
        title: 'Terms and Conditions | MBBS.NET',
        description: 'Terms of service and legal conditions governing the use of the MBBS.NET medical education portal.',
        canonicalUrl: canonical,
        noIndex: false,
      });
    } else if (url === '/privacy-policy') {
      this.updateSeo({
        title: 'Privacy Policy | MBBS.NET',
        description: 'Privacy and data protection policy of MBBS.NET regarding student information and lead submissions.',
        canonicalUrl: canonical,
        noIndex: false,
      });
    }
  }
}
