import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/utils/authOptions';
import { sendEmail } from '@/lib/email';
import { orderEmail } from '@/lib/orderEmail';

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
      originalPrice,
      locale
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
      const customerName = `${deliveryAddress?.first_name || guestInfo?.firstName || ''} ${deliveryAddress?.last_name || guestInfo?.lastName || ''}`.trim();
      const orderId = result.order_id || result.id;
      const totalTRY = parseFloat(paymentData?.paidPrice) || 0;
      const currency = paymentData?.currency || 'TRY';

      if (customerEmail) {
        const order = { orderId, customerName, total: totalTRY, currency, items: cartItems || [], deliveryAddress };
        const mail = orderEmail(order, locale);

        sendEmail(customerEmail, mail.subject, mail.html)
          .then(r => { if (r.success) console.log('✅ Sipariş onay maili gönderildi:', customerEmail); else console.warn('⚠️ Mail gönderilemedi:', r.error); })
          .catch(e => console.error('⚠️ Mail hatası:', e.message));

        // Admin bilgilendirme maili
        sendEmail('firat@nejum.com', `Yeni Sipariş - #${orderId} | ${customerName}`, orderEmail(order, 'tr').html)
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
