"use client";

import classes from "./ProductCategories.module.css";
import Link from "next/link";
import Image from "next/image";
import type { ProductGroup } from "@/lib/productGroups";
import { getCategoryDescription } from "@/lib/productCategories";
interface ProductCategoriesProps {
  Headline: string;
  groups: ProductGroup[];
  locale?: string;
}
function ProductCategories({
  Headline,
  groups,
  locale = 'en'
}: ProductCategoriesProps) {

  // just a comment
  return (
    <div className={classes.ProductCategoriesPage}>
      {Headline && <h2 className={classes.componentTitle}>{Headline}</h2>}
      <div className={classes.container}>
        {groups.map((group, index) => {
          const description = getCategoryDescription(group.name, locale);

          return (
            <Link
              href={group.href}
              className={classes.link}
              key={group.name}
            >
              <div className={classes.categoryCard}>
                <div className={classes.imageContainer}>
                  {group.image ? (
                    <img
                      src={group.image}
                      alt={group.label}
                      className={classes.categoryImage}
                      loading={index < 2 ? "eager" : "lazy"}
                    />
                  ) : (
                    <div className={classes.placeholderImage}>
                      <span>{group.label}</span>
                    </div>
                  )}
                </div>
                <div className={classes.categoryInfo}>
                  <h3 className={classes.categoryName}>{group.label}</h3>
                  {description && <p className={classes.categoryDescription}>{description}</p>}
                  <div className={classes.exploreLink}>
                    {locale === 'tr' ? 'Koleksiyonu Keşfet' :
                      locale === 'ru' ? 'Исследовать коллекцию' :
                        locale === 'pl' ? 'Poznaj kolekcję' :
                          locale === 'de' ? 'Kollektion entdecken' :
                            'Explore Collection'}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default ProductCategories;
