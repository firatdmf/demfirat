import { SITE_URL } from '@/lib/pageUrls';

/**
 * The brand's logo files, in public/media/brand. Pages, emails and PDFs all take
 * them from here, so a logo changed here changes everywhere it is used. Apps and
 * Cloudflare keep a picture by its address, so a new drawing gets a new file name.
 * On a page itself the logo is drawn by components/BrandLogo.tsx.
 * public/media/brand/README.txt says what each file is for: update it with any change here.
 */
export const BRAND_MEDIA = {
  /** The logo on a soft linen swatch, see-through around its zigzag edge. */
  swatch: { path: '/media/brand/demfirat-swatch-linen.png', width: 2000, height: 2000 },
  /** The same swatch on ivory, for a shared link. */
  sharedLink: { path: '/media/brand/demfirat-link-linen.jpg', width: 1200, height: 630 },
  /** The double D on linen, for Google. */
  searchLogo: { path: '/media/brand/demfirat-logo-linen-512.png', width: 512, height: 512 },
  /** The double D beside the name, in cream for a dark band. */
  horizontalCream: { path: '/media/brand/demfirat-horizontal-cream.svg', width: 813, height: 100 },
  /** The logo at the top of an email, at the size it is shown. */
  email: { path: '/media/brand/demfirat-email-logo.png', width: 131, height: 60 },
  /** The Karven logo in gold on charcoal linen, for the home page's brands section. */
  karven: { path: '/media/brand/karven-logo-linen.webp', width: 1500, height: 375 },
  /** The Pearlins Linen logo in navy, see-through around the letters, for the same section. */
  pearlinsLinen: { path: '/media/brand/pearlins-linen-logo.png', width: 942, height: 537 },
} as const;

export type BrandMedia = (typeof BRAND_MEDIA)[keyof typeof BRAND_MEDIA];

/** The full address, for what is read outside the site: emails, Google, shared links. */
export const brandMediaUrl = (media: BrandMedia) => `${SITE_URL}${media.path}`;
