// The address each page is served at, for canonical tags, hreflang tags,
// structured data and the sitemap. English is the default language and has no
// prefix (see middleware.ts): /en/... only redirects. Naming the /en address
// as canonical makes Google drop the English page and show the Turkish one.
export const SITE_URL = 'https://www.demfirat.com';
export const SITE_LOCALES = ['en', 'tr', 'ru'];
const DEFAULT_LOCALE = 'en';

// path starts with a slash, or is empty for the homepage.
export function pageUrl(locale: string, path = ''): string {
  return locale === DEFAULT_LOCALE ? `${SITE_URL}${path}` : `${SITE_URL}/${locale}${path}`;
}

// x-default is what Google shows a visitor whose language we don't have.
export function pageAlternates(locale: string, path = '') {
  const languages: Record<string, string> = {};
  for (const l of SITE_LOCALES) languages[l] = pageUrl(l, path);
  languages['x-default'] = pageUrl(DEFAULT_LOCALE, path);
  return { canonical: pageUrl(locale, path), languages };
}
