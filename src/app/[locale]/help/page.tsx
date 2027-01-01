import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { FaWhatsapp } from 'react-icons/fa';
import SupplyFaq from '@/components/SupplyFaq';
import { pageAlternates } from '@/lib/pageUrls';
import styles from './page.module.css';

const WRITE_TO_US: Record<string, string> = {
    en: 'WRITE TO US',
    tr: 'BİZE YAZIN',
    ru: 'НАПИШИТЕ НАМ',
    pl: 'NAPISZ DO NAS',
};

export async function generateMetadata(props: PageProps<'/[locale]/help'>): Promise<Metadata> {
    const { locale } = await props.params;
    const t = await getTranslations({ locale, namespace: 'SupplyFaq' });
    return {
        title: `${t('title')} | DEMFIRAT`,
        alternates: pageAlternates(locale, '/help'),
    };
}

export default async function HelpPage(props: PageProps<'/[locale]/help'>) {
    const { locale } = await props.params;

    return (
        <div className={styles.container}>
            <SupplyFaq locale={locale} fullPage />
            <a href="https://wa.me/905010571884" target="_blank" rel="noopener noreferrer" className={styles.whatsappLink}>
                <FaWhatsapp className={styles.whatsappIcon} />
                <span className={styles.whatsappTitle}>{WRITE_TO_US[locale] ?? WRITE_TO_US.en}</span>
                <span>+90 501 057 18 84</span>
            </a>
        </div>
    );
}
