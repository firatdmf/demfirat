import { NextRequest, NextResponse } from 'next/server';
import { buildCatalogPdf } from '@/lib/catalogPdf';
import { buildCatalogProducts } from '@/lib/catalogProducts';
import { getLocalizedProductField } from '@/lib/productUtils';

/** The PDF button on a product: the same page the catalog has, for that product alone. */
export async function GET(request: NextRequest) {
  const sku = request.nextUrl.searchParams.get('sku');
  const locale = request.nextUrl.searchParams.get('locale') || 'en';
  if (!sku) return new NextResponse('SKU is required', { status: 400 });

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/marketing/api/get_product?product_sku=${encodeURIComponent(sku)}`
    );
    const data = response.ok ? await response.json() : null;
    if (!data?.product) return new NextResponse('Product not found', { status: 404 });

    // Only what is on sale, the way ProductCard does.
    const onSale = (data.product_variants || [])
      .filter((v: any) => v.variant_featured !== false && !(v.variant_quantity != null && Number(v.variant_quantity) <= 0))
      // No prices in a PDF anybody can download (lib/noPrices.ts).
      .map((v: any) => ({ ...v, product_id: data.product.id, variant_price: null }));

    const [product] = buildCatalogProducts(
      [{
        ...data.product,
        price: null,
        title: getLocalizedProductField(data.product, 'title', locale),
        description: getLocalizedProductField(data.product, 'description', locale),
      }],
      onSale,
      data.product_variant_attributes || [],
      data.product_variant_attribute_values || [],
    );

    const pdf = await buildCatalogPdf([product], locale);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Demfirat-${sku.replace(/[^\w.-]/g, '_')}.pdf"`,
      },
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    return new NextResponse('Error generating PDF', { status: 500 });
  }
}
