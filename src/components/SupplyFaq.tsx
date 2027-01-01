import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import classes from './SupplyFaq.module.css';

type Item = { question: string; answer: string };

/** How we supply trade buyers. The words are in messages/*.json (SupplyFaq);
 *  keep them in step with the FCA terms there (ReturnPolicy.fca). */
export default async function SupplyFaq({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'SupplyFaq' });
  const items = t.raw('items') as Item[];

  return (
    <section className={classes.faq} aria-labelledby="supply-faq-title">
      <h2 id="supply-faq-title" className={classes.title}>{t('title')}</h2>
      {items.map(({ question, answer }) => (
        <details key={question} className={classes.item}>
          <summary className={classes.question}>{question}</summary>
          <p className={classes.answer}>{answer}</p>
        </details>
      ))}
      <p className={classes.more}>
        {t('more')} <Link href={`/${locale}/contact`}>{t('contact')}</Link>
      </p>
    </section>
  );
}
