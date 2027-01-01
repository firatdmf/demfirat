import { BRAND } from '@/lib/brandColors';
import { BRAND_MEDIA, brandMediaUrl } from '@/lib/brandMedia';
// The email that brings a customer the catalog they asked for, in the language
// they were using the site in, and what the form answers when it goes wrong.

const SITE = 'https://www.demfirat.com';

const text = {
    en: {
        subject: 'Your DEMFIRAT catalog is here 📖',
        heading: 'Your Catalog Is Ready 📖',
        body: (name: string) => `Hello ${name}, our DEMFIRAT | Karven product catalog is attached to this email.`,
        button: 'Visit Our Website',
        signoff: 'Warm regards,',
        file: 'Catalog',
        sent: 'The catalog has been sent.',
        missing: 'Please fill in your name, email and phone number.',
        unverified: 'We could not verify the request. Please refresh the page and try again.',
        failed: 'We could not send the catalog. Please try again.',
    },
    tr: {
        subject: 'İşte Kataloğunuz! 📖',
        heading: 'Kataloğunuz Hazır! 📖',
        body: (name: string) => `Merhaba ${name}, DEMFIRAT | Karven ürün kataloğumuz bu e-postanın ekinde yer almaktadır.`,
        button: 'Sitemizi Ziyaret Edin',
        signoff: 'Sevgilerle,',
        file: 'Katalog',
        sent: 'Katalog başarıyla gönderildi.',
        missing: 'Lütfen adınızı, e-posta adresinizi ve telefon numaranızı girin.',
        unverified: 'Doğrulama başarısız. Sayfayı yenileyip tekrar deneyin.',
        failed: 'Katalog gönderilemedi. Lütfen tekrar deneyin.',
    },
    ru: {
        subject: 'Ваш каталог DEMFIRAT 📖',
        heading: 'Ваш каталог готов 📖',
        body: (name: string) => `Здравствуйте, ${name}! Каталог продукции DEMFIRAT | Karven прикреплён к этому письму.`,
        button: 'Перейти на сайт',
        signoff: 'С уважением,',
        file: 'Katalog',
        sent: 'Каталог отправлен.',
        missing: 'Укажите имя, электронную почту и номер телефона.',
        unverified: 'Не удалось проверить запрос. Обновите страницу и попробуйте ещё раз.',
        failed: 'Не удалось отправить каталог. Попробуйте ещё раз.',
    },
};

type Lang = keyof typeof text;

function catalogLang(locale: unknown): Lang {
    return locale === 'tr' || locale === 'ru' ? locale : 'en';
}

export function catalogText(locale: unknown) {
    return text[catalogLang(locale)];
}

/** What a visitor typed, safe to place inside the email's HTML. */
function escapeHtml(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function catalogEmail(name: string, locale: unknown) {
    const lang = catalogLang(locale);
    const copy = text[lang];
    // English is the site's default language and carries no prefix.
    const home = lang === 'en' ? SITE : `${SITE}/${lang}`;

    const html = `
        <div lang="${lang}" style="font-family: 'Montserrat', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: ${BRAND.ivory};">
            <div style="text-align: center; margin-bottom: 30px;">
                <img src="${brandMediaUrl(BRAND_MEDIA.email)}" alt="DEMFIRAT" width="${BRAND_MEDIA.email.width}" height="${BRAND_MEDIA.email.height}" style="width: ${BRAND_MEDIA.email.width}px; height: ${BRAND_MEDIA.email.height}px;" />
            </div>

            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
                <h1 style="color: ${BRAND.text}; text-align: center; font-family: Georgia, serif; font-size: 28px; margin: 0 0 20px 0;">${copy.heading}</h1>

                <p style="color: #666; font-size: 16px; line-height: 1.6; text-align: center;">
                    ${copy.body(escapeHtml(name))}
                </p>
            </div>

            <div style="text-align: center; margin-top: 30px;">
                <a href="${home}" style="display: inline-block; background: ${BRAND.dark}; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">${copy.button}</a>
            </div>

            <p style="color: #999; font-size: 12px; text-align: center; margin-top: 40px;">
                ${copy.signoff}<br>
                <strong>DEMFIRAT | Karven</strong><br>
                <a href="${home}" style="color: ${BRAND.dark};">www.demfirat.com</a>
            </p>
        </div>
        `;

    return { subject: copy.subject, html, filename: `DEMFIRAT-${copy.file}-${Date.now()}.pdf` };
}
