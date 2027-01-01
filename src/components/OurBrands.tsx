import { ETSY_SHOP_URL, fetchEtsyReviews } from '@/lib/etsyReviews';
import { BRAND_MEDIA, type BrandMedia } from '@/lib/brandMedia';
import classes from './OurBrands.module.css';

type Texts = Record<'en' | 'tr' | 'ru' | 'pl', string>;

type Shop = { href: string; label: Texts };

// `fills`: the picture has its own background and covers the whole plate.
// Otherwise the logo sits on the plate's linen.
const BRANDS: { name: string; logo: BrandMedia; fills?: boolean; text: Texts; shop?: Shop }[] = [
  {
    name: 'Karven',
    logo: BRAND_MEDIA.karven,
    fills: true,
    text: {
      en: 'Our home collection: curtains, tulle, fabrics and bedding, made in Türkiye since 1991.',
      tr: "Ev koleksiyonumuz: perde, tül, kumaş ve yatak tekstili. 1991'den beri Türkiye'de üretiliyor.",
      ru: 'Наша домашняя коллекция: шторы, тюль, ткани и постельное бельё. Производство в Турции с 1991 года.',
      pl: 'Nasza kolekcja domowa: zasłony, firany, tkaniny i pościel, produkowane w Turcji od 1991 roku.',
    },
  },
  {
    name: 'Pearlins Linen',
    logo: BRAND_MEDIA.pearlinsLinen,
    text: {
      en: 'Our brand in the United States: curtains and fabrics from our own mill in Türkiye.',
      tr: "Amerika Birleşik Devletleri'ndeki markamız: Türkiye'deki kendi fabrikamızdan perdeler ve kumaşlar.",
      ru: 'Наш бренд в США: шторы и ткани с нашей собственной фабрики в Турции.',
      pl: 'Nasza marka w Stanach Zjednoczonych: zasłony i tkaniny z naszej własnej fabryki w Turcji.',
    },
    shop: {
      href: ETSY_SHOP_URL,
      label: { en: 'Shop on Etsy', tr: "Etsy'de alışveriş yapın", ru: 'Купить на Etsy', pl: 'Kup na Etsy' },
    },
  },
];

const HEADING: Texts = { en: 'Our Brands', tr: 'Markalarımız', ru: 'Наши бренды', pl: 'Nasze marki' };

const stars = (average: number, lang: string) =>
  average.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default async function OurBrands({ locale }: { locale: string }) {
  const lang = (locale in HEADING ? locale : 'en') as keyof Texts;
  const etsy = await fetchEtsyReviews();
  return (
    <section className={classes.section}>
      <div className={classes.container}>
        <h2 className={classes.heading}>{HEADING[lang]}</h2>
        <ul className={classes.grid}>
          {BRANDS.map(({ name, logo, fills, text, shop }) => (
            <li key={name} className={classes.card}>
              <div className={classes.plate}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logo.path}
                  width={logo.width}
                  height={logo.height}
                  alt=""
                  className={fills ? classes.fills : classes.logo}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className={classes.body}>
                <h3 className={classes.name}>{name}</h3>
                <p className={classes.text}>{text[lang]}</p>
                {shop && etsy?.average && (
                  <a
                    className={classes.rating}
                    href="#reviews"
                    aria-label={`Etsy: ${stars(etsy.average, lang)} / 5 (${etsy.count})`}
                  >
                    <span className={classes.stars}>
                      ★★★★★
                      <span className={classes.starsFilled} style={{ width: `${etsy.average * 20}%` }}>★★★★★</span>
                    </span>
                    <span>{stars(etsy.average, lang)} ({etsy.count})</span>
                  </a>
                )}
                {shop && (
                  <a href={shop.href} target="_blank" rel="noopener" className={classes.shop}>
                    {shop.label[lang]} <span aria-hidden="true">→</span>
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
