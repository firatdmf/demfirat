'use client';

import React from 'react';
import classes from './BrandHistoryPromo.module.css';
import Link from 'next/link';

interface BrandHistoryPromoProps {
  locale: string;
}

// The pair renders into a 4/5 box that is ~290px wide on desktop and ~45vw on
// mobile, so 640w covers most screens and 1280w covers high-DPR. The .png
// originals were 2816x1536 opaque-alpha files weighing 6.4MB each, served raw
// from the origin because next/image optimisation is disabled.
const IMG_SIZES = '(max-width: 768px) 45vw, 290px';

const srcSet = (base: string, ext: 'avif' | 'webp') =>
  [640, 1280].map((w) => `/media/brand-section/${base}-${w}.${ext} ${w}w`).join(', ');

const CAT_IMAGE = 'white-sheer-curtains-cat-sleeping-on-windowsill';

export default function BrandHistoryPromo({ locale }: BrandHistoryPromoProps) {
  const subtitle = locale === 'tr' ? "1991'DEN BERİ ÖZENLE" :
    locale === 'ru' ? 'С ЗАБОТОЙ С 1991 ГОДА' :
      locale === 'pl' ? 'STARANNIE OD 1991 ROKU' :
        'WITH CARE SINCE 1991';

  const title = "DEMFIRAT";

  const description = locale === 'tr' 
    ? "DEMFIRAT olarak, 1991 yılından bu yana evinizi zarafet ve konforla buluşturuyoruz. Seçkin kumaş koleksiyonlarımız ve titiz işçiliğimiz ile her yaşam alanına değer katıyoruz."
    : locale === 'ru'
    ? "С 1991 года DEMFIRAT наполняет ваш дом элегантностью и уютом. Наши изысканные ткани и безупречный пошив преображают любое жилое пространство."
    : locale === 'pl'
    ? "Od 1991 roku DEMFIRAT łączy elegancję i komfort w Twoim domu. Nasze starannie dobrane tkaniny i precyzyjne rzemiosło wnoszą wyjątkową wartość do każdej przestrzeni."
    : "Since 1991, DEMFIRAT has been bringing elegance and comfort to your home. With our exquisite fabric collections and precise craftsmanship, we elevate every living space.";

  const ctaText = locale === 'tr' ? 'Hikayemizi Keşfedin' :
    locale === 'ru' ? 'Наша история' :
      locale === 'pl' ? 'Nasza historia' :
        'Explore Our Story';

  const catImageAlt = locale === 'tr' ? 'Bahçeye bakan pencerede beyaz tül perdeler ve ahşap pervazda uyuyan sarman kedi' :
    locale === 'ru' ? 'Белые тюлевые шторы на окне с видом на сад и рыжий кот, спящий на деревянном подоконнике' :
      locale === 'pl' ? 'Białe firany w oknie z widokiem na ogród i rudy kot śpiący na drewnianym parapecie' :
        'White sheer curtains on a garden window with a ginger cat sleeping on the wooden windowsill';

  // Factual anchors only — founding year and years in production.
  const yearsInBusiness = new Date().getFullYear() - 1991;
  const stats = [
    {
      value: '1991',
      label: locale === 'tr' ? 'Kuruluş' : locale === 'ru' ? 'Основание' : locale === 'pl' ? 'Założenie' : 'Established',
    },
    {
      value: `${yearsInBusiness}+`,
      label: locale === 'tr' ? 'Yıllık Üretim Deneyimi' : locale === 'ru' ? 'Лет производства' : locale === 'pl' ? 'Lat produkcji' : 'Years of Manufacturing',
    },
  ];

  return (
    <section className={classes.historySection}>
      <div className={classes.container}>
        <div className={classes.grid}>
          {/* Sol: Metin Bloğu */}
          <div className={classes.textBlock}>
            <span className={classes.subtitle}>{subtitle}</span>
            <h2 className={classes.logoTitle}>{title}</h2>
            <p className={classes.description}>{description}</p>
            <div className={classes.statsRow}>
              {stats.map((stat) => (
                <div key={stat.label} className={classes.statItem}>
                  <span className={classes.statValue}>{stat.value}</span>
                  <span className={classes.statLabel}>{stat.label}</span>
                </div>
              ))}
            </div>
            <div className={classes.ctaWrapper}>
              <Link href={`/${locale}/about`} className={classes.storyButton}>
                {ctaText}
                <span className={classes.arrow}>→</span>
              </Link>
            </div>
          </div>

          {/* Sağ: İkili Görsel Vitrini */}
          <div className={classes.imageBlock}>
            <div className={classes.imageContainerLeft}>
              <picture>
                <source type="image/avif" sizes={IMG_SIZES} srcSet={srcSet('image-1', 'avif')} />
                <source type="image/webp" sizes={IMG_SIZES} srcSet={srcSet('image-1', 'webp')} />
                <img
                  src="/media/brand-section/image-1-1280.jpg"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/media/young_Cuma_working.webp";
                  }}
                  alt="Floor-to-ceiling sheer linen curtains filtering daylight in a sunlit living room with a grey sofa and wooden floors"
                  className={classes.img}
                  width={1280}
                  height={698}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            </div>
            <div className={classes.imageContainerRight}>
              <picture>
                <source type="image/avif" sizes={IMG_SIZES} srcSet={srcSet(CAT_IMAGE, 'avif')} />
                <source type="image/webp" sizes={IMG_SIZES} srcSet={srcSet(CAT_IMAGE, 'webp')} />
                <img
                  src={`/media/brand-section/${CAT_IMAGE}-1280.jpg`}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/media/oldStoreFrontPic.jpg";
                  }}
                  alt={catImageAlt}
                  className={classes.img}
                  width={1280}
                  height={1280}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
