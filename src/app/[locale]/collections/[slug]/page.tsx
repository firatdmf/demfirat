// One collection from the ERP: a hand-picked set of products from any
// product group ("Bridal", "Summer 2026"), named and described there.
export const revalidate = 300;

import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductGrid from '@/components/ProductGrid';
import { withoutPrice, withoutVariantPrices } from '@/lib/noPrices';
import classes from './page.module.css';

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

type CollectionData = {
  products: any[];
  product_variants: any[];
  product_variant_attributes: any[];
  product_variant_attribute_values: any[];
  collection: { slug: string; title: string; description: string } | null;
};

async function getCollection(slug: string): Promise<CollectionData | null> {
  const url = new URL(`${process.env.NEXT_PUBLIC_NEJUM_API_URL}/marketing/api/get_products`);
  url.searchParams.append('collection', slug);
  try {
    const response = await fetch(url, { next: { revalidate: 300 } });
    if (!response.ok) return null;
    return await response.json();
  } catch (e) {
    console.error(`Failed to fetch collection ${slug}`, e);
    return null;
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, slug } = await props.params;
  const data = await getCollection(slug);
  const baseUrl = 'https://www.demfirat.com';
  const title = data?.collection?.title || slug;
  return {
    // Russian-speaking clients know the brand as Karven.
    title: `${title} | ${locale === 'ru' ? 'DEMFIRAT KARVEN' : 'DEMFIRAT'}`,
    description: data?.collection?.description || undefined,
    alternates: {
      canonical: `${baseUrl}/${locale}/collections/${slug}`,
      languages: {
        en: `${baseUrl}/en/collections/${slug}`,
        tr: `${baseUrl}/tr/collections/${slug}`,
        ru: `${baseUrl}/ru/collections/${slug}`,
        'x-default': `${baseUrl}/tr/collections/${slug}`,
      },
    },
  };
}

export default async function Page(props: Props) {
  const { locale, slug } = await props.params;
  const searchParams = await props.searchParams;
  const data = await getCollection(slug);
  if (!data || !data.collection) notFound();

  return (
    <div>
      <header className={classes.header}>
        <h1 className={classes.title}>{data.collection.title}</h1>
        {data.collection.description && (
          <p className={classes.description}>{data.collection.description}</p>
        )}
      </header>
      <ProductGrid
        // No prices in the page: they are the signed-in customer's,
        // fetched in their browser (lib/prices.ts).
        products={data.products.map((p) => withoutPrice(p))}
        product_variants={withoutVariantPrices(data.product_variants)}
        product_variant_attributes={data.product_variant_attributes}
        product_variant_attribute_values={data.product_variant_attribute_values}
        product_category={null}
        product_category_description={null}
        searchParams={searchParams}
        locale={locale}
        productVideoSKUs={[]}
        filter_attributes={[]}
      />
    </div>
  );
}
