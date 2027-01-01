import { pageAlternates } from '@/lib/pageUrls';
import ProductCategories from "@/components/ProductCategories";
import SupplyFaq from "@/components/SupplyFaq";
import { getTranslations } from "next-intl/server";
import classes from './page.module.css'
import { fetchProductGroups } from "@/lib/productGroups";
import { Metadata } from "next";

export async function generateMetadata(props: PageProps<'/[locale]/product'>): Promise<Metadata> {
  const { locale } = await props.params;

  const title = locale === 'tr' ? 'Tüm Ürünler | DEMFIRAT'
    : locale === 'ru' ? 'Все Продукты | DEMFIRAT'
      : locale === 'pl' ? 'Wszystkie Produkty | DEMFIRAT'
        : 'All Products | DEMFIRAT';

  const desc = locale === 'tr' ? 'Lüks ev tekstili koleksiyonumuzu keşfedin. Her mekan için özel tasarımlar.'
    : locale === 'ru' ? 'Откройте для себя нашу коллекцию роскошного домашнего текстиля. Уникальные дизайны для каждого пространства.'
      : locale === 'pl' ? 'Odkryj naszą kolekcję luksusowych tekstyliów domowych. Unikalne wzory dla każdej przestrzeni.'
        : 'Discover our luxury home textile collection. Unique designs for every space.';

  return {
    title,
    description: desc,
    alternates: pageAlternates(locale, '/product'),
  };
}

export default async function Products(props: PageProps<'/[locale]/product'>) {
  const { locale } = await props.params;
  const productCategoriesT = await getTranslations({ locale, namespace: "Products" })

  const slogan = locale === 'tr' ? 'Her detayda incelik, her dokunuşta konfor' :
    locale === 'ru' ? 'Изящество в каждой детали, комфорт в каждом прикосновении' :
      locale === 'pl' ? 'Elegancja w każdym detalu, komfort w każdym dotyku' :
        'Elegance in every detail, comfort in every touch';

  // The same groups as the menu and the home page: only those with a product showing.
  const productGroups = await fetchProductGroups(locale);

  return (
    <div className={classes.ProductsPage}>
      <header className={classes.pageHeader}>
        <h1 className={classes.title}>{productCategoriesT('Headline')}</h1>
        <p className={classes.slogan}>{slogan}</p>
      </header>

      {/* Product Categories */}
      <section className={classes.categoriesSection}>
        <div className={classes.ProductCategoriesComponent}>
          <ProductCategories Headline="" groups={productGroups} locale={locale} />
        </div>
      </section>

      <SupplyFaq locale={locale} />
    </div>
  );
}

