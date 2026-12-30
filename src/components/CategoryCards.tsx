import Link from 'next/link';
import Image from 'next/image';
import classes from './CategoryCards.module.css';
import type { ProductGroup } from '@/lib/productGroups';

type CategoryCardsProps = {
    locale?: string;
    groups: ProductGroup[];
};

// Big visual category entry points right under the hero — US e-commerce
// convention is one click from the homepage into a category. The cards are
// the ERP's product groups: its names, its pictures (lib/productGroups.ts).
export default function CategoryCards({ locale = 'en', groups }: CategoryCardsProps) {
    const t = (key: string) => {
        const translations: Record<string, Record<string, string>> = {
            heading: { en: 'Shop by Category', tr: 'Kategorilere Göz Atın', ru: 'Категории', pl: 'Kategorie' },
            shopNow: { en: 'Shop now', tr: 'İncele', ru: 'Смотреть', pl: 'Zobacz' },
        };
        const lang = locale === 'tr' ? 'tr' : locale === 'ru' ? 'ru' : locale === 'pl' ? 'pl' : 'en';
        return translations[key]?.[lang] || translations[key]?.en || key;
    };

    if (groups.length === 0) return null;

    return (
        <section className={classes.section}>
            <div className={classes.container}>
                <h2 className={classes.heading}>{t('heading')}</h2>
                <div className={classes.grid}>
                    {groups.map((group) => (
                        <Link key={group.name} href={group.href} className={classes.card}>
                            <div className={classes.imageWrap}>
                                {group.image && (
                                    <Image
                                        src={group.image}
                                        alt={group.label}
                                        fill
                                        sizes="(max-width: 768px) 50vw, 33vw"
                                        className={classes.image}
                                    />
                                )}
                            </div>
                            <div className={classes.label}>
                                <span className={classes.labelTitle}>{group.label}</span>
                                <span className={classes.labelCta}>
                                    {t('shopNow')}
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg>
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
