import { Text } from "@mantine/core";
import { CATEGORY_LABELS, type CategorySlug } from "@storeseeker/shared";
import { TRACK_TEXT } from "../../model/constants";
import { TrackCategoryButton } from "../TrackCategoryButton/TrackCategoryButton";
import classes from "./CategoryOfferList.module.scss";

type Props = {
  /** From `useCategoryOffer`; nothing is shown for an empty list */
  slugs: CategorySlug[];
};

/** Untracked categories, each with "Dodaj u praćenje". */
export function CategoryOfferList({ slugs }: Props) {
  const [only] = slugs;
  if (!only) return null;

  if (slugs.length === 1) {
    return (
      <div className={classes.root}>
        <Text className={classes.lead}>
          {TRACK_TEXT.offerOne(CATEGORY_LABELS[only])} {TRACK_TEXT.offerNote}
        </Text>
        <TrackCategoryButton slug={only} />
      </div>
    );
  }

  return (
    <div className={classes.root}>
      <Text className={classes.lead}>
        {TRACK_TEXT.offerMany} <span className={classes.note}>{TRACK_TEXT.offerNote}</span>
      </Text>
      <ul className={classes.list}>
        {slugs.map((slug) => (
          <li key={slug}>
            <TrackCategoryButton slug={slug} named />
          </li>
        ))}
      </ul>
    </div>
  );
}
