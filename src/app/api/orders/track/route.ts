import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/orders/track?order_number=DK0000001
 * 
 * Proxy to Django backend for order tracking.
 */
export async function GET(request: NextRequest) {
    try {
        const orderNumber = request.nextUrl.searchParams.get('order_number');

        if (!orderNumber) {
            return NextResponse.json(
                { success: false, error: 'no_order_number' },
                { status: 400 }
            );
        }

        // Call Django backend
        const djangoUrl = `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/operating/orders/track/?order_number=${encodeURIComponent(orderNumber)}`;

        const response = await fetch(djangoUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        const data = await response.json();

        if (response.status >= 500) {
            console.error('Order tracking: ERP answered', response.status, data);
            return NextResponse.json({ success: false, error: 'order_lookup_failed' }, { status: response.status });
        }

        if (!response.ok) {
            return NextResponse.json(data, { status: response.status });
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error('Order tracking error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'order_lookup_failed',
                details: error.message,
            },
            { status: 500 }
        );
    }
}
