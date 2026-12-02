import { Button } from "@mantine/core";
import { Link } from "react-router";
import { CATEGORY_LABELS, SHOPS } from "@storeseeker/shared";
import { useCategories } from "@/entities/category/hooks/useCategories";
import { useSuggestions } from "@/features/search-products/hooks/useSuggestions";
import { suggestionToTerm } from "@/features/search-products/lib/suggestion-term";
import { useCategoryOffer } from "@/features/track-category/hooks/useCategoryOffer";
import { CategoryOfferList } from "@/features/track-category/ui/CategoryOfferList/CategoryOfferList";
import { ROUTES } from "@/shared/constants/routes";
import { formatList } from "@/shared/lib/format";
import { EmptyState } from "@/shared/ui/EmptyState/EmptyState";
import { SEARCH_TEXT } from "../../model/constants";
import classes from "./EmptyResults.module.scss";

type Props = {
  /** The term as typed, if there is one; the view remounts this per term */
  term?: string;
  /** Filters other than the term are on */
  filtered: boolean;
  onClearFilters: () => void;
};

const SHOP_NAMES = formatList(Object.values(SHOPS).map((shop) => shop.name));

/** No products for this search, what we track, what could be added, and where to go instead. */
export function EmptyResults({ term, filtered, onClearFilters }: Props) {
  const suggestions = useSuggestions(term ?? "");
  const { tracked } = useCategories();
  const offer = useCategoryOffer(term);

  // Said for every term that finds nothing: without it a search for a router looked like a broken
  // scraper, when the worker only ever crawls the tracked categories
  const coverage = SEARCH_TEXT.coverage(
    formatList(tracked.map((slug) => CATEGORY_LABELS[slug].toLocaleLowerCase("hr"))),
    SHOP_NAMES,
  );

  let text: string = SEARCH_TEXT.emptyDatabase;
  if (filtered) text = SEARCH_TEXT.noResultsFiltered;
  else if (term) text = `Za „${term}“ nema proizvoda. ${coverage} ${SEARCH_TEXT.noResultsTip}`;

  return (
    <EmptyState
      title={SEARCH_TEXT.noResultsTitle}
      action={
        filtered ? (
          <Button variant="outline" onClick={onClearFilters}>
            {SEARCH_TEXT.clearFilters}
          </Button>
        ) : (
          <div className={classes.actions}>
            <div className={classes.links}>
              <span className={classes.label}>
                {suggestions.length > 0 ? SEARCH_TEXT.suggestions : SEARCH_TEXT.categories}
              </span>
              <ul className={classes.list}>
                {suggestions.length > 0
                  ? suggestions.map((name) => (
                      <li key={name}>
                        <Link to={ROUTES.searchWith({ q: suggestionToTerm(name) })}>{name}</Link>
                      </li>
                    ))
                  : tracked.map((slug) => (
                      <li key={slug}>
                        <Link to={ROUTES.searchWith({ category: [slug] })}>
                          {CATEGORY_LABELS[slug]}
                        </Link>
                      </li>
                    ))}
              </ul>
            </div>
            {/* A term no tracked category holds may belong to one nobody added yet */}
            {term && offer && <CategoryOfferList slugs={offer} />}
            {/* Any product page of the three shops works, tracked category or not; a guest
                signs in on the way */}
            <p className={classes.linkHint}>
              {SEARCH_TEXT.linkHint} <Link to={ROUTES.wishlistLinks}>{SEARCH_TEXT.linkAction}</Link>
            </p>
          </div>
        )
      }
    >
      {text}
    </EmptyState>
  );
}
