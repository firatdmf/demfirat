const API = process.env.NEXT_PUBLIC_NEJUM_API_URL;

/** The Etsy shop whose rating and reviews the site shows. The ERP answers only
 *  for a shop connected on its Etsy page. */
export const ETSY_SHOP = 'PearlinsLinen';
export const ETSY_SHOP_URL = `https://www.etsy.com/shop/${ETSY_SHOP}`;

type EtsyReviews = {
  average: number | null;
  count: number;
  reviews: {
    rating: number;
    text: string;
    language: string;
    image: string | null;
    created: number;
    /** The text in the site's other languages; empty until the ERP has made them. */
    translations?: Record<string, string>;
  }[];
};

/** The shop's reviews, newest first, read from Etsy by the ERP. Null when the
 *  ERP has no answer. Server side only. */
export async function fetchEtsyReviews(): Promise<EtsyReviews | null> {
  try {
    const response = await fetch(`${API}/integrations/api/etsy_reviews/?shop=${ETSY_SHOP}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? ((await response.json()) as EtsyReviews) : null;
  } catch {
    return null;
  }
}

/** Etsy keeps each photo in several sizes; the full one is several times the
 *  weight a card needs. */
export const etsyCardPhoto = (url: string) => url.replace('/iap_fullxfull.', '/iap_640x640.');
