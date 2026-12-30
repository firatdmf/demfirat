'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState, useEffect } from 'react';
import { FaShoppingCart, FaTrash, FaPlus, FaMinus, FaArrowRight, FaBox } from 'react-icons/fa';
import Link from 'next/link';
import classes from './page.module.css';
import { useCart } from '@/contexts/CartContext';
import { getLocalizedProductField } from '@/lib/productUtils';
import { translateTextSync } from '@/lib/translate';
import { useCurrency } from '@/contexts/CurrencyContext';
import GuestCheckoutModal from '@/components/GuestCheckoutModal';
import { erpFetch } from '@/lib/erpFetch';
import { countryName } from '@/lib/countries';

interface CartItem {
  id: number;
  product_sku: string;
  variant_sku: string | null;
  quantity: string;
  product_category?: string;
  variant_attributes?: { [key: string]: string };
  is_custom_curtain?: boolean;
  is_sample?: boolean;
  custom_attributes?: {
    mountingType?: string;
    pleatType?: string;
    pleatDensity?: string;
    width?: string;
    height?: string;
    wingType?: string;
  };
  custom_price?: string | number;
  // Rolls picked off the product page's stock list (StockPicker): the
  // line is those rolls, so its quantity is theirs and is not typed.
  stock_items?: PickedRoll[];
  product?: {
    title: string;
    price: string | number | null;
    primary_image: string;
    category?: string;
  };
}

interface PickedRoll {
  id: number;
  quantity: number;
  lot: string;
  location: string;
  city: string;
  country: string;
  still_free: boolean;
  unit: string;
}

