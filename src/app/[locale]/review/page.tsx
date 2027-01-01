'use client';

import BrandLogo from '@/components/BrandLogo';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useParams } from 'next/navigation';
import Link from 'next/link';
import { getLocalizedProductField } from '@/lib/productUtils';
import { errorText } from '@/lib/errorText';
import { recaptchaToken } from '@/lib/recaptcha';

function ReviewForm() {
    const searchParams = useSearchParams();
    const params = useParams();
    const sku = searchParams.get('sku') || '';
    const locale = (params?.locale as string) || 'tr';
    const pick = (en: string, tr: string, ru: string, pl: string) =>
        locale === 'tr' ? tr : locale === 'ru' ? ru : locale === 'pl' ? pl : en;

    const t = {
        title: pick('Product Review', 'Ürün Değerlendirmesi', 'Отзыв о товаре', 'Opinia o produkcie'),
        subtitle: pick('Share your experience with us', 'Deneyiminizi bizimle paylaşın', 'Поделитесь своим опытом', 'Podziel się z nami swoją opinią'),
        firstName: pick('First Name', 'Ad', 'Имя', 'Imię'),
        firstNamePh: pick('Your first name', 'Adınız', 'Ваше имя', 'Twoje imię'),
        lastName: pick('Last Name', 'Soyad', 'Фамилия', 'Nazwisko'),
        lastNamePh: pick('Your last name', 'Soyadınız', 'Ваша фамилия', 'Twoje nazwisko'),
        hideName: pick("Don't show my full name", 'Adım ve soyadım gözükmesin', 'Не показывать моё полное имя', 'Nie pokazuj mojego pełnego imienia i nazwiska'),
        willShow: pick('Shown as', 'Görünecek', 'Будет показано как', 'Widoczne jako'),
        rating: pick('Your Rating', 'Puanınız', 'Ваша оценка', 'Twoja ocena'),
        comment: pick('Your Review', 'Yorumunuz', 'Ваш отзыв', 'Twoja opinia'),
        commentPh: pick('Share your thoughts about the product...', 'Ürün hakkındaki düşüncelerinizi paylaşın...', 'Поделитесь впечатлениями о товаре...', 'Napisz, co myślisz o produkcie...'),
        photos: pick('Add Photos (Max 5)', 'Fotoğraf Ekleyin (Max 5)', 'Добавить фото (макс. 5)', 'Dodaj zdjęcia (maks. 5)'),
        uploading: pick('Uploading...', 'Yükleniyor...', 'Загрузка...', 'Przesyłanie...'),
        submit: pick('Submit Review', 'Değerlendirmeyi Gönder', 'Отправить отзыв', 'Wyślij opinię'),
        submitting: pick('Submitting...', 'Gönderiliyor...', 'Отправка...', 'Wysyłanie...'),
        successTitle: pick('Review Received!', 'Değerlendirmeniz Alındı!', 'Отзыв получен!', 'Opinia otrzymana!'),
        successDesc: pick('Your review will be published after moderation. Thank you!', 'Yorumunuz incelendikten sonra yayınlanacaktır. Teşekkür ederiz!', 'Ваш отзыв будет опубликован после проверки. Спасибо!', 'Twoja opinia zostanie opublikowana po weryfikacji. Dziękujemy!'),
        backHome: pick('Back to Home', 'Ana Sayfaya Dön', 'На главную', 'Wróć na stronę główną'),
        invalidLink: pick('Invalid link. Product info missing.', 'Geçersiz link. Ürün bilgisi eksik.', 'Неверная ссылка. Нет информации о товаре.', 'Nieprawidłowy link. Brak informacji o produkcie.'),
        nameRequired: pick('First and last name are required', 'Ad ve soyad zorunludur', 'Укажите имя и фамилию', 'Imię i nazwisko są wymagane'),
        ratingRequired: pick('Please give a rating', 'Lütfen puan verin', 'Пожалуйста, поставьте оценку', 'Proszę wystawić ocenę'),
        productMissing: pick('Product information is missing', 'Ürün bilgisi eksik', 'Нет информации о товаре', 'Brak informacji o produkcie'),
        connError: pick('Connection error', 'Bağlantı hatası', 'Ошибка соединения', 'Błąd połączenia'),
        genericError: pick('An error occurred', 'Bir hata oluştu', 'Произошла ошибка', 'Wystąpił błąd'),
    };

    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [hideName, setHideName] = useState(true);
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');
    // Photos are kept locally as File objects until the review is submitted.
    // We only upload them to Bunny CDN at submit time (not while the user is filling the form).
    type ImgItem = { id: string; file: File; preview: string };
    const [images, setImages] = useState<ImgItem[]>([]);

    // Fetch product info to show primary image
    const [product, setProduct] = useState<{ title: string; image: string } | null>(null);
    useEffect(() => {
        if (!sku) return;
        fetch(`/api/cart/get-product?product_sku=${sku}`)
            .then(r => r.ok ? r.json() : null)
            .then(data => {
                if (data?.product) {
                    // Title sits inside description JSON: { translations: { tr: { title }, en: { title } } }
                    // Fall back to product.title (which may be the SKU) if not present.
                    const localizedTitle = getLocalizedProductField(data.product, 'title', locale);
                    setProduct({
                        title: localizedTitle || '',
                        image: data.product.primary_image || data.primary_image || '',
                    });
                }
            })
            .catch(() => { /* ignore */ });
    }, [sku, locale]);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || images.length >= 5) return;

        const remaining = 5 - images.length;
        const filesToAdd = Array.from(files).slice(0, remaining);

        const newItems: ImgItem[] = filesToAdd.map(f => ({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            file: f,
            preview: URL.createObjectURL(f),
        }));
        setImages(prev => [...prev, ...newItems]);

        e.target.value = '';
    };

    const removeImage = (id: string) => {
        setImages(prev => {
            const removed = prev.find(img => img.id === id);
            if (removed) URL.revokeObjectURL(removed.preview);
            return prev.filter(img => img.id !== id);
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!firstName.trim() || !lastName.trim()) {
            setError(t.nameRequired);
            return;
        }
        if (rating === 0) {
            setError(t.ratingRequired);
            return;
        }
        if (!sku) {
            setError(t.productMissing);
            return;
        }

        setSubmitting(true);
        try {
            // The review and its photos go to our server as one form; it
            // checks reCAPTCHA and hands them to the ERP, which stores the photos.
            const form = new FormData();
            form.append('product_sku', sku);
            form.append('first_name', firstName.trim());
            form.append('last_name', lastName.trim());
            form.append('hide_name', String(hideName));
            form.append('rating', String(rating));
            form.append('comment', comment.trim());
            images.forEach(img => form.append('images', img.file));
            form.append('locale', locale);
            form.append('recaptchaToken', await recaptchaToken('review'));
            const res = await fetch('/api/review', { method: 'POST', body: form });
            const data = await res.json();
            if (data.success) {
                setSuccess(true);
            } else {
                setError(errorText(data.error, locale, t.genericError));
            }
        } catch {
            setError(t.connError);
        } finally {
            setSubmitting(false);
        }
    };

    const displayRating = hoverRating || rating;

    if (!sku) {
        return (
            <div style={styles.container}>
                <div style={styles.card}>
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center' as const }}>{t.invalidLink}</p>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div style={styles.container}>
                <div style={styles.card}>
                    <div style={styles.logo}><BrandLogo stacked /></div>
                    {product?.image && (
                        <div style={styles.productPreview}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={product.image} alt={product.title} style={styles.productImage} />
                            {product.title && <span style={styles.productTitle}>{product.title}</span>}
                        </div>
                    )}
                    <div style={{ textAlign: 'center' as const }}>
                        <div style={{ width: 60, height: 60, background: 'var(--success)', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                            <span style={{ color: 'white', fontSize: 28 }}>✓</span>
                        </div>
                        <h2 style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '1.3rem', color: 'var(--text-dark)', marginBottom: 8 }}>
                            {t.successTitle}
                        </h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                            {t.successDesc}
                        </p>
                        <Link href={`/${locale}`} style={styles.homeBtn}>{t.backHome}</Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <style>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>

            <div style={styles.card}>
                <div style={styles.logo}><BrandLogo stacked /></div>
                {product?.image && (
                    <div style={styles.productPreview}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={product.image} alt={product.title} style={styles.productImage} />
                        {product.title && <span style={styles.productTitle}>{product.title}</span>}
                    </div>
                )}
                <h1 style={styles.title}>{t.title}</h1>
                <p style={styles.subtitle}>{t.subtitle}</p>

                <form onSubmit={handleSubmit} style={styles.form}>
                    {/* Name Fields */}
                    <div style={styles.row}>
                        <div style={styles.field}>
                            <label style={styles.label}>{t.firstName} *</label>
                            <input
                                type="text"
                                value={firstName}
                                onChange={e => setFirstName(e.target.value)}
                                placeholder={t.firstNamePh}
                                style={styles.input}
                                required
                            />
                        </div>
                        <div style={styles.field}>
                            <label style={styles.label}>{t.lastName} *</label>
                            <input
                                type="text"
                                value={lastName}
                                onChange={e => setLastName(e.target.value)}
                                placeholder={t.lastNamePh}
                                style={styles.input}
                                required
                            />
                        </div>
                    </div>

                    {/* Hide Name */}
                    <label style={styles.checkboxRow}>
                        <input
                            type="checkbox"
                            checked={hideName}
                            onChange={e => setHideName(e.target.checked)}
                            style={{ accentColor: 'var(--brand-dark)', width: 16, height: 16 }}
                        />
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {t.hideName}
                        </span>
                    </label>

                    {/* Rating */}
                    <div style={{ marginBottom: 16 }}>
                        <label style={styles.label}>{t.rating} *</label>
                        <div style={{ display: 'flex', gap: 4 }}>
                            {[1, 2, 3, 4, 5].map(i => (
                                <span
                                    key={i}
                                    onMouseEnter={() => setHoverRating(i)}
                                    onMouseLeave={() => setHoverRating(0)}
                                    onClick={() => setRating(i)}
                                    style={{
                                        cursor: 'pointer',
                                        fontSize: '2rem',
                                        color: i <= displayRating ? 'var(--brand-dark)' : 'var(--gray-300)',
                                        transition: 'color 0.15s',
                                    }}
                                >
                                    ★
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Comment */}
                    <div style={styles.field}>
                        <label style={styles.label}>{t.comment}</label>
                        <textarea
                            value={comment}
                            onChange={e => setComment(e.target.value)}
                            placeholder={t.commentPh}
                            rows={4}
                            style={{ ...styles.input, resize: 'vertical' as const, minHeight: 100 }}
                        />
                    </div>

                    {/* Image Upload */}
                    <div style={styles.field}>
                        <label style={styles.label}>{t.photos}</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 8, marginBottom: 8 }}>
                            {images.map((img, i) => (
                                <div key={img.id} style={{ position: 'relative' as const, width: 72, height: 72, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--gray-200)' }}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={img.preview} alt={`Review ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' as const, opacity: submitting ? 0.5 : 1 }} />
                                    {submitting && (
                                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.35)' }}>
                                            <div style={{
                                                width: 22, height: 22, border: '2.5px solid rgba(255,255,255,0.3)',
                                                borderTopColor: '#fff', borderRadius: '50%',
                                                animation: 'spin 0.7s linear infinite',
                                            }} />
                                        </div>
                                    )}
                                    {!submitting && (
                                        <button
                                            type="button"
                                            onClick={() => removeImage(img.id)}
                                            style={{ position: 'absolute' as const, top: 2, right: 2, background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none', borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                            ))}
                            {images.length < 5 && !submitting && (
                                <label style={{ width: 72, height: 72, borderRadius: 8, border: '2px dashed var(--gray-300)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--gray-400)', fontSize: 24, transition: 'border-color 0.2s' }}>
                                    +
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={handleImageUpload}
                                        style={{ display: 'none' }}
                                    />
                                </label>
                            )}
                        </div>
                        {submitting && images.length > 0 && (
                            <p style={{ fontSize: '0.75rem', color: 'var(--brand-dark)', margin: '4px 0 0' }}>
                                {t.uploading}
                            </p>
                        )}
                    </div>

                    {/* Error */}
                    {error && <p style={{ color: 'var(--error)', fontSize: '0.82rem', margin: '0 0 12px', fontWeight: 600 }}>{error}</p>}

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={submitting}
                        style={{
                            ...styles.submitBtn,
                            opacity: submitting ? 0.5 : 1,
                            cursor: submitting ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {submitting ? t.submitting : t.submit}
                    </button>
                </form>
            </div>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-beige)', padding: '2rem 1rem' },
    card: { background: 'white', borderRadius: 16, padding: '2.5rem 2rem', maxWidth: 520, width: '100%', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
    logo: { fontFamily: "'Jost', 'Montserrat', sans-serif", fontSize: 26, fontWeight: 500, color: 'var(--brand-dark)', letterSpacing: 2, textAlign: 'center', marginBottom: 24 },
    title: { fontFamily: "'Montserrat', sans-serif", fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-dark)', textAlign: 'center', margin: '0 0 4px' },
    subtitle: { fontFamily: "'Montserrat', sans-serif", fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', margin: '0 0 24px' },
    form: { display: 'flex', flexDirection: 'column', gap: 0 },
    row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 },
    field: { marginBottom: 16 },
    label: { display: 'block', fontFamily: "'Montserrat', sans-serif", fontSize: '0.78rem', fontWeight: 600, color: 'var(--dark-gray)', marginBottom: 6 },
    input: { width: '100%', padding: '0.6rem 0.75rem', border: '1px solid var(--gray-300)', borderRadius: 8, fontFamily: "'Montserrat', sans-serif", fontSize: '0.85rem', boxSizing: 'border-box', outline: 'none' },
    checkboxRow: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, cursor: 'pointer' },
    submitBtn: { width: '100%', padding: '0.85rem', background: 'var(--brand-dark)', color: 'white', border: 'none', borderRadius: 30, fontFamily: "'Montserrat', sans-serif", fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.02em' },
    homeBtn: { display: 'inline-block', marginTop: 20, padding: '0.75rem 2rem', background: 'var(--brand-dark)', color: 'white', textDecoration: 'none', borderRadius: 30, fontFamily: "'Montserrat', sans-serif", fontSize: '0.85rem', fontWeight: 600 },
    productPreview: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '20px 16px', background: 'var(--ivory)', borderRadius: 12, marginBottom: 20, textAlign: 'center' },
    productImage: { width: 160, height: 160, objectFit: 'cover', borderRadius: 12, flexShrink: 0 },
    productTitle: { fontFamily: "'Montserrat', sans-serif", fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-dark)', lineHeight: 1.4, textAlign: 'center' },
};

export default function ReviewPage() {
    return (
        <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>}>
            <ReviewForm />
        </Suspense>
    );
}
