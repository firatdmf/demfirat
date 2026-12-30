import type { ProductCategory } from './interfaces';
import { fetchErpWordings } from './translate';

const API = process.env.NEXT_PUBLIC_NEJUM_API_URL;

/** A product group as the menu and the home page's cards show it. */
export type ProductGroup = { name: string; href: string; label: string; image: string | null };

async function getJson<T>(path: string): Promise<T | null> {
    try {
        const response = await fetch(new URL(`${API}${path}`), { next: { revalidate: 300 } });
        return response.ok ? ((await response.json()) as T) : null;
    } catch {
        return null;
    }
}

/** The product groups to offer, from the ERP: every group switched on for
 *  the storefront that has at least one product showing, with the ERP's name
 *  for it in the reader's language and the ERP's picture. Server side only;
 *  the product lists are the listing pages' own cached answers. */
export async function fetchProductGroups(locale: string): Promise<ProductGroup[]> {
    const [groups, wordings] = await Promise.all([
        getJson<ProductCategory[]>('/marketing/api/get_product_categories'),
        fetchErpWordings(),
    ]);

    const offered = await Promise.all((groups ?? []).map(async ({ name, image_url }) => {
        const listing = await getJson<{ products?: unknown[] }>(
            `/marketing/api/get_products?product_category=${encodeURIComponent(name)}`);
        if (!listing?.products?.length) return null;
        // The ERP keys a wording by the name in words: "bed_linen" → "bed linen".
        const words = name.replace(/_/g, ' ');
        const worded = wordings?.groups?.[words];
        return {
            name,
            href: `/${locale}/product/${name}`,
            label: worded?.[locale] ?? worded?.en ?? words.charAt(0).toUpperCase() + words.slice(1),
            image: image_url,
        };
    }));

    return offered
        .filter((group): group is ProductGroup => group !== null)
        .sort((a, b) => a.label.localeCompare(b.label, locale));
}
