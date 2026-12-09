/**
 * Canonical list of MBBS.NET destination countries displayed across headers,
 * navigation dropdowns, and destination showcases on the site.
 */
export const MBBS_DESTINATION_COUNTRIES: readonly string[] = [
  'Australia',
  'Austria',
  'Bulgaria',
  'Caribbean',
  'Croatia',
  'Cyprus',
  'Czech Republic',
  'Estonia',
  'Greece',
  'Hungary',
  'Ireland',
  'Latvia',
  'Lithuania',
  'Malaysia',
  'Malta',
  'New Zealand',
  'Poland',
  'Romania',
  'Slovakia',
  'UK',
] as const;

export function getCountrySlug(country: string): string {
  if (!country) return '';
  const c = country.trim().toLowerCase();
  if (c === 'uk' || c === 'united kingdom') return 'uk';
  if (c === 'czech republic') return 'czech-republic';
  if (c === 'new zealand') return 'new-zealand';
  return c.replace(/\s+/g, '-');
}

export function getCountryFromSlug(slug: string): string {
  if (!slug) return 'UK';
  const clean = slug.toLowerCase().replace(/^study-in-/, '').trim();
  const map: Record<string, string> = {
    australia: 'Australia',
    austria: 'Austria',
    bulgaria: 'Bulgaria',
    caribbean: 'Caribbean',
    croatia: 'Croatia',
    cyprus: 'Cyprus',
    'czech-republic': 'Czech Republic',
    czech: 'Czech Republic',
    estonia: 'Estonia',
    greece: 'Greece',
    hungary: 'Hungary',
    ireland: 'Ireland',
    latvia: 'Latvia',
    lithuania: 'Lithuania',
    malaysia: 'Malaysia',
    malta: 'Malta',
    'new-zealand': 'New Zealand',
    poland: 'Poland',
    romania: 'Romania',
    slovakia: 'Slovakia',
    uk: 'UK',
    'united-kingdom': 'UK',
  };
  return map[clean] || 'UK';
}

