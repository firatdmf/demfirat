import { NextRequest, NextResponse } from 'next/server';
import { buildProductPdf } from '@/lib/productPdf';

// /product/fabric/N1306/pdf?variant=G24-CRYSTAL&image=4808, beside the product
// page and naming the variant the way it does. image is the id of the product
// photo to show large; without it, the variant's first photo, else the product's.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string; product_sku: string }> }
) {
  try {
    const { locale, product_sku } = await params;
    const sku = decodeURIComponent(product_sku);
    const wanted = request.nextUrl.searchParams.get('variant')?.toLowerCase();
    const imageId = request.nextUrl.searchParams.get('image');

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/marketing/api/get_product?product_sku=${encodeURIComponent(sku)}`,
      { next: { revalidate: 300 } }
    );
    if (response.status === 404) return new NextResponse('Product not found', { status: 404 });
    if (!response.ok) throw new Error(`get_product answered ${response.status} for ${sku}`);
    const data = await response.json();
    if (!data?.product) return new NextResponse('Product not found', { status: 404 });

    const variant = wanted && (data.product_variants || []).find((v: any) =>
      [wanted, `${sku}.${wanted}`.toLowerCase()].includes(String(v.variant_sku ?? '').toLowerCase())
      || String(v.id) === wanted
    );

    const pdf = await buildProductPdf(data, variant || null, imageId, locale);
    return new NextResponse(new Uint8Array(pdf), {
      headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline' },
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    return new NextResponse('Error generating PDF', { status: 500 });
  }
}
