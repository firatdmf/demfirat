import { NextRequest, NextResponse } from 'next/server';
import { catalogEmail, catalogText } from '@/lib/catalogEmail';
import { sendEmail } from '@/lib/email';
import { checkRecaptcha } from '@/lib/recaptcha';

const BACKEND_URL = process.env.NEXT_PUBLIC_NEJUM_API_URL || 'http://127.0.0.1:8000';

export async function POST(request: NextRequest) {
    let say = catalogText('en');
    try {
        const body = await request.json();
        const { email, name, phone, products, locale } = body;
        say = catalogText(locale);

        if (!email || !name || !phone) {
            return NextResponse.json({ success: false, error: say.missing }, { status: 400 });
        }

        // A catalog request sends an email to the address given: only a
        // person, as reCAPTCHA judges it, may ask for one.
        if (await checkRecaptcha(body.recaptchaToken) !== 'ok') {
            return NextResponse.json({ success: false, error: say.unverified }, { status: 403 });
        }

        // 1. Backend Newsletter Subscription and Discount Code Generation
        const subscribeResponse = await fetch(`${BACKEND_URL}/marketing/api/subscribe/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // The ERP takes sign-ups only from this server (see /api/subscribe).
                'X-Storefront-Key': process.env.STOREFRONT_API_KEY ?? '',
            },
            body: JSON.stringify({ email, phone, name }),
        });

        const subscribeData = await subscribeResponse.json();
        let discountCode = '';
        if (subscribeData.success && subscribeData.code) {
            discountCode = subscribeData.code;
        }

        // 2. Generate PDF using our existing internal API
        // We call the same origin Next.js API route to generate the PDF buffer
        const protocol = request.headers.get('x-forwarded-proto') || 'http';
        const host = request.headers.get('host');
        // Use full URL to self in Next.js Server Components / API
        const selfUrl = `${protocol}://${host}/api/catalog/generate`;

        let pdfBuffer: Buffer | null = null;
        try {
            const pdfGenResponse = await fetch(selfUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ products, locale })
            });

            if (pdfGenResponse.ok) {
                const arrayBuffer = await pdfGenResponse.arrayBuffer();
                pdfBuffer = Buffer.from(arrayBuffer);
            } else {
                console.error('[Catalog Email] PDF Generation failed internally:', await pdfGenResponse.text());
                return NextResponse.json({ success: false, error: say.failed }, { status: 500 });
            }
        } catch (pdfError) {
            console.error('[Catalog Email] Failed to fetch PDF:', pdfError);
            return NextResponse.json({ success: false, error: say.failed }, { status: 500 });
        }

        // 3. Send the Email with Attachment
        const mail = catalogEmail(String(name), locale);

        const attachments = [];
        if (pdfBuffer) {
            attachments.push({
                filename: mail.filename,
                content: pdfBuffer,
                contentType: 'application/pdf'
            });
        }

        const emailResult = await sendEmail(
            email,
            mail.subject,
            mail.html,
            attachments
        );

        if (!emailResult.success) {
            console.error('[Catalog Email] Failed to send email.', emailResult.error);
            return NextResponse.json({ success: false, error: say.failed }, { status: 500 });
        }

        return NextResponse.json({ success: true, message: say.sent }, { status: 200 });

    } catch (error) {
        console.error('[Catalog Email API] Error:', error);
        return NextResponse.json(
            { success: false, error: say.failed },
            { status: 500 }
        );
    }
}
