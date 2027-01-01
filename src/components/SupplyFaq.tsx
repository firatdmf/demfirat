import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FaChevronDown } from 'react-icons/fa';
import classes from './SupplyFaq.module.css';

type Item = { question: string; answer: string };

/** How we supply trade buyers: the site's one FAQ. The products page shows
 *  the buying questions; the help page (fullPage) adds the ones about an order
 *  already placed. The words are in messages/*.json (SupplyFaq); keep them in
 *  step with the policy page's terms there (ReturnPolicy). */
export default async function SupplyFaq({ locale, fullPage = false }: { locale: string; fullPage?: boolean }) {
  const t = await getTranslations({ locale, namespace: 'SupplyFaq' });
  const items = [...(t.raw('items') as Item[]), ...(fullPage ? (t.raw('orderItems') as Item[]) : [])];
  const Heading = fullPage ? 'h1' : 'h2';

  return (
    <section className={classes.faq} aria-labelledby="supply-faq-title">
      <Heading id="supply-faq-title" className={classes.title}>{t('title')}</Heading>
      <div className={classes.list}>
        {items.map(({ question, answer }) => (
          <details key={question} className={classes.item}>
            <summary className={classes.question}>
              <span>{question}</span>
              <FaChevronDown className={classes.arrow} aria-hidden="true" />
            </summary>
            <p className={classes.answer}>{answer}</p>
          </details>
        ))}
      </div>
      <p className={classes.more}>
        {t('more')} <Link href={`/${locale}/contact`}>{t('contact')}</Link>
      </p>
    </section>
  );
}