export default function CartPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const locale = useLocale();
  const { refreshCart, guestCart, removeFromGuestCart, updateGuestCartQuantity, isGuest } = useCart();
  const { convertPrice } = useCurrency();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingItems, setUpdatingItems] = useState<Set<number | string>>(new Set());
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const tp = useTranslations('StockPicker');

  const rollPlace = (r: PickedRoll) =>
    r.city || r.country ? [r.city, countryName(r.country, locale)].filter(Boolean).join(', ') : r.location;
  const rollUnit = (code: string | undefined) =>
    code && tp.has(`unit.${code}`) ? tp(`unit.${code}`) : (code || '');
  const rollsGone = cartItems.some((item) => item.stock_items?.some((r) => !r.still_free));

  const t = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      myCart: { en: 'Shopping Cart', tr: 'Alışveriş Sepeti', ru: 'Корзина', pl: 'Koszyk' },
      emptyCart: { en: 'Your cart is empty', tr: 'Sepetiniz boş', ru: 'Ваша корзина пуста', pl: 'Twój koszyk jest pusty' },
      startShopping: { en: 'Start Shopping', tr: 'Alışverişe Başla', ru: 'Начать покупки', pl: 'Zacznij zakupy' },
      continueShopping: { en: 'Continue Shopping', tr: 'Alışverişe Devam Et', ru: 'Продолжить покупки', pl: 'Kontynuuj zakupy' },
      checkout: { en: 'Complete Shopping', tr: 'Alışverişi Tamamla', ru: 'Завершить покупки', pl: 'Zakończ zakupy' },
      quantity: { en: 'Quantity', tr: 'Miktar', ru: 'Количество', pl: 'Ilość' },
      subtotal: { en: 'Subtotal', tr: 'Ara Toplam', ru: 'Промежуточный итог', pl: 'Suma częściowa' },
      total: { en: 'Total', tr: 'Toplam', ru: 'Итого', pl: 'Suma' },
      loading: { en: 'Loading...', tr: 'Yükleniyor...', ru: 'Загрузка...', pl: 'Ładowanie...' },
      items: { en: 'items', tr: 'ürün', ru: 'товаров', pl: 'przedmiotów' },
      orderSummary: { en: 'Order Summary', tr: 'Sipariş Özeti', ru: 'Сводка заказа', pl: 'Podsumowanie zamówienia' },
      sample: { en: 'Sample', tr: 'Numune', ru: 'Образец', pl: 'Próbka' },
    };
    const lang = locale === 'tr' ? 'tr' : locale === 'ru' ? 'ru' : locale === 'pl' ? 'pl' : 'en';
    return translations[key]?.[lang] || key;
  };

  // Removed login redirect - guests can now use cart

  // Sayfa visibility değişiminde reload'u engelle
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && cartItems.length > 0) {
        // Sadece cart count'u güncelle, tüm sayfayı reload etme
        refreshCart();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [cartItems, refreshCart]);

  // Load cart based on authentication status
  useEffect(() => {
    if (status === 'loading') return;

    if (isGuest) {
      // For guests, load cart from context (localStorage)
      loadGuestCart();
    } else if (session?.user?.email && isInitialLoad) {
      // For authenticated users, load from API
      loadCart();
      setIsInitialLoad(false);
    }
  }, [session, isInitialLoad, status, isGuest, guestCart]);

  // Sample pricing: $0.10 per unit → 10 samples = $1
  const SAMPLE_UNIT_PRICE = 0.10;

  // Helper to determine the correct price for an item
  const getItemPrice = (item: any, productPrice: any, variantPrice: any) => {
    if (item.is_sample) return SAMPLE_UNIT_PRICE;
    if (item.is_custom_curtain && item.custom_price !== undefined && item.custom_price !== null) {
      return item.custom_price;
    }
    return variantPrice || productPrice || null;
  };

  // Load guest cart items with product details (BATCH)
  const loadGuestCart = async () => {
    if (guestCart.length === 0) {
      setCartItems([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      // Single batch request instead of N individual fetches
      const batchPayload = guestCart.map(item => ({
        product_sku: item.product_sku,
        variant_sku: item.variant_sku || null,
      }));

      const batchRes = await fetch('/api/cart/get-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: batchPayload }),
      });

      if (batchRes.ok) {
        const batchData = await batchRes.json();
        const batchItems = batchData.items || [];

        const itemsWithDetails = guestCart.map((item, idx) => {
          const detail = batchItems[idx];
          const price = getItemPrice(
            item,
            detail?.product?.price,
            detail?.variant?.variant_price
          );
          return {
            ...item,
            id: item.id as any,
            product_category: detail?.product_category || item.product_category,
            variant_attributes: detail?.variant_attributes || {},
            product: {
              title: getLocalizedProductField({ title: detail?.product?.title || item.product_sku, description: detail?.product?.description } as any, 'title', locale),
              price,
              primary_image: detail?.primary_image || detail?.product?.primary_image || '/media/woocommerce-placeholder.svg',
              category: detail?.product_category,
            },
          };
        });
        setCartItems(itemsWithDetails as CartItem[]);
      } else {
        // Fallback: show items with basic info
        setCartItems(guestCart.map(item => ({
          ...item,
          id: item.id as any,
          product: { title: item.product_sku, price: item.is_sample ? SAMPLE_UNIT_PRICE : null, primary_image: '/media/woocommerce-placeholder.svg' },
        })) as CartItem[]);
      }
    } catch (error) {
      console.error('Error loading guest cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCart = async (forceRefresh = false) => {
    // Eğer veri varsa ve force refresh değilse, tekrar yükleme
    if (cartItems.length > 0 && !forceRefresh) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const userId = (session?.user as any)?.id || session?.user?.email;
      const response = await erpFetch(
        `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/authentication/api/get_cart/${userId}/`
      );

      if (response.ok) {
        const data = await response.json();
        const items = data.cart_items || [];

        // Single batch request instead of N individual fetches
        const batchPayload = items.map((item: CartItem) => ({
          product_sku: item.product_sku,
          variant_sku: item.variant_sku || null,
        }));

        const batchRes = await fetch('/api/cart/get-items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: batchPayload }),
        });

        if (batchRes.ok) {
          const batchData = await batchRes.json();
          const batchItems = batchData.items || [];

          const itemsWithDetails = items.map((item: CartItem, idx: number) => {
            const detail = batchItems[idx];
            const price = getItemPrice(
              item,
              detail?.product?.price,
              detail?.variant?.variant_price
            );
            return {
              ...item,
              product_category: detail?.product_category || item.product_category,
              variant_attributes: detail?.variant_attributes || {},
              product: {
                title: getLocalizedProductField({ title: detail?.product?.title || item.product_sku, description: detail?.product?.description } as any, 'title', locale),
                price,
                primary_image: detail?.primary_image || detail?.product?.primary_image || '/media/woocommerce-placeholder.svg',
                category: detail?.product_category,
              },
            };
          });
          setCartItems(itemsWithDetails);
        } else {
          // Fallback
          setCartItems(items.map((item: CartItem) => ({
            ...item,
            product: { title: item.product_sku, price: null, primary_image: '/media/woocommerce-placeholder.svg' },
          })));
        }
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId: number | string, newQuantity: number) => {
    if (newQuantity < 0.1) return;
    setUpdatingItems(prev => new Set(prev).add(itemId));

    try {
      if (isGuest) {
        // For guests, update in context (localStorage)
        updateGuestCartQuantity(String(itemId), newQuantity.toString());
        setCartItems(prev =>
          prev.map(item =>
            item.id === itemId ? { ...item, quantity: newQuantity.toString() } : item
          )
        );
      } else {
        // For authenticated users, update via API
        const userId = (session?.user as any)?.id || session?.user?.email;
        const response = await erpFetch(
          `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/authentication/api/update_cart_item/${userId}/${itemId}/`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quantity: newQuantity.toString() }),
          }
        );

        if (response.ok) {
          setCartItems(prev =>
            prev.map(item =>
              item.id === itemId ? { ...item, quantity: newQuantity.toString() } : item
            )
          );
          await refreshCart();
        }
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  // Take one picked roll out of its line; the last one takes the line.
  const removeRoll = async (item: CartItem, rollId: number) => {
    setUpdatingItems(prev => new Set(prev).add(item.id));
    try {
      const userId = (session?.user as any)?.id || session?.user?.email;
      const response = await erpFetch(
        `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/authentication/api/update_cart_item/${userId}/${item.id}/`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stock_items: (item.stock_items || []).filter((r) => r.id !== rollId).map((r) => r.id),
          }),
        }
      );
      if (response.ok) {
        const data = await response.json();
        setCartItems(prev => data.cart_item
          ? prev.map(i => i.id === item.id
            ? { ...i, quantity: data.cart_item.quantity, stock_items: data.cart_item.stock_items } : i)
          : prev.filter(i => i.id !== item.id));
        await refreshCart();
      }
    } catch (error) {
      console.error('Error removing roll:', error);
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
    }
  };

  const removeItem = async (itemId: number | string) => {
    setUpdatingItems(prev => new Set(prev).add(itemId));

    try {
      if (isGuest) {
        // For guests, remove from context (localStorage)
        removeFromGuestCart(String(itemId));
        setCartItems(prev => prev.filter(item => item.id !== itemId));
      } else {
        // For authenticated users, remove via API
        const userId = (session?.user as any)?.id || session?.user?.email;
        const response = await erpFetch(
          `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/authentication/api/remove_from_cart/${userId}/${itemId}/`,
          { method: 'DELETE' }
        );

        if (response.ok) {
          setCartItems(prev => prev.filter(item => item.id !== itemId));
          await refreshCart();
        }
      }
    } catch (error) {
      console.error('Error removing item:', error);
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  // Handle checkout button click — only registered members can order;
  // guests are prompted to sign in or create an account (no "continue as
  // guest" option anymore, see GuestCheckoutModal).
  const handleCheckout = () => {
    if (rollsGone) return;
    if (isGuest) {
      setShowGuestModal(true);
    } else {
      router.push(`/${locale}/checkout`);
    }
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => {
      let price = 0;
      if (item.is_sample) {
        price = SAMPLE_UNIT_PRICE;
      } else if (item.is_custom_curtain && item.custom_price) {
        price = parseFloat(String(item.custom_price));
      } else if (item.product?.price) {
        price = parseFloat(String(item.product.price));
      }
      const quantity = parseFloat(item.quantity);
      return sum + (price * quantity);
    }, 0);
  };

  const formatPrice = (price: string | number | null | undefined) => {
    if (!price) return null;
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    if (isNaN(numPrice) || numPrice === 0) return null;
    return convertPrice(numPrice);
  };

  if (status === 'loading' || loading) {
    return (
      <div className={classes.container}>
        <div className={classes.header}>
          <h1>
            <FaShoppingCart className={classes.headerIcon} />
            {t('myCart')}
          </h1>
        </div>
        <div className={classes.cartGrid}>
          <div className={classes.cartItems}>
            {[1, 2, 3].map((i) => (
              <div key={i} className={classes.cartItem} style={{ opacity: 0.5, animation: 'pulse 1.5s ease-in-out infinite' }}>
                <div style={{ width: 100, height: 100, background: 'var(--gray-100)', borderRadius: 8 }} />
                <div className={classes.itemDetails}>
                  <div style={{ width: '60%', height: 16, background: 'var(--gray-100)', borderRadius: 4, marginBottom: 8 }} />
                  <div style={{ width: '40%', height: 12, background: 'var(--gray-100)', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <style>{`@keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 0.7; } }`}</style>
      </div>
    );
  }

  const subtotal = calculateSubtotal();

  return (
    <div className={classes.container}>
      <div className={classes.header}>
        <h1>
          <FaShoppingCart className={classes.headerIcon} />
          {t('myCart')}
        </h1>
        {cartItems.length > 0 && (
          <span className={classes.itemCount}>
            {cartItems.length} {t('items')}
          </span>
        )}
      </div>

      {cartItems.length === 0 ? (
        <div className={classes.emptyState}>
          <FaBox className={classes.emptyIcon} />
          <h2>{t('emptyCart')}</h2>
          <Link href={`/${locale}/product/fabric`} className={classes.startShoppingBtn}>
            {t('startShopping')}
          </Link>
        </div>
      ) : (
        <div className={classes.cartGrid}>
          <div className={classes.cartItems}>
            {cartItems.map((item) => (
              <div
                key={item.id}
                className={`${classes.cartItem} ${updatingItems.has(item.id) ? classes.updating : ''}`}
              >
                <Link
                  href={`/${locale}/product/${item.product_category || 'fabric'}/${item.product_sku}`}
                  className={classes.itemImageLink}
                  target="_blank"
                >
                  <div className={classes.itemImage}>
                    <img
                      src={item.product?.primary_image || '/media/woocommerce-placeholder.svg'}
                      alt={item.product?.title || item.product_sku}
                      onError={(e) => {
                        const placeholder_image_link = "/media/woocommerce-placeholder.svg";
                        e.currentTarget.src = placeholder_image_link;
                      }}
                    />
                    {/* Custom Curtain Badge on Image */}
                    {item.is_custom_curtain && (
                      <div className={classes.imageBadge}>
                        <span className={classes.imageBadgeText}>
                          {locale === 'tr' ? 'ÖZEL' :
                            locale === 'ru' ? 'ОСОБ' :
                              locale === 'pl' ? 'SPEC' : 'CUSTOM'}
                        </span>
                      </div>
                    )}
                    {/* Sample Badge on Image */}
                    {item.is_sample && (
                      <div className={classes.imageBadge} style={{ background: 'var(--success)' }}>
                        <span className={classes.imageBadgeText}>
                          {t('sample').toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                </Link>

                <div className={classes.itemDetails}>
                  <Link
                    href={`/${locale}/product/${item.product_category || 'fabric'}/${item.product_sku}`}
                    className={classes.itemTitleLink}
                  >
                    <h3>{item.product?.title || item.product_sku}</h3>
                  </Link>

                  {/* Custom Curtain Badge */}
                  {item.is_custom_curtain && (
                    <div className={classes.customCurtainBadge}><span className='text-xl'>✂️ </span>
                      {locale === 'tr' ? 'Özel Perde' :
                        locale === 'ru' ? 'Индивидуальная штора' :
                          locale === 'pl' ? 'Niestandardowa засłона' :
                            'Custom Curtain'}
                    </div>
                  )}

                  {/* Sample Badge */}
                  {item.is_sample && (
                    <div className={classes.customCurtainBadge} style={{ color: 'var(--success)', background: 'var(--success-bg)', border: '1px solid var(--success-line)' }}>
                      <span>🧪 </span>
                      {t('sample')}
                    </div>
                  )}

                  {/* Custom Curtain Attributes */}
                  {item.is_custom_curtain && item.custom_attributes && (
                    <div className={classes.customAttributes}>
                      {item.custom_attributes.width && item.custom_attributes.height && (
                        <span className={classes.customAttr}>
                          <strong>{locale === 'tr' ? 'Boyut' : locale === 'ru' ? 'Размер' : locale === 'pl' ? 'Rozmiar' : 'Size'}:</strong> {item.custom_attributes.width}cm × {item.custom_attributes.height}cm
                        </span>
                      )}
                      {item.custom_attributes.pleatType && (
                        <span className={classes.customAttr}>
                          <strong>{locale === 'tr' ? 'Pile Tipi' : locale === 'ru' ? 'Тип складки' : locale === 'pl' ? 'Typ fałdy' : 'Pleat Type'}:</strong> {{
                            'flat': { tr: 'Düz Pile', ru: 'Плоская складка', pl: 'Fałda płaska', en: 'Flat Pleat' },
                            'kanun': { tr: 'Kanun Pile', ru: 'Канунная складка', pl: 'Fałda kanun', en: 'Kanun Pleat' },
                            'pipe': { tr: 'Boru Pile', ru: 'Трубчатая складка', pl: 'Fałda rurowa', en: 'Pipe Pleat' },
                            'water_wave': { tr: 'Su Dalgası', ru: 'Водяная волна', pl: 'Fałda wodna', en: 'Water Wave' },
                            'american': { tr: 'Amerikan Pile', ru: 'Американская складка', pl: 'Fałda amerykańska', en: 'American Pleat' },
                            'extrafor': { tr: 'Ekstrafor', ru: 'Экстрафор', pl: 'Ekstrafor', en: 'Extrafor' },
                            'pencil_pleat': { tr: 'Sık Pile', ru: 'Карандашная складка', pl: 'Fałda ołówkowa', en: 'Pencil Pleat' },
                            'pencil pleat': { tr: 'Sık Pile', ru: 'Карандашная складка', pl: 'Fałda ołówkowa', en: 'Pencil Pleat' },
                            'pinch_pleat': { tr: 'Tutam Pile', ru: 'Тройная складка', pl: 'Fałda szczypana', en: 'Pinch Pleat' },
                            'pinch pleat': { tr: 'Tutam Pile', ru: 'Тройная складка', pl: 'Fałda szczypana', en: 'Pinch Pleat' },
                            'wave': { tr: 'Dalga Pile', ru: 'Волнообразная складка', pl: 'Fałda falista', en: 'Wave Pleat' },
                            'wave_pleat': { tr: 'Dalga Pile', ru: 'Волнообразная складка', pl: 'Fałda falista', en: 'Wave Pleat' },
                            'goblet_pleat': { tr: 'Kadeh Pile', ru: 'Бокальная складка', pl: 'Fałda pucharowa', en: 'Goblet Pleat' },
                            'eyelet': { tr: 'Halkalı', ru: 'С люверсами', pl: 'Z oczkami', en: 'Eyelet' },
                            'grommet': { tr: 'Halkalı', ru: 'С люверсами', pl: 'Z oczkami', en: 'Eyelet' },
                          }[item.custom_attributes.pleatType]?.[locale === 'tr' ? 'tr' : locale === 'ru' ? 'ru' : locale === 'pl' ? 'pl' : 'en'] || item.custom_attributes.pleatType.replace(/_/g, ' ')}
                        </span>
                      )}
                      {item.custom_attributes.pleatDensity && item.custom_attributes.pleatDensity !== '0' && (
                        <span className={classes.customAttr}>
                          <strong>{locale === 'tr' ? 'Pile Sıklığı' : locale === 'ru' ? 'Плотность' : locale === 'pl' ? 'Gęstość' : 'Density'}:</strong> {item.custom_attributes.pleatDensity}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Variant Attributes */}
                  {item.variant_attributes && Object.keys(item.variant_attributes).length > 0 && (
                    <div className={classes.variantAttributes}>
                      {Object.entries(item.variant_attributes).map(([key, value]) => (
                          <span key={key} className={classes.variantAttr}>
                            <strong>{translateTextSync(key, locale)}:</strong> {translateTextSync(value, locale)}
                          </span>
                      ))}
                    </div>
                  )}

                  {item.stock_items && item.stock_items.length > 0 && (
                    <ul className={classes.pickedRolls}>
                      {item.stock_items.map((r) => (
                        <li key={r.id} className={r.still_free ? '' : classes.pickedRollGone}>
                          <span>
                            {r.lot ? tp('lotNumber', { lot: r.lot }) : tp('noLot')} · {rollPlace(r)} ·{' '}
                            <strong>{r.quantity.toLocaleString(locale, { maximumFractionDigits: 2 })} {rollUnit(r.unit)}</strong>
                            {!r.still_free && <em> — {tp('rollGone')}</em>}
                          </span>
                          <button type="button" onClick={() => removeRoll(item, r.id)}
                            disabled={updatingItems.has(item.id)} className={classes.pickedRollRemove}
                            aria-label={tp('removeRoll')} title={tp('removeRoll')}>×</button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className={classes.itemSku}>SKU: {item.product_sku}</p>
                  {item.product?.category && (
                    <p className={classes.itemCategory}>
                      {(() => {
                        // Custom curtains always show as ÖZEL PERDE regardless of base category
                        if (item.is_custom_curtain) {
                          return locale === 'tr' ? 'ÖZEL PERDE' : locale === 'ru' ? 'ОСОБЫЙ ЗАКАЗ' : locale === 'pl' ? 'ZASŁONA NA MIARĘ' : 'CUSTOM CURTAIN';
                        }
                        const cat = item.product.category.toLowerCase();
                        const categoryTranslations: Record<string, Record<string, string>> = {
                          fabric: { tr: 'KUMAŞ', en: 'FABRIC', ru: 'ТКАНЬ', pl: 'TKANINA' },
                          'ready-made_curtain': { tr: 'HAZIR PERDE', en: 'READY CURTAIN', ru: 'ГОТОВАЯ ШТОРА', pl: 'GOTOWA ZASŁONA' },
                          ready_made_curtain: { tr: 'HAZIR PERDE', en: 'READY CURTAIN', ru: 'ГОТОВАЯ ШТОРА', pl: 'GOTOWA ZASŁONA' },
                        };
                        return categoryTranslations[cat]?.[locale] || item.product.category.toUpperCase();
                      })()}
                    </p>
                  )}
                </div>

                <div className={classes.itemQuantity}>
                  <label>{t('quantity')}</label>
                  {item.stock_items && item.stock_items.length > 0 ? (
                    <div className={classes.pickedQuantity}>
                      <strong>{parseFloat(item.quantity).toLocaleString(locale, { maximumFractionDigits: 2 })} {rollUnit(item.stock_items[0]?.unit)}</strong>
                      <span>{tp('rolls', { count: item.stock_items.length })}</span>
                    </div>
                  ) : (
                  <div className={classes.quantityControls}>
                    <button
                      onClick={() => updateQuantity(item.id, parseFloat(item.quantity) - 1)}
                      disabled={updatingItems.has(item.id)}
                      className={classes.quantityBtn}
                    >
                      <FaMinus />
                    </button>
                    <input
                      type="text"
                      value={item.quantity}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (/^\d*\.?\d*$/.test(val) && val !== '') {
                          const num = parseFloat(val);
                          if (!isNaN(num) && num > 0) {
                            updateQuantity(item.id, num);
                          }
                        }
                      }}
                      className={classes.quantityInput}
                      disabled={updatingItems.has(item.id)}
                    />
                    <button
                      onClick={() => updateQuantity(item.id, parseFloat(item.quantity) + 1)}
                      disabled={updatingItems.has(item.id)}
                      className={classes.quantityBtn}
                    >
                      <FaPlus />
                    </button>
                  </div>
                  )}
                </div>

                <div className={classes.itemPrice}>
                  <div className={classes.priceLabel}>
                    {locale === 'tr' ? 'Fiyat' :
                      locale === 'ru' ? 'Цена' :
                        locale === 'pl' ? 'Cena' : 'Price'}
                  </div>
                  <div className={classes.priceValue}>
                    {item.is_sample ? (
                      formatPrice(SAMPLE_UNIT_PRICE)
                    ) : item.is_custom_curtain && item.custom_price ? (
                      formatPrice(item.custom_price)
                    ) : formatPrice(item.product?.price) ? (
                      formatPrice(item.product?.price)
                    ) : (
                      <span className={classes.contactPrice}>
                        {locale === 'tr' ? 'İletişime Geçin' :
                          locale === 'ru' ? 'Связаться' :
                            locale === 'pl' ? 'Kontakt' : 'Contact'}
                      </span>
                    )}
                  </div>
                </div>

                <div className={classes.itemTotal}>
                  <div className={classes.priceLabel}>
                    {locale === 'tr' ? 'Toplam' :
                      locale === 'ru' ? 'Итого' :
                        locale === 'pl' ? 'Suma' : 'Total'}
                  </div>
                  <div className={classes.priceValue}>
                    {item.is_sample ? (
                      formatPrice(SAMPLE_UNIT_PRICE * (parseInt(String(item.quantity)) || 1))
                    ) : (() => {
                      let price = 0;
                      if (item.is_custom_curtain && item.custom_price) {
                        price = parseFloat(String(item.custom_price));
                      } else if (item.product?.price) {
                        price = parseFloat(String(item.product.price));
                      }
                      return price > 0 ? (
                        formatPrice(price * parseFloat(item.quantity))
                      ) : (
                        <span className={classes.contactPrice}>
                          {locale === 'tr' ? 'İletişime Geçin' :
                            locale === 'ru' ? 'Связаться' :
                              locale === 'pl' ? 'Kontakt' : 'Contact'}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                <button
                  onClick={() => removeItem(item.id)}
                  disabled={updatingItems.has(item.id)}
                  className={classes.removeBtn}
                >
                  <FaTrash />
                </button>
              </div>
            ))}
          </div>

          <div className={classes.orderSummary}>
            <h2>{t('orderSummary')}</h2>

            <div className={classes.summaryRow}>
              <span>{t('subtotal')}</span>
              <span className={classes.summaryValue}>
                {formatPrice(subtotal) || '$0.00'}
              </span>
            </div>

            {subtotal === 0 && (
              <div className={classes.summaryNote}>
                {locale === 'tr' ? 'Fiyatlar için lütfen bizimle iletişime geçin' :
                  locale === 'ru' ? 'Пожалуйста, свяжитесь с нами для уточнения цен' :
                    locale === 'pl' ? 'Skontaktuj się z nami w sprawie cen' :
                      'Please contact us for pricing'}
              </div>
            )}

            <div className={classes.summaryDivider}></div>

            <div className={`${classes.summaryRow} ${classes.summaryTotal}`}>
              <span>{t('total')}</span>
              <span className={classes.summaryValue}>
                {formatPrice(subtotal) || '$0.00'}
              </span>
            </div>

            {rollsGone && <p className={classes.pickedBlocked} role="status">{tp('cartBlocked')}</p>}
            <button onClick={handleCheckout} className={classes.checkoutBtn} disabled={rollsGone}>
              {t('checkout')}
              <FaArrowRight />
            </button>

            <Link href={`/${locale}/product/fabric`} className={classes.continueBtn}>
              {t('continueShopping')}
            </Link>
          </div>
        </div>
      )}

      {/* Guest Checkout Modal */}
      <GuestCheckoutModal
        isOpen={showGuestModal}
        onClose={() => setShowGuestModal(false)}
      />
    </div>
  );
}
