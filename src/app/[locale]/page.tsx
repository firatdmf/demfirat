import { pageAlternates, pageUrl } from '@/lib/pageUrls';
import { SHARE_IMAGE } from '@/lib/shareImage';
import { BRAND_MEDIA, brandMediaUrl } from '@/lib/brandMedia';
import React from "react";
import "./page.css";
import { Metadata } from "next";

// Revalidate homepage every 5 minutes to reduce SSR load
export const revalidate = 300;

export async function generateMetadata(props: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await props.params;
  const baseUrl = `https://www.demfirat.com`;
  const canonicalUrl = pageUrl(locale);

  // One title in every language: Karven Home Collection is a brand name.
  const title = 'DEMFIRAT | Karven Home Collection';

  const descriptions: Record<string, string> = {
    tr: "DEMFIRAT | Karven'den kumaş, perde, tül ve yatak tekstili. 1991'den beri Türkiye'de üretiliyor. Koleksiyonlarımızı inceleyin ve hayalinizdeki perdeyi tasarlayın.",
    en: 'Fabrics, curtains, tulle and bedding by DEMFIRAT | Karven, made in Türkiye since 1991. Explore our collections and design your dream curtain.',
    ru: 'Ткани, шторы, тюль и постельное бельё от DEMFIRAT | Karven. Производство в Турции с 1991 года. Откройте наши коллекции и создайте штору мечты.',
    pl: 'Tkaniny, zasłony, firany i pościel od DEMFIRAT | Karven, produkowane w Turcji od 1991 roku. Poznaj nasze kolekcje i zaprojektuj wymarzoną zasłonę.',
  };

  const keywords: Record<string, string> = {
    tr: 'DEMFIRAT, Karven, DEMFIRAT, perde, tül, kumaş, ev tekstili, lüks perde, özel dikim perde, hazır perde, Türk perde üreticisi, nakışlı perde',
    en: 'DEMFIRAT, Karven, DEMFIRAT, curtain, tulle, fabric, home textiles, luxury curtains, custom curtains, ready-made curtains, Turkish curtain manufacturer',
    ru: 'DEMFIRAT, Karven, Дем Фырат, шторы, тюль, ткани, домашний текстиль, роскошные шторы, шторы на заказ, турецкий производитель штор',
    pl: 'DEMFIRAT, Karven, DEMFIRAT, zasłony, firany, tkaniny, tekstylia domowe, luksusowe zasłony, zasłony na wymiar, turecki producent zasłon',
  };

  return {
    title,
    description: descriptions[locale] || descriptions['en'],
    keywords: keywords[locale] || keywords['en'],
    alternates: pageAlternates(locale),
    openGraph: {
      title,
      description: descriptions[locale] || descriptions['en'],
      url: canonicalUrl,
      siteName: 'DEMFIRAT | Karven',
      locale: locale === 'tr' ? 'tr_TR' : locale === 'ru' ? 'ru_RU' : locale === 'pl' ? 'pl_PL' : 'en_US',
      type: 'website',
      images: [SHARE_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: descriptions[locale] || descriptions['en'],
      images: [SHARE_IMAGE.url],
    },
  };
}
import CategoryCards from "@/components/CategoryCards";
import HeroVideo from "@/components/HeroVideo";
import ProductShowcase from "@/components/ProductShowcase";
import DraggableTestimonials from "@/components/DraggableTestimonials";
import BlogStrip from "@/components/BlogStrip";
import CustomCurtainPromo from "@/components/CustomCurtainPromo";
import BrandHistoryPromo from "@/components/BrandHistoryPromo";
import OurBrands from "@/components/OurBrands";
import { etsyCardPhoto, fetchEtsyReviews } from "@/lib/etsyReviews";
import { CUSTOM_CURTAIN_ENABLED } from "@/lib/featureFlags";
// below is irrelevant
// import { getDictionary } from "@/app/[locale]/dictionaries/dictionaries";
// import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { fetchProductGroups } from "@/lib/productGroups";
// export default async function Home({params:{lang}}) {
export default async function Home(props: PageProps<'/[locale]'>) {
  // below code gives not found error when invalid parameter is provided: http://demfirat.com/asdsadsad
  // const sliderLocale = await getTranslations("Slider");
  // const ProductsLocale = await getTranslations("Products");
  const { locale } = await props.params;

  const sliderLocale = await getTranslations({ locale, namespace: "Slider" });
  const productsLocale = await getTranslations({ locale, namespace: "Products" });

  const productGroups = await fetchProductGroups(locale);

  const slickSliderSettings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 3000,
    arrows: false,
  };
  const sliderData = [
    {
      image: "/media/factory/schiffli-embroidery-3.webp",
      heading: sliderLocale("heading_2"),
      desc: sliderLocale("desc_2"),
      obj_position: "top",
    },
    {
      image: "/media/factory/flatboard-embroidery-closeup.webp",
      heading: sliderLocale("heading_3"),
      desc: sliderLocale("desc_3"),
      obj_position: "top",
    },
    {
      image: "/media/factory/Karven_Tekstil_Factory-Exterior3_edited.webp",
      heading: sliderLocale("heading_1"),
      desc: sliderLocale("desc_1"),
      obj_position: "bottom",
    },
  ];

  const homeReviewsLocale = await getTranslations({ locale, namespace: "HomeReviews" });

  // Shown only when the ERP cannot give the live ones from Etsy.
  const savedReviews = [
    {
      image: "/media/client-images/iris.webp",
      name: "I***",
      review: homeReviewsLocale("review_1_text"),
      date: "2024-03-21",
    },
    {
      image: "/media/client-images/jeanmarie.webp",
      name: "J***",
      review: homeReviewsLocale("review_2_text"),
      date: "2023-04-16",
    },
    {
      image: "/media/client-images/mary.webp",
      name: "M***",
      review: homeReviewsLocale("review_3_text"),
      date: "2023-03-03",
    },
    {
      image: "/media/client-images/meredith.webp",
      name: "M***",
      review: homeReviewsLocale("review_4_text"),
      date: "2023-03-03",
    },
    {
      image: "/media/client-images/maria.webp",
      name: "M***",
      review: homeReviewsLocale("review_5_text"),
      date: "2023-01-06",
    },
    {
      image: "/media/client-images/jane.webp",
      name: "J***",
      review: homeReviewsLocale("review_6_text"),
      date: "2022-11-19",
    },
    {
      image: "/media/client-images/ava.webp",
      name: "A***",
      review: homeReviewsLocale("review_7_text"),
      date: "2022-11-08",
    },
  ];

  const etsyReviews = (await fetchEtsyReviews())?.reviews
    .filter((review) => review.image && review.text)
    .map((review) => ({
      image: etsyCardPhoto(review.image!),
      review: review.translations?.[locale] ?? review.text,
      language: review.translations?.[locale] ? locale : review.language,
      translated: !!review.translations?.[locale],
      rating: review.rating,
      date: new Date(review.created * 1000).toISOString(),
    }));
  const reviews = etsyReviews?.length ? etsyReviews : savedReviews;

  // JSON-LD Structured Data for the Homepage
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${process.env.NEXT_PUBLIC_BASE_URL || 'https://www.demfirat.com'}/#organization`,
    name: 'DEMFIRAT',
    alternateName: ['DEMFIRAT', 'DEMFIRAT Karven', 'Karven Home', 'DEMFIRAT Karven', 'Karven Home Decor'],
    url: 'https://www.demfirat.com',
    logo: {
      '@type': 'ImageObject',
      url: brandMediaUrl(BRAND_MEDIA.searchLogo),
      width: BRAND_MEDIA.searchLogo.width,
      height: BRAND_MEDIA.searchLogo.height,
    },
    image: brandMediaUrl(BRAND_MEDIA.searchLogo),
    description: locale === 'tr'
      ? "1991'den beri lüks ev tekstili, tül ve perde üretimi yapan DEMFIRAT."
      : locale === 'ru' ? 'DEMFIRAT — производитель роскошного домашнего текстиля, тюля и штор с 1991 года.'
      : locale === 'pl' ? 'DEMFIRAT — producent luksusowych tekstyliów domowych, firan i zasłon od 1991 roku.'
      : 'DEMFIRAT — luxury home textiles, tulle, and curtain manufacturer since 1991.',
    foundingDate: '1991',
    founder: {
      '@type': 'Person',
      name: 'Cuma Fırat',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Bursa',
      addressCountry: 'TR',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+90-501-057-18-84',
      contactType: 'customer service',
      availableLanguage: ['Turkish', 'English', 'Russian'],
    },
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${process.env.NEXT_PUBLIC_BASE_URL || 'https://www.demfirat.com'}/#website`,
    name: 'DEMFIRAT | Karven',
    alternateName: 'DEMFIRAT Karven',
    url: 'https://www.demfirat.com',
    publisher: {
      '@id': `${process.env.NEXT_PUBLIC_BASE_URL || 'https://www.demfirat.com'}/#organization`,
    },
    inLanguage: ['tr', 'en', 'ru', 'pl'],
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://www.demfirat.com/{locale}/product/search?search={search_term_string}',
      },
      'query-input': 'required name=search_term_string',
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: locale === 'tr' ? 'Ana Sayfa' : locale === 'ru' ? 'Главная' : locale === 'pl' ? 'Strona główna' : 'Home',
        item: pageUrl(locale),
      },
    ],
  };

  return (
    <main>
      {/* JSON-LD Structured Data — tells Google this is the brand homepage */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <div className="HomePage">
        <div>
          <HeroVideo
            videoSrc="/media/hero/hero-no-people-60fps.mp4"
            subtitle={locale === 'tr' ? 'Fabrikadan Kumaş, Perde ve Yatak Tekstili' :
              locale === 'ru' ? 'Ткани, шторы и постельный текстиль с фабрики' :
                locale === 'pl' ? 'Tkaniny, zasłony i pościel prosto z fabryki' :
                  'Mill-Direct Fabrics, Curtains & Bedding'}
            title={locale === 'tr' ? 'Her Evde Bir Dokunuş' :
              locale === 'ru' ? 'Уют, сотканный для дома' :
                'Woven Into Every Home'}
            locale={locale}
            showCatalogButton={false}
            primaryCta={{
              text: locale === 'tr' ? 'Ürünleri Keşfedin' :
                locale === 'ru' ? 'Смотреть продукцию' :
                  locale === 'pl' ? 'Zobacz produkty' :
                    'Explore Our Products',
              link: `/${locale}/product`
            }}
            secondaryCta={{
              text: locale === 'tr' ? 'Toptan Hesap Açın' :
                locale === 'ru' ? 'Стать оптовым клиентом' :
                  locale === 'pl' ? 'Otwórz konto hurtowe' :
                    'Open a Wholesale Account',
              link: `/${locale}/register`
            }}
          />
        </div>
        <CategoryCards locale={locale} groups={productGroups} />
        {CUSTOM_CURTAIN_ENABLED && (
          <div>
            <CustomCurtainPromo locale={locale} />
          </div>
        )}
        <div>
          <BrandHistoryPromo locale={locale} />
        </div>
        <OurBrands locale={locale} />
        <div>
          <DraggableTestimonials reviews={reviews} locale={locale} fromEtsy={!!etsyReviews?.length} />
        </div>
        <div>
          <ProductShowcase
            title={productsLocale("Headline")}
            locale={locale}
          />
        </div>
        <BlogStrip locale={locale} />
      </div>
    </main>
  );
}
