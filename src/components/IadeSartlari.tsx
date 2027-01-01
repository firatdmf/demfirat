'use client';

import { useTranslations, useLocale } from 'next-intl';
import classes from './IadeSartlari.module.css';
import Link from 'next/link';

interface IadeSartlariProps {
    embedded?: boolean;
    mode?: 'all' | 'delivery' | 'compact';
}

export default function IadeSartlari({ embedded = false, mode = 'all' }: IadeSartlariProps) {
    const t = useTranslations('ReturnPolicy');
    const locale = useLocale();

    // Helper to safely get array content
    const getList = (key: string): string[] => {
        try {
            const rawValue = t.raw(key);
            if (Array.isArray(rawValue)) {
                return rawValue as string[];
            } else if (rawValue && typeof rawValue === 'object') {
                return Object.values(rawValue) as string[];
            }
            return [];
        } catch (error) {
            return [];
        }
    };

    return (
        <div className={`${classes.container} ${embedded ? classes.embedded : ''} ${embedded ? classes.simpleLayout : ''}`}>
            {!embedded && (
                <>
                    <h1>{t('title')}</h1>
                    <div className={classes.lastUpdate}>
                        {t('lastUpdate')}
                    </div>
                </>
            )}

            {/* Compact summary mode for ProductDetailCard */}
            {mode === 'compact' && (
                <div className={classes.compactSummary}>
                    <p style={{ whiteSpace: 'pre-line' }}>{t('summary')}</p>
                    <Link href={`/${locale}/iade-sartlari`} className={classes.readMoreLink}>
                        {t('readMore')} →
                    </Link>
                </div>
            )}

            {/* Delivery: also on the product page */}
            {(mode === 'all' || mode === 'delivery') && (
                <>
                    <section className={classes.section}>
                        <h2>{t('delivery.title')}</h2>
                        <div className={classes.deliveryBox}>
                            <p className={classes.deliveryTime}>{t('delivery.time')}</p>
                            <p>{t('delivery.text')}</p>
                        </div>
                    </section>

                    {/* FCA (Free Carrier) Istanbul — wholesale freight terms */}
                    <section className={classes.section}>
                        <h2>{t('fca.title')}</h2>
                        <div className={classes.deliveryBox}>
                            <p className={classes.deliveryTime}>{t('fca.highlight')}</p>
                            <p>{t('fca.text')}</p>
                        </div>
                        <div className={classes.note}>
                            <strong>{t('fca.noCarrierTitle')}</strong> {t('fca.noCarrierText')}
                        </div>
                        <div className={classes.warning}>
                            {t('fca.disclaimer')}
                        </div>
                    </section>
                </>
            )}

            {mode === 'all' && (
                <>
                    <section className={classes.section}>
                        <h2>{t('payment.title')}</h2>
                        <ul>
                            {getList('payment.items').map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    </section>

                    <section className={classes.section}>
                        <h2>{t('cancellations.title')}</h2>
                        <p>{t('cancellations.text')}</p>
                    </section>

                    <section className={classes.section}>
                        <h2>{t('returns.title')}</h2>
                        <p>{t('returns.text')}</p>
                        <div className={classes.cargoAddress}>
                            <h3>{t('returns.addressTitle')}</h3>
                            {getList('returns.addressLines').map((line, index) => (
                                <p key={index}>{index === 0 ? <strong>{line}</strong> : line}</p>
                            ))}
                        </div>
                    </section>

                    <section className={classes.section}>
                        <h2>{t('contact.title')}</h2>
                        <p>{t('contact.text')}</p>
                        <div className={classes.contactBox}>
                            {getList('contact.lines').map((item, index) => (
                                <p key={index}>{item}</p>
                            ))}
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
