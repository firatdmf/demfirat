import { NextRequest, NextResponse } from 'next/server';
import { withoutPrice, withoutVariantPrices } from '@/lib/noPrices';

// In-memory cache
let cachedProducts: any[] = [];
let cacheTimestamp: number = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache
let loading: Promise<any[]> | null = null;

// Every page asks for this list a second after it opens, and reading it is
// the ERP's heaviest answer, so visitors share one read. Without that, a
// restarted storefront sent one per visitor until the first came back, and
// the ERP stopped answering anybody. An old list is served while the new
// one is read.
async function getProductsWithDetails(): Promise<any[]> {
    const held = cachedProducts.length > 0;
    if (held && (Date.now() - cacheTimestamp) < CACHE_DURATION) {
        return cachedProducts;
    }
    loading ??= readProducts().finally(() => { loading = null; });
    if (held) {
        loading.catch((error) => console.error('[SEARCH API] Refresh failed:', error));
        return cachedProducts;
    }
    return loading;
}

async function readProducts(): Promise<any[]> {
    // Fetch fresh products from both categories
    const baseUrl = process.env.NEXT_PUBLIC_NEJUM_API_URL;

    // Fetch both fabric and ready_made_curtain products
    const categories = ['fabric', 'ready-made_curtain'];
    const allProducts: any[] = [];
    const allVariants: any[] = [];
    const allVariantAttributes: any[] = [];
    const allVariantAttributeValues: any[] = [];
    let complete = true;

    for (const category of categories) {
        try {
            const apiUrl = `${baseUrl}/marketing/api/get_products?product_category=${category}`;
            const response = await fetch(apiUrl, { cache: 'no-store', signal: AbortSignal.timeout(30_000) });

            if (response.ok) {
                const data = await response.json();
                // No prices: they are for signed-in customers (lib/noPrices.ts).
                const products = (data.products || []).map((p: any) => withoutPrice({
                    ...p,
                    product_category: category
                }));
                console.log(`[SEARCH API] Fetched ${products.length} products for ${category}`);
                allProducts.push(...products);
                allVariants.push(...withoutVariantPrices(data.product_variants));
                allVariantAttributes.push(...(data.product_variant_attributes || []));
                allVariantAttributeValues.push(...(data.product_variant_attribute_values || []));
            } else {
                complete = false;
                console.error(`[SEARCH API] Failed to fetch ${category}: ${response.status}`);
            }
        } catch (error) {
            complete = false;
            console.error(`[SEARCH API] Error fetching ${category}:`, error);
        }
    }

    // Find the color attribute
    const colorAttribute = allVariantAttributes.find((attr: any) =>
        attr.name?.toLowerCase() === 'color'
    );

    // Create maps for each product
    const priceMap: Record<number, number[]> = {};
    const colorMap: Record<number, string[]> = {};

    // Build price map: product_id -> [all variant prices]
    allVariants.forEach((v: any) => {
        if (v.product_id && v.variant_price && Number(v.variant_price) > 0) {
            if (!priceMap[v.product_id]) priceMap[v.product_id] = [];
            priceMap[v.product_id].push(Number(v.variant_price));
        }
    });

    // Build color map: product_id -> [color names]
    if (colorAttribute) {
        // Get color values for each variant
        allVariants.forEach((v: any) => {
            if (v.product_id && v.product_variant_attribute_values) {
                v.product_variant_attribute_values.forEach((valueId: number) => {
                    const attrValue = allVariantAttributeValues.find((av: any) =>
                        av.id === valueId && av.product_variant_attribute_id === colorAttribute.id
                    );
                    if (attrValue && attrValue.product_variant_attribute_value) {
                        const colorName = attrValue.product_variant_attribute_value.trim();
                        if (!colorMap[v.product_id]) colorMap[v.product_id] = [];
                        if (!colorMap[v.product_id].includes(colorName)) {
                            colorMap[v.product_id].push(colorName);
                        }
                    }
                });
            }
        });
    }

    // Enrich products with price range and colors
    const products = allProducts.map((p: any) => {
        const productId = p.id || p.pk;
        const prices = priceMap[productId] || [];
        const colors = colorMap[productId] || [];

        let minPrice = null;
        let maxPrice = null;
        if (prices.length > 0) {
            minPrice = Math.min(...prices);
            maxPrice = Math.max(...prices);
        }

        return {
            ...p,
            price: minPrice || p.price,
            minPrice,
            maxPrice,
            colors: colors.slice(0, 6) // Max 6 colors
        };
    });

    // A list with a group missing is never kept over a whole one.
    if (complete || cachedProducts.length === 0) cachedProducts = products;
    cacheTimestamp = Date.now();
    console.log('[SEARCH API] Read', products.length, 'products (fabric + ready_made_curtain)');
    return cachedProducts;
}

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q') || '';
    const limit = parseInt(searchParams.get('limit') || '10');

    if (query.length < 2 && query !== '__all__') {
        return NextResponse.json({ products: [] });
    }

    try {
        const allProducts = await getProductsWithDetails();

        if (query === '__all__') {
            return NextResponse.json({
                products: allProducts.slice(0, limit),
                total: allProducts.length,
            });
        }

        const searchLower = query.toLowerCase();
        const filteredProducts = allProducts.filter((product: any) => {
            const title = (product.title || '').toLowerCase();
            const sku = (product.sku || '').toLowerCase();
            const description = (product.description || '').toLowerCase();
            return title.includes(searchLower) || sku.includes(searchLower) || description.includes(searchLower);
        });

        return NextResponse.json({
            products: filteredProducts.slice(0, limit),
            total: filteredProducts.length,
        });
    } catch (error) {
        console.error('[SEARCH API] Error:', error);
        return NextResponse.json({ products: [], error: String(error) }, { status: 500 });
    }
}

// Read once as the server starts, so the first visitor needn't wait.
if (typeof window === 'undefined') {
    getProductsWithDetails().catch(() => { });
}
