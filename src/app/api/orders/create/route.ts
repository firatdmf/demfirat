import { NextRequest, NextResponse } from 'next/server';
import { BRAND } from '@/lib/brandColors';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/utils/authOptions';
import { sendEmail } from '@/lib/email';
import { countryName } from '@/lib/countries';

export async function POST(request: NextRequest) {
  // Orders are for signed-in customers only. The ERP takes the customer
  // from the token their login issued, never from the body.
  const session = await getServerSession(authOptions);
  const erpToken = (session?.user as { erpToken?: string } | undefined)?.erpToken;
  if (!erpToken) {
    return NextResponse.json({ success: false, error: 'Sign in to place an order' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      userId,
      isGuestCheckout,
      guestInfo,
      paymentData,
      cartItems,
      deliveryAddress,
      billingAddress,
      exchangeRate,
      originalCurrency,
      originalPrice
    } = body;

    console.log('===== CREATE ORDER =====');
    console.log('User ID:', userId);
    console.log('Is Guest Checkout:', isGuestCheckout);
    console.log('Guest Info:', guestInfo);
    console.log('Cart Items:', cartItems?.length);

    // Prepare order data for Django backend
    const orderData = {
      // Payment info — the site takes no payment. Every order is a request
      // our team follows up on to arrange payment (see the checkout page's
      // contact notice).
      payment_id: null,
      payment_status: 'pending',
      payment_method: 'contact_after_order',

      // Pricing info
      original_currency: originalCurrency || 'USD',
      original_price: originalPrice,
      paid_currency: paymentData?.currency || 'TRY',
      paid_amount: paymentData?.paidPrice,
      exchange_rate: exchangeRate,

      // Delivery Address (flat structure)
      delivery_address_title: deliveryAddress?.title,
      delivery_address: deliveryAddress?.address,
      delivery_city: deliveryAddress?.city,
      delivery_country: deliveryAddress?.country,
      delivery_phone: deliveryAddress?.phone,

      // Billing Address (flat structure)
      billing_address_title: billingAddress?.title,
      billing_address: billingAddress?.address,
      billing_city: billingAddress?.city,
      billing_country: billingAddress?.country,
      billing_phone: billingAddress?.phone,

      // Order items
      items: cartItems?.map((item: any) => {
        // Determine if custom and compute fabric usage (meters)
        let isCustom = !!item.is_custom_curtain;
        let fabricMeters = 0;
        let quantity = parseFloat(item.quantity);
        let price = item.product?.price;

        if (isCustom && item.custom_attributes) {
          const width = parseFloat(item.custom_attributes.width) || 0;
          const pleatDensity = item.custom_attributes.pleatDensity || '1x2';
          const wingType = item.custom_attributes.wingType || 'single';
          let densityMultiplier = 1;
          if (pleatDensity !== '0') {
            const parts = pleatDensity.split('x');
            if (parts.length === 2) {
              densityMultiplier = parseFloat(parts[1]);
            }
          }
          const widthMeters = width / 100;
          // Calculate fabric for 1 curtain
          let fabricPerCurtain = widthMeters * densityMultiplier * (wingType === 'double' ? 2 : 1);
          // Total fabric = fabric per curtain * quantity (number of curtains)
          fabricMeters = fabricPerCurtain * quantity;
          // Keep the actual quantity from cart (number of curtains ordered)
          price = item.custom_price ?? price;
        }

        // A sample is a cut of the variant itself; the cart only marks it
        // "<sku>-SAMPLE" to keep it apart from a full order of the same.
        const unsample = (sku: string | null | undefined) => (sku || '').replace(/-SAMPLE$/i, '');
        return {
          product_sku: unsample(item.product_sku),
          product_variant_sku: unsample(item.variant_sku),
          quantity,
          price,
          is_custom_curtain: isCustom,
          custom_fabric_used_meters: fabricMeters > 0 ? Number(fabricMeters.toFixed(2)) : undefined,
          custom_attributes: item.custom_attributes || undefined,
          // Rolls picked off the stock list: the ERP holds these very
          // rolls, each for what it held when it was picked.
          stock_items: (item.stock_items || []).map((r: any) => ({ id: r.id, quantity: r.quantity })),
        };
      }),

      // Order metadata
      status: 'pending',
      notes: `Web order - not paid; contact the customer to arrange payment. Exchange rate: ${exchangeRate} USD/TRY`
    };

    console.log('Order data prepared:', orderData);

    // Send to Django backend
    const djangoUrl = `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/operating/orders/create/`;

    const response = await fetch(djangoUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${erpToken}`,
      },
      body: JSON.stringify(orderData)
    });

    if (response.status === 409) {
      // A picked roll was sold or cut since it went in the cart: nothing
      // was ordered, and the cart page says which roll to remove.
      const refused = await response.json().catch(() => ({}));
      // Or a line names no variant the catalog has (renamed, or never
      // chosen): nothing was ordered either, and the cart is put right first.
      if ((refused.unknown || []).length) {
        return NextResponse.json({ success: false, error: 'items_unknown', unknown: refused.unknown },
          { status: 409 });
      }
      // Or a picked roll stands where it can't be sent to the delivery
      // country (the ERP's shipping rules).
      if ((refused.blocked || []).length) {
        return NextResponse.json({ success: false, error: 'rolls_blocked', blocked: refused.blocked },
          { status: 409 });
      }
      return NextResponse.json({ success: false, error: 'rolls_gone', gone: refused.gone || [] },
        { status: 409 });
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Django backend error:', errorText);
      throw new Error(`Django backend returned ${response.status}`);
    }

    const result = await response.json();

    console.log('===== ORDER CREATED =====');
    console.log('Order ID:', result.order_id || result.id);

    // ===== SİPARİŞ ONAY MAİLİ (fire-and-forget) =====
    try {
      const customerEmail = guestInfo?.email || paymentData?.email;
      const customerName = `${deliveryAddress?.first_name || guestInfo?.firstName || ''} ${deliveryAddress?.last_name || guestInfo?.lastName || ''}`.trim() || 'Değerli Müşterimiz';
      const orderId = result.order_id || result.id;
      const totalTRY = parseFloat(paymentData?.paidPrice) || 0;
      const currency = paymentData?.currency || 'TRY';

      if (customerEmail) {
        const itemsHtml = (cartItems || []).map((item: any) => {
          const title = item.product?.title || item.product_sku || 'Ürün';
          const qty = item.quantity || 1;
          const isCustom = item.is_custom_curtain;
          const attrs = item.custom_attributes;
          let details = '';
          if (isCustom && attrs) {
            details = `<br><span style="font-size:12px;color:#888;">Özel Dikim: ${attrs.width || ''}×${attrs.height || ''}cm, ${attrs.pleatDensity || ''}, ${attrs.wingType === 'double' ? 'Çift Kanat' : 'Tek Kanat'}</span>`;
          }
          return `
            <tr>
              <td style="padding:10px 12px;border-bottom:1px solid ${BRAND.emailLine};font-family:'Montserrat',Arial,sans-serif;font-size:14px;color:#333;">${title}${details}</td>
              <td style="padding:10px 12px;border-bottom:1px solid ${BRAND.emailLine};font-family:'Montserrat',Arial,sans-serif;font-size:14px;color:#333;text-align:center;">${qty}</td>
            </tr>`;
        }).join('');

        const emailHtml = `
<!DOCTYPE html>
<html>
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
            <h1 style="font-family:'Jost','Montserrat',Arial,sans-serif;font-size:24px;font-weight:600;color:#1a1a1a;margin:0;">Siparişiniz Alındı!</h1>
          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="padding:0 40px 24px;text-align:center;">
            <p style="font-family:'Montserrat',Arial,sans-serif;font-size:14px;color:#777;margin:0;">Merhaba ${customerName}, siparişiniz başarıyla oluşturuldu.</p>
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
                      <td style="font-family:'Montserrat',Arial,sans-serif;font-size:13px;color:#888;padding-bottom:6px;">Sipariş No</td>
                      <td style="font-family:'Montserrat',Arial,sans-serif;font-size:13px;color:#888;padding-bottom:6px;text-align:right;">Toplam Tutar</td>
                    </tr>
                    <tr>
                      <td style="font-family:'Montserrat',Arial,sans-serif;font-size:18px;font-weight:700;color:#1a1a1a;">#${orderId}</td>
                      <td style="font-family:'Montserrat',Arial,sans-serif;font-size:18px;font-weight:700;color:${BRAND.dark};text-align:right;">${totalTRY.toFixed(2)} ${currency}</td>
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
            <h3 style="font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:600;color:#333;margin:0 0 12px;">Sipariş Edilen Ürünler</h3>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BRAND.emailLine};border-radius:8px;overflow:hidden;">
              <tr style="background:${BRAND.ivory};">
                <td style="padding:10px 12px;font-family:'Montserrat',Arial,sans-serif;font-size:12px;font-weight:600;color:#888;text-transform:uppercase;">Ürün</td>
                <td style="padding:10px 12px;font-family:'Montserrat',Arial,sans-serif;font-size:12px;font-weight:600;color:#888;text-transform:uppercase;text-align:center;">Adet</td>
              </tr>
              ${itemsHtml}
            </table>
          </td>
        </tr>

        <!-- Delivery Address -->
        <tr>
          <td style="padding:0 40px 24px;">
            <h3 style="font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:600;color:#333;margin:0 0 8px;">Teslimat Adresi</h3>
            <p style="font-family:'Montserrat',Arial,sans-serif;font-size:13px;color:#555;margin:0;line-height:1.6;">
              ${deliveryAddress?.first_name || ''} ${deliveryAddress?.last_name || ''}<br>
              ${deliveryAddress?.address || ''}<br>
              ${deliveryAddress?.city || ''} ${countryName(deliveryAddress?.country, 'tr')}<br>
              ${deliveryAddress?.phone || ''}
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
            <p style="font-family:'Montserrat',Arial,sans-serif;font-size:13px;color:#888;margin:0 0 16px;">Siparişiniz en kısa sürede kargoya verilecektir.</p>
            <a href="https://www.demfirat.com" style="display:inline-block;padding:12px 32px;background:${BRAND.dark};color:white;text-decoration:none;border-radius:30px;font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:600;">Alışverişe Devam Et</a>
          </td>
        </tr>

        <!-- Bottom Bar -->
        <tr>
          <td style="background:${BRAND.emailBand};padding:16px 40px;text-align:center;">
            <p style="font-family:'Montserrat',Arial,sans-serif;font-size:11px;color:#aaa;margin:0;">© ${new Date().getFullYear()} Demfirat Karven. Tüm hakları saklıdır.</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

        sendEmail(customerEmail, `Siparişiniz Alındı - #${orderId}`, emailHtml)
          .then(r => { if (r.success) console.log('✅ Sipariş onay maili gönderildi:', customerEmail); else console.warn('⚠️ Mail gönderilemedi:', r.error); })
          .catch(e => console.error('⚠️ Mail hatası:', e.message));

        // Admin bilgilendirme maili
        sendEmail('firat@nejum.com', `Yeni Sipariş - #${orderId} | ${customerName}`, emailHtml)
          .then(r => { if (r.success) console.log('✅ Admin bilgi maili gönderildi'); })
          .catch(() => {});
      }
    } catch (e) {
      // ignore - mail gönderemezse sipariş yine geçerli
    }

    return NextResponse.json({
      success: true,
      order: result,
      invoice: null
    });

  } catch (error: any) {
    console.error('Order creation error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create order',
        details: error.message
      },
      { status: 500 }
    );
  }
}
