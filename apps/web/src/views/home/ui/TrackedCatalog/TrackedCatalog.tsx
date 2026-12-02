import { useState } from "react";
import { Anchor, Button, Skeleton, Title } from "@mantine/core";
import { Link } from "react-router";
import { CATEGORY_LABELS } from "@storeseeker/shared";
import { useCategories } from "@/entities/category/hooks/useCategories";
import { useProducts } from "@/entities/product/hooks/useProducts";
import { storeFreshness } from "@/entities/store/lib/freshness";
import { useStores } from "@/entities/store/hooks/useStores";
import { ROUTES } from "@/shared/constants/routes";
import { formatCount } from "@/shared/lib/format";
import { pluralHr, PRODUCT_FORMS } from "@/shared/lib/plural";
import { parseSearchParams } from "@/shared/lib/search-params";
import { HOME_TEXT } from "../../model/constants";
import { MoreCategories } from "../MoreCategories/MoreCategories";
import classes from "./TrackedCatalog.module.scss";

// The same request as "Svi proizvodi", so its counts are already cached when the user goes there
const ALL_PRODUCTS = parseSearchParams(new URLSearchParams()).state;

/**
 * What the database holds: the products, categories and stores the worker crawls. Search only
 * looks in here, and without saying so a search for anything else looked like a broken scraper.
 */
export function TrackedCatalog() {
  const products = useProducts(ALL_PRODUCTS);
  const stores = useStores();
  const { tracked } = useCategories();
  const [now] = useState(() => new Date());
  const data = products.data;
  const countOf = (slug: string) =>
    data?.facets.categories.find((facet) => facet.value === slug)?.count;

  return (
    <section className={classes.root} aria-labelledby="tracked-heading">
      <Title order={2} id="tracked-heading" className={classes.heading}>
        {HOME_TEXT.tracked}
      </Title>

      {/* Without the count (API down) the categories and the note still say what is tracked;
          the deals row below shows the error with its retry */}
      {!products.isError && (
        <div className={classes.total}>
          {data ? (
            <>
              <span className={classes.number}>{formatCount(data.total)}</span>{" "}
              {pluralHr(data.total, PRODUCT_FORMS)}
            </>
          ) : (
            <Skeleton className={classes.totalSkeleton} />
          )}
        </div>
      )}

      <ul className={classes.categories}>
        {tracked.map((slug) => {
          const count = countOf(slug);
          return (
            <li key={slug}>
              <Button
                component={Link}
                to={ROUTES.searchWith({ category: [slug] })}
                variant="default"
                radius="xl"
                size="sm"
                rightSection={
                  count !== undefined && <span className={classes.count}>{formatCount(count)}</span>
                }
              >
                {CATEGORY_LABELS[slug]}
              </Button>
            </li>
          );
        })}
      </ul>

      <MoreCategories />

      {stores.data && stores.data.length > 0 && (
        <div className={classes.stores}>
          <span id="tracked-stores" className={classes.storesLabel}>
            {HOME_TEXT.trackedStores}
          </span>
          <ul className={classes.storeList} aria-labelledby="tracked-stores">
            {storeFreshness(stores.data, now).map((line) => (
              <li key={line.storeSlug}>
                <span className={classes.storeName}>{line.name}</span> {line.text}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className={classes.note}>
        {HOME_TEXT.trackedNote}{" "}
        <Anchor component={Link} to={ROUTES.about} className={classes.link}>
          {HOME_TEXT.trackedHow}
        </Anchor>
      </p>
    </section>
  );
}
