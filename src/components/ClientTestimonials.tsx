"use client";
import classes from "./ClientTestimonials.module.css";
import Image from "next/image";

interface ReviewProps {
  image: string;
  /** Etsy gives no names, so its reviews have none. */
  name?: string;
  review: string;
  date: string;
  locale: string;
  /** The language the review is written in, when not the page's. */
  language?: string;
  rating?: number;
  /** The text is a translation of what the customer wrote. */
  translated?: boolean;
}

function formatDate(dateStr: string, locale: string): string {
  const date = new Date(dateStr);
  const loc = locale === "tr" ? "tr-TR" : locale === "ru" ? "ru-RU" : locale === "pl" ? "pl-PL" : "en-US";
  return date.toLocaleDateString(loc, { year: "numeric", month: "long", timeZone: "UTC" });
}

function ClientTestimonials({ image, name, review, date, locale, language, rating = 5, translated }: ReviewProps) {
  return (
    <div className={classes.cardWrapper}>
      <div className={classes.reviewCard}>
        <div className={classes.reviewImage}>
          <Image className={classes.Image} src={image} alt="" width={500} height={500} />
        </div>
        <div className={classes.cardBody}>
          <div className={classes.stars}>
            {"★".repeat(rating)}{"☆".repeat(5 - rating)}
          </div>
          <div className={classes.reviewText} lang={language}>
            &ldquo;{review}&rdquo;
          </div>
          <div className={classes.cardFooter}>
            {name && <span className={classes.reviewerName}>{name}</span>}
            <span className={classes.reviewDate}>{formatDate(date, locale)}</span>
            {translated && (
              <span className={classes.reviewDate}>
                {locale === "tr" ? "Çeviri" : locale === "ru" ? "Перевод" : locale === "pl" ? "Tłumaczenie" : "Translated"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClientTestimonials;
