import { BRAND } from '@/lib/brandColors';
import { countryName } from '@/lib/countries';
import { getLocalizedProductField } from '@/lib/productUtils';
// The email that confirms an order, in the language the customer ordered in.

const SITE = 'https://www.demfirat.com';

const text = {
    en: {
        subject: 'We Received Your Order',
        heading: 'We Received Your Order!',
        greeting: (name: string) => `Hello ${name}, your order has been placed.`,
        customer: 'Customer',
        orderNo: 'Order No.',
        total: 'Total',
        items: 'Ordered Items',
        product: 'Product',
        quantity: 'Qty',
        custom: 'Custom Made',
        singleWing: 'Single Wing',
        doubleWing: 'Double Wing',
        address: 'Delivery Address',
        next: 'Your order will be shipped as soon as possible.',
        button: 'Continue Shopping',
        rights: 'All rights reserved.',
    },
    tr: {
        subject: 'Siparişiniz Alındı',
        heading: 'Siparişiniz Alındı!',
        greeting: (name: string) => `Merhaba ${name}, siparişiniz başarıyla oluşturuldu.`,
        customer: 'Değerli Müşterimiz',
        orderNo: 'Sipariş No',
        total: 'Toplam Tutar',
        items: 'Sipariş Edilen Ürünler',
        product: 'Ürün',
        quantity: 'Adet',
        custom: 'Özel Dikim',
        singleWing: 'Tek Kanat',
        doubleWing: 'Çift Kanat',
        address: 'Teslimat Adresi',
        next: 'Siparişiniz en kısa sürede kargoya verilecektir.',
        button: 'Alışverişe Devam Et',
        rights: 'Tüm hakları saklıdır.',
    },
    ru: {
        subject: 'Ваш заказ принят',
        heading: 'Ваш заказ принят!',
        greeting: (name: string) => `Здравствуйте, ${name}! Ваш заказ успешно оформлен.`,
        customer: 'уважаемый клиент',
        orderNo: 'Номер заказа',
        total: 'Общая сумма',
        items: 'Заказанные товары',
        product: 'Товар',
        quantity: 'Кол-во',
        custom: 'Индивидуальный пошив',
        singleWing: 'Одно крыло',
        doubleWing: 'Двойное крыло',
        address: 'Адрес доставки',
        next: 'Ваш заказ будет отправлен в ближайшее время.',
        button: 'Продолжить покупки',
        rights: 'Все права защищены.',
    },
    pl: {
        subject: 'Otrzymaliśmy Twoje zamówienie',
        heading: 'Otrzymaliśmy Twoje zamówienie!',
        greeting: (name: string) => `Dzień dobry, ${name}! Twoje zamówienie zostało złożone.`,
        customer: 'Drogi Kliencie',
        orderNo: 'Numer zamówienia',
        total: 'Całkowita kwota',
        items: 'Zamówione produkty',
        product: 'Produkt',
        quantity: 'Ilość',
        custom: 'Szycie na miarę',
        singleWing: 'Pojedyncze skrzydło',
        doubleWing: 'Podwójne skrzydło',
        address: 'Adres dostawy',
        next: 'Twoje zamówienie zostanie wysłane najszybciej, jak to możliwe.',
        button: 'Kontynuuj zakupy',
        rights: 'Wszelkie prawa zastrzeżone.',
    },
};

type Lang = keyof typeof text;

