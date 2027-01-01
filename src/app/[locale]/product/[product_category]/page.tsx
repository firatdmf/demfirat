// This file brings the products inside the specified product category url param, and provides it to the product grid component.
// This is a server component, so we can do async and database calls.

// Cache product listing pages for 5 minutes
export const revalidate = 300;
import { pageAlternates, pageUrl } from '@/lib/pageUrls';
import { Product, ProductVariant, ProductVariantAttribute, ProductVariantAttributeValue } from "@/lib/interfaces";
// import { getVideoSKUs } from "@/lib/getProductVideo";
import classes from "./page.module.css"
import ProductGrid from '@/components/ProductGrid';
import { getCategoryName, resolveCategories } from "@/lib/productCategories";
import { withoutPrice, withoutVariantPrices } from "@/lib/noPrices";

// type apiResponse = {
//   products: Product[];
//   product_variants: ProductVariant[];
//   product_variant_attributes: ProductVariantAttribute[];
//   product_variant_attribute_values: ProductVariantAttributeValue[];
// }

type Props = {
  params: Promise<{ locale: string; product_category: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

import { Metadata } from 'next';

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { product_category, locale } = await props.params;
  const searchParams = await props.searchParams;

  // Define attributes that create filter permutations which shouldn't be indexed to avoid bloat
  const indexingFilters = ['color', 'pattern', 'style', 'material', 'texture', 'care', 'sheerness', 'property', 'price_min', 'price_max'];

  // Check if any filter parameter exists
  const hasIndexBloatFilter = indexingFilters.some(filter => {
    return Object.keys(searchParams || {}).includes(filter);
  });

  // Calculate generic localized title
  const categoryName = getCategoryName(product_category, locale);

  // SEO metadata block — title format avoids competing with homepage for "DEMFIRAT | Karven" brand queries
  const categoryDescriptions: Record<string, Record<string, string>> = {
    curtain: {
      tr: `DEMFIRAT | Karven perde koleksiyonu: tül perdeler, fon perdeler ve rustik hazır perdeler tek sayfada. Yüzlerce model, renk ve desen.`,
      en: `The DEMFIRAT | Karven curtain collection: tulle, blackout and ready-made rustic curtains in one place. Hundreds of patterns, colors and designs.`,
      ru: `Коллекция штор DEMFIRAT | Karven: тюль, шторы блэкаут и готовые рустикальные шторы на одной странице. Сотни узоров, цветов и дизайнов.`,
      pl: `Kolekcja zasłon DEMFIRAT | Karven: firany, zasłony zaciemniające i gotowe zasłony rustykalne w jednym miejscu. Setki wzorów, kolorów i projektów.`,
    },
    fabric: {
      tr: `DEMFIRAT | Karven'in özel kumaş ve tül perde koleksiyonunu keşfedin. Yüzlerce model, renk ve desen seçeneği ile hayalinizdeki perdeyi tasarlayın.`,
      en: `Explore DEMFIRAT | Karven's exclusive fabric & tulle curtain collection. Hundreds of patterns, colors, and designs to create your dream curtain.`,
      ru: `Откройте для себя эксклюзивную коллекцию тканей и тюлевых штор DEMFIRAT | Karven. Сотни узоров, цветов и дизайнов для создания штор вашей мечты.`,
      pl: `Odkryj ekskluzywną kolekcję tkanin i firan DEMFIRAT | Karven. Setki wzorów, kolorów i projektów, aby stworzyć wymarzone zasłony.`,
    },
    'ready-made_curtain': {
      tr: `DEMFIRAT | Karven hazır perde koleksiyonu. Kaliteli kumaşlar, zarif tasarımlar ve hızlı teslimat ile evinizi güzelleştirin.`,
      en: `DEMFIRAT | Karven ready-made curtain collection. Quality fabrics, elegant designs, and fast delivery to beautify your home.`,
      ru: `Коллекция готовых штор DEMFIRAT | Karven. Качественные ткани, элегантные дизайны и быстрая доставка для украшения вашего дома.`,
      pl: `Kolekcja gotowych zasłon DEMFIRAT | Karven. Wysokiej jakości tkaniny, eleganckie wzory i szybka dostawa, by upiększyć Twój dom.`,
    },
    bedding: {
      tr: `DEMFIRAT | Karven yatak tekstili koleksiyonu: saten nevresim takımları. 1991'den beri Türkiye'de üretiyoruz.`,
      en: `The DEMFIRAT | Karven bedding collection: sateen duvet cover sets from a Turkish home textile maker, in business since 1991.`,
      ru: `Коллекция постельного белья DEMFIRAT | Karven: комплекты из сатина от турецкого производителя домашнего текстиля, работающего с 1991 года.`,
    },
  };

  const descriptionText = categoryDescriptions[product_category]?.[locale]
    || `Shop the finest collection of ${categoryName.toLowerCase()} at DEMFIRAT | Karven.`;

  return {
    // Russian-speaking clients know the brand as Karven.
    title: `${categoryName} | ${locale === 'ru' ? 'DEMFIRAT | Karven' : 'DEMFIRAT'}`,
    description: descriptionText,
    alternates: pageAlternates(locale, `/product/${product_category}`),
    // If heavy filters are active, do not index the permutation, but follow the product links
    robots: {
      index: !hasIndexBloatFilter,
      follow: true,
      googleBot: {
        index: !hasIndexBloatFilter,
        follow: true,
      }
    }
  };
}

export default async function Page(props: Props) {
  const { product_category, locale } = await props.params;
  const searchParams = await props.searchParams;
  // fetch the products from the API based on the product category
  const startTime = Date.now();
  let data: any = {
    products: [],
    product_variants: [],
    product_variant_attributes: [],
    product_variant_attribute_values: [],
    product_category: product_category,
    product_category_description: "",
    filter_attributes: [] as string[],
  };
  let errorMessage = "";

  const categoriesToFetch = resolveCategories(product_category);

  const categoryPromises = categoriesToFetch.map(async (category) => {
    // The whole group is fetched; the URL's filters (?color=…,
    // ?embellishment=…) are applied in ProductGrid, which needs every
    // product to count the other options. One cached response per group.
    const nejum_api_link = new URL(`${process.env.NEXT_PUBLIC_NEJUM_API_URL}/marketing/api/get_products`);
    nejum_api_link.searchParams.append("product_category", category);

    try {
      const nejum_response = await fetch(nejum_api_link, {
        next: { revalidate: 300 },
      });

      if (nejum_response.ok && (nejum_response.headers.get('content-type') || '').includes('application/json')) {
        const categoryData = await nejum_response.json();
        return { category, categoryData };
      } else {
        const body = await nejum_response.text();
        console.error(`Failed to fetch products for category ${category}: ${nejum_response.status}. Body: ${body.slice(0, 300)}`);
        return null;
      }
    } catch (e) {
      console.error(`Failed to fetch products for category ${category}`, e);
      return null;
    }
  });

  const categoryResults = await Promise.all(categoryPromises);

  categoryResults.forEach((result) => {
    if (!result) return;
    const { category, categoryData } = result;

    // Merge data
    if (categoryData.products) {
      // Add category to products to help with linking later
      // No prices in the page: they are the signed-in customer's, fetched
      // in their browser (lib/prices.ts).
      const productsWithCategory = categoryData.products.map((p: any) => withoutPrice({
        ...p,
        product_category: category
      }));
      data.products = [...data.products, ...productsWithCategory];
    }
    if (categoryData.product_variants) {
      data.product_variants = [...data.product_variants, ...withoutVariantPrices(categoryData.product_variants)];
    }
    // For attributes, we need to be careful about duplicates if we want clean filters
    // But for now, simple concatenation to ensure filtering works at all
    if (categoryData.product_variant_attributes) {
      // Filter out attributes that are already present (by id) to avoid duplicates in the grid
      const newAttributes = categoryData.product_variant_attributes.filter((attr: any) =>
        !data.product_variant_attributes.some((existing: any) => existing.id === attr.id)
      );
      data.product_variant_attributes = [...data.product_variant_attributes, ...newAttributes];
    }
    if (categoryData.product_variant_attribute_values) {
      data.product_variant_attribute_values = [...data.product_variant_attribute_values, ...categoryData.product_variant_attribute_values];
    }

    // A listing made of several groups offers each group's filters.
    for (const name of categoryData.filter_attributes || []) {
      if (!data.filter_attributes.includes(name)) data.filter_attributes.push(name);
    }

    if (!data.product_category_description && categoryData.product_category_description) {
      data.product_category_description = categoryData.product_category_description;
    }
  });

  const endTime = Date.now();
  console.log(`[PERFORMANCE] API call for ${product_category} took ${endTime - startTime}ms`);

  const productVideoSKUs: string[] = [];

  const baseUrl = pageUrl(locale);
  const categoryUrl = `${baseUrl}/product/${product_category}`;

  const categoryName = getCategoryName(product_category, locale);

  // JSON-LD Breadcrumb Schema for the Category Page
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": locale === 'tr' ? 'Anasayfa' : locale === 'ru' ? 'Главная' : locale === 'pl' ? 'Strona główna' : 'Home',
        "item": baseUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": categoryName,
        "item": categoryUrl
      }
    ]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {errorMessage ? (<div style={{ color: "red" }}>
        {errorMessage}
      </div>) : (<>



        <ProductGrid
          products={data.products}
          product_variants={data.product_variants}
          product_variant_attributes={data.product_variant_attributes}
          product_variant_attribute_values={data.product_variant_attribute_values}
          product_category={data.product_category}
          product_category_description={data.product_category_description}
          searchParams={searchParams}
          locale={locale}
          productVideoSKUs={productVideoSKUs}
          filter_attributes={data.filter_attributes}
        />
      </>)
      }
    </div >
  )
}

