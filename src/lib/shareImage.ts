import { BRAND_MEDIA, brandMediaUrl } from '@/lib/brandMedia';

/** The picture a shared link shows (WhatsApp, Telegram, Facebook…) on any page
 *  that has none of its own: the logo on a linen swatch. */
export const SHARE_IMAGE = {
  url: brandMediaUrl(BRAND_MEDIA.sharedLink),
  width: BRAND_MEDIA.sharedLink.width,
  height: BRAND_MEDIA.sharedLink.height,
  alt: 'DEMFIRAT | Karven Home Collection',
};