/** What a customer typed, safe to place inside the email's HTML. */
function escapeHtml(value: unknown): string {
    return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface OrderEmailData {
    orderId: string | number;
    customerName: string;
    total: number;
    currency: string;
    items: any[];
    deliveryAddress: any;
}

export function orderEmail(order: OrderEmailData, locale: unknown) {
    const lang: Lang = locale === 'tr' || locale === 'ru' || locale === 'pl' ? locale : 'en';
    const t = text[lang];
    // English is the site's default language and carries no prefix.
    const home = lang === 'en' ? SITE : `${SITE}/${lang}`;
    const to = order.deliveryAddress || {};

    const itemsHtml = order.items.map((item: any) => {
        const title = (item.product && getLocalizedProductField(item.product, 'title', lang)) || item.product_sku || t.product;
        const attrs = item.custom_attributes;
        const details = item.is_custom_curtain && attrs
            ? `<br><span style="font-size:12px;color:#888;">${t.custom}: ${escapeHtml(attrs.width)}×${escapeHtml(attrs.height)}cm, ${escapeHtml(attrs.pleatDensity)}, ${attrs.wingType === 'double' ? t.doubleWing : t.singleWing}</span>`
            : '';
        const cell = `padding:10px 12px;border-bottom:1px solid ${BRAND.emailLine};font-family:'Montserrat',Arial,sans-serif;font-size:14px;color:#333;`;
        return `
            <tr>
              <td style="${cell}">${escapeHtml(title)}${details}</td>
              <td style="${cell}text-align:center;">${escapeHtml(item.quantity || 1)}</td>
            </tr>`;
    }).join('');

    const html = `
<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:${BRAND.emailPage};font-family:'Montserrat',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.emailPage};padding:30px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:white;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">

        <!-- Header with Logo -->
        <tr>
          <td style="background:${BRAND.emailBand};padding:28px 0;text-align:center;">
            <span style="font-family:'Jost','Montserrat',Arial,sans-serif;font-size:28px;font-weight:500;color:${BRAND.dark};letter-spacing:2px;">DEMFIRAT</span>
          </td>
        </tr>

        <!-- Success Icon -->
        <tr>
          <td style="padding:30px 40px 10px;text-align:center;">
            <div style="width:64px;height:64px;background:linear-gradient(135deg,#27ae60,#2ecc71);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;">
              <span style="color:white;font-size:32px;">✓</span>
            </div>
          </td>
        </tr>

        <!-- Title -->
        <tr>
          <td style="padding:16px 40px 8px;text-align:center;">
            <h1 style="font-family:'Jost','Montserrat',Arial,sans-serif;font-size:24px;font-weight:600;color:#1a1a1a;margin:0;">${t.heading}</h1>
          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="padding:0 40px 24px;text-align:center;">
            <p style="font-family:'Montserrat',Arial,sans-serif;font-size:14px;color:#777;margin:0;">${t.greeting(escapeHtml(order.customerName || t.customer))}</p>
          </td>
        </tr>

        <!-- Order Info Box -->
        <tr>
          <td style="padding:0 40px 24px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.ivory};border-radius:8px;padding:16px;">
              <tr>
                <td style="padding:12px 16px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="font-family:'Montserrat',Arial,sans-serif;font-size:13px;color:#888;padding-bottom:6px;">${t.orderNo}</td>
                      <td style="font-family:'Montserrat',Arial,sans-serif;font-size:13px;color:#888;padding-bottom:6px;text-align:right;">${t.total}</td>
                    </tr>
                    <tr>
                      <td style="font-family:'Montserrat',Arial,sans-serif;font-size:18px;font-weight:700;color:#1a1a1a;">#${order.orderId}</td>
                      <td style="font-family:'Montserrat',Arial,sans-serif;font-size:18px;font-weight:700;color:${BRAND.dark};text-align:right;">${order.total.toFixed(2)} ${order.currency}</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Items Table -->
        <tr>
          <td style="padding:0 40px 24px;">
            <h3 style="font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:600;color:#333;margin:0 0 12px;">${t.items}</h3>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BRAND.emailLine};border-radius:8px;overflow:hidden;">
              <tr style="background:${BRAND.ivory};">
                <td style="padding:10px 12px;font-family:'Montserrat',Arial,sans-serif;font-size:12px;font-weight:600;color:#888;text-transform:uppercase;">${t.product}</td>
                <td style="padding:10px 12px;font-family:'Montserrat',Arial,sans-serif;font-size:12px;font-weight:600;color:#888;text-transform:uppercase;text-align:center;">${t.quantity}</td>
              </tr>
              ${itemsHtml}
            </table>
          </td>
        </tr>

        <!-- Delivery Address -->
        <tr>
          <td style="padding:0 40px 24px;">
            <h3 style="font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:600;color:#333;margin:0 0 8px;">${t.address}</h3>
            <p style="font-family:'Montserrat',Arial,sans-serif;font-size:13px;color:#555;margin:0;line-height:1.6;">
              ${escapeHtml(`${to.first_name || ''} ${to.last_name || ''}`)}<br>
              ${escapeHtml(to.address)}<br>
              ${escapeHtml(`${to.city || ''} ${countryName(to.country, lang)}`)}<br>
              ${escapeHtml(to.phone)}
            </p>
          </td>
        </tr>

        <!-- Divider -->
        <tr>
          <td style="padding:0 40px;">
            <div style="height:1px;background:linear-gradient(90deg,transparent,${BRAND.dark},transparent);"></div>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding:24px 40px 30px;text-align:center;">
            <p style="font-family:'Montserrat',Arial,sans-serif;font-size:13px;color:#888;margin:0 0 16px;">${t.next}</p>
            <a href="${home}" style="display:inline-block;padding:12px 32px;background:${BRAND.dark};color:white;text-decoration:none;border-radius:30px;font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:600;">${t.button}</a>
          </td>
        </tr>

        <!-- Bottom Bar -->
        <tr>
          <td style="background:${BRAND.emailBand};padding:16px 40px;text-align:center;">
            <p style="font-family:'Montserrat',Arial,sans-serif;font-size:11px;color:#aaa;margin:0;">© ${new Date().getFullYear()} DEMFIRAT. ${t.rights}</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

    return { subject: `${t.subject} - #${order.orderId}`, html };
}
