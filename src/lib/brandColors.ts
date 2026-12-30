/**
 * The brand's colors for places that can't read the site's CSS variables: emails and
 * PDFs. The same colors for pages are in src/app/[locale]/globals.css; change both.
 */
export const BRAND = {
  /** --brand-dark: logo, buttons, links. */
  dark: '#3a2518',
  /** --text-dark: headings and body text. */
  text: '#2c2c2c',
  /** --ivory: soft panels. */
  ivory: '#faf8f3',
  /** The page behind an email's white card. */
  emailPage: '#f5f2ec',
  /** The band behind an email's logo and footer. */
  emailBand: '#faf5eb',
  /** Thin lines between an email's sections. */
  emailLine: '#f0ece3',
} as const;
