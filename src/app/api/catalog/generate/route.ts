import { NextRequest, NextResponse } from 'next/server';
import { buildCatalogPdf } from '@/lib/catalogPdf';

export async function POST(request: NextRequest) {
    try {
        const { products, locale = 'en' } = await request.json();
        if (!Array.isArray(products) || products.length === 0) {
            return NextResponse.json({ success: false, error: 'No products' }, { status: 400 });
        }

        const pdf = await buildCatalogPdf(products, locale);
        return new NextResponse(new Uint8Array(pdf), {
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="demfirat-catalog-${Date.now()}.pdf"`,
            },
        });
    } catch (error) {
        console.error('PDF error:', error);
        return NextResponse.json({ success: false, error: 'The PDF could not be made' }, { status: 500 });
    }
}
