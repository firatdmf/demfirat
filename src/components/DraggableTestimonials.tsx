"use client";
import React, { useRef, useState, useEffect } from 'react';
import ClientTestimonials from './ClientTestimonials';
import { ETSY_SHOP_URL } from '@/lib/etsyReviews';
import classes from './DraggableTestimonials.module.css';

interface Review {
  image: string;
  name?: string;
  review: string;
  date: string;
  language?: string;
  rating?: number;
  translated?: boolean;
}

interface DraggableTestimonialsProps {
  reviews: Review[];
  locale: string;
  /** Read through Etsy's API, whose terms ask for the notice below. */
  fromEtsy?: boolean;
}

export default function DraggableTestimonials({ reviews, locale, fromEtsy }: DraggableTestimonialsProps) {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!sliderRef.current) return;
    setIsDragging(true);
    setHasMoved(false);
    setStartX(e.pageX - sliderRef.current.offsetLeft);
    setScrollLeft(sliderRef.current.scrollLeft);
    sliderRef.current.style.cursor = 'grabbing';
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    if (sliderRef.current) {
      sliderRef.current.style.cursor = 'grab';
    }
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    if (sliderRef.current) {
      sliderRef.current.style.cursor = 'grab';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !sliderRef.current) return;
    e.preventDefault();
    setHasMoved(true);
    const x = e.pageX - sliderRef.current.offsetLeft;
    const walk = (x - startX) * 2; // scroll-fast
    sliderRef.current.scrollLeft = scrollLeft - walk;
  };

  // Touch needs no handlers: phones scroll the row themselves, with momentum.

  return (
    <div id="reviews" className={classes.clientReviews}>
      <h2>
        {locale === 'tr' ? 'Sizin Evlerinizden' :
         locale === 'ru' ? 'В ваших интерьерах' :
         locale === 'pl' ? 'W Waszych wnętrzach' :
         locale === 'de' ? 'Bei Ihnen zu Hause' :
         'Styled by You'}
      </h2>
      {fromEtsy && (
        <p className={classes.source}>
          <a href={`${ETSY_SHOP_URL}#reviews`} target="_blank" rel="noopener">
            {locale === 'tr' ? 'Pearlins Linen müşterilerinin Etsy yorumları' :
             locale === 'ru' ? 'Отзывы покупателей Pearlins Linen на Etsy' :
             locale === 'pl' ? 'Opinie klientów Pearlins Linen na Etsy' :
             'Etsy reviews from Pearlins Linen customers'}
          </a>
        </p>
      )}
      <div className={classes.clientReviewsContainer}>
        <div
          ref={sliderRef}
          className={classes.clientReviewsSlider}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onMouseMove={handleMouseMove}
        >
          {reviews.map((review, index) => (
            <ClientTestimonials
              key={`review-${index}`}
              image={review.image}
              name={review.name}
              review={review.review}
              date={review.date}
              language={review.language}
              rating={review.rating}
              translated={review.translated}
              locale={locale}
            />
          ))}
        </div>
      </div>
      {fromEtsy && (
        <p className={classes.notice} lang="en">
          The term &lsquo;Etsy&rsquo; is a trademark of Etsy, Inc. This application uses the Etsy API but is not endorsed or certified by Etsy, Inc.
        </p>
      )}
    </div>
  );
}
