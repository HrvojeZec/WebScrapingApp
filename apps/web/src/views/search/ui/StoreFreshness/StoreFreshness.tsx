import type { StoreFreshnessLine } from "@/entities/store/lib/freshness";
import { SEARCH_TEXT } from "../../model/constants";
import classes from "./StoreFreshness.module.scss";

/** When each store's prices were crawled, so the user knows how old they are. */
export function StoreFreshness({ lines }: { lines: StoreFreshnessLine[] }) {
  if (lines.length === 0) return null;

  return (
    <div className={classes.root}>
      <span id="freshness-label" className={classes.label}>
        {SEARCH_TEXT.freshnessLabel}
      </span>
      <ul className={classes.list} aria-labelledby="freshness-label">
        {lines.map((line) => (
          <li key={line.storeSlug} className={classes.item}>
            <span className={classes.name}>{line.name}</span> {line.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
