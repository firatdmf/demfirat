"use client";
import React from "react";
import classes from "./HeroVideo.module.css";
// import CatalogRequestForm from "./CatalogRequestForm"; // off for now, see below
import Link from "next/link";

interface HeroVideoProps {
  videoSrc: string;
  title?: string;
  subtitle?: string;
  locale?: string;
  showCatalogButton?: boolean;
  primaryCta?: { text: string; link: string; };
  secondaryCta?: { text: string; link: string; };
  /** Storefront HomeSection.id — when supplied, the visual editor
   *  (?edit=1) treats title/subtitle as inline-editable and the video
   *  region as a swappable image. */
}

/** A fabric swatch's zigzag cut, with the teeth of the logo's own swatch: each
 *  0.355 as deep as it is wide, and the corners left whole. `across` and `down` count
 *  them on each side. */
function pinkedEdge(across: number, down: number) {
  const deepX = 35.5 / across;
  const deepY = 35.5 / down;
  const side = (teeth: number, point: (along: number, isTip: boolean) => [number, number]) =>
    Array.from({ length: teeth * 2 }, (_, i) => point((i * 50) / teeth, i === 0 || i % 2 === 1));
  const points = [
    ...side(across, (along, tip) => [along, tip ? 0 : deepY]),
    ...side(down, (along, tip) => [tip ? 100 : 100 - deepX, along]),
    ...side(across, (along, tip) => [100 - along, tip ? 100 : 100 - deepY]),
    ...side(down, (along, tip) => [tip ? 0 : deepX, 100 - along]),
  ];
  return `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(', ')})`;
}

// 18vw by 10vw in the stylesheet, so the teeth are the same size on every side.
const LABEL_EDGE = pinkedEdge(18, 10);

export default function HeroVideo({ videoSrc, title, subtitle, locale = 'en', showCatalogButton = false, primaryCta, secondaryCta }: HeroVideoProps) {
  return (
    <div className={classes.heroVideoContainer}>
      <video
        className={classes.heroVideo}
        autoPlay
        loop
        muted
        playsInline
      >
        <source src={videoSrc} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* A sewn-in label, over the patch a removed watermark left in this video */}
      <p className={classes.label}>
        <i className={classes.labelFabric} style={{ clipPath: LABEL_EDGE }} aria-hidden="true" />
        <span>{locale === 'tr' ? "Türkiye'de üretim" :
          locale === 'ru' ? 'Сделано в Турции' :
          locale === 'pl' ? 'Wyprodukowano w Turcji' :
          'MADE IN TÜRKİYE'}</span>
        <strong>{locale === 'tr' ? "1991'den beri" :
          locale === 'ru' ? 'с 1991 года' :
          locale === 'pl' ? 'od 1991 roku' :
          'since 1991'}</strong>
      </p>

      {(title || subtitle) && (
        <div className={classes.heroOverlay}>
          <div className={classes.heroContent}>
            {subtitle && (
              <p
                className={classes.heroSubtitle}
              >{subtitle}</p>
            )}
            {title && (
              <h1
                className={classes.heroTitle}
              >{title}</h1>
            )}

            {/* Decorative divider */}
            {(primaryCta || secondaryCta) && (
              <div className={classes.heroDivider}>
                <span className={classes.heroDividerLine}></span>
                <span className={classes.heroDividerIcon}>✦</span>
                <span className={classes.heroDividerLine}></span>
              </div>
            )}

            {(primaryCta || secondaryCta) && (
              <div className={classes.heroCtaGroup}>
                {primaryCta && (
                  <Link href={primaryCta.link} className={classes.primaryCta}>
                    <span className={classes.ctaShimmer}></span>
                    <span className={classes.ctaContent}>
                      {primaryCta.text}
                    </span>
                  </Link>
                )}
                {secondaryCta && (
                  <Link href={secondaryCta.link} className={classes.secondaryCta}>
                    <span className={classes.ctaContent}>
                      {secondaryCta.text}
                      <svg className={classes.ctaArrow} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                      </svg>
                    </span>
                  </Link>
                )}
              </div>
            )}

            {/* Off for now: CatalogRequestForm only pretends to send (it waits a
                second and shows success), so visitors were promised a catalog
                that never came. Bring it back wired to /api/catalog/email.
            {showCatalogButton && (
              <div className={classes.catalogButtonWrapper}>
                <CatalogRequestForm locale={locale} />
              </div>
            )} */}
          </div>
        </div>
      )}
    </div>
  );
}
