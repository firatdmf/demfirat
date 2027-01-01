import { NextRequest, NextResponse, after } from 'next/server';
import { sendEmail } from '@/lib/email';
import { welcomeEmail } from '@/lib/welcomeEmail';
import { checkRecaptcha } from '@/lib/recaptcha';

const BACKEND_URL = process.env.NEXT_PUBLIC_NEJUM_API_URL || 'http://127.0.0.1:8000';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const verdict = await checkRecaptcha(body.recaptchaToken);
        if (verdict !== 'ok') {
            return NextResponse.json(
                { success: false, error: verdict === 'bot' ? 'bot' : 'unverified' },
                { status: 403 }
            );
        }

        // The footer form and the blog's subscribe box take one way to reach
        // the person: an email address or a phone number. No sign-up here
        // earns a discount code (the 15% pop-up is gone).
        const contact = String(body.contact ?? body.email ?? '').trim();
        const contactEmail = contact.includes('@') ? contact : '';
        const contactPhone = contactEmail ? '' : contact;
        const subscribeBody = { email: contactEmail, phone: contactPhone, skip_discount: true, language: body.locale };

        // Call Django backend to validate and create subscription. The key
        // proves the call comes from this server, after the reCAPTCHA check
        // above: the ERP refuses sign-ups without it.
        const response = await fetch(`${BACKEND_URL}/marketing/api/subscribe/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Storefront-Key': process.env.STOREFRONT_API_KEY ?? '',
            },
            body: JSON.stringify(subscribeBody),
        });

        const data = await response.json();

        // A short welcome; someone who left a phone number has no inbox to
        // welcome. The email goes out after the answer: talking to the mail
        // server takes seconds, and the visitor is waiting on "Subscribed".
        if (data.success) {
            if (contactEmail) {
                const welcome = welcomeEmail(contactEmail, body.locale, body.source === 'blog' ? 'blog' : 'footer');
                after(async () => {
                    const sent = await sendEmail(contactEmail, welcome.subject, welcome.html);
                    console.log('[Subscribe] Welcome email', sent.success ? 'sent to:' : 'failed for:', contactEmail);
                });
            }
            return NextResponse.json({ success: true });
        }

        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('[Subscribe API] Error:', error);
        return NextResponse.json(
            { success: false, error: 'server' },
            { status: 500 }
        );
    }
}
