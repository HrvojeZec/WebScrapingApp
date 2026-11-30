import { Anchor, VisuallyHidden } from "@mantine/core";
import { IconExternalLink } from "@tabler/icons-react";
import { SHOP_SLUGS, SHOPS } from "@storeseeker/shared";
import { ABOUT_TEXT } from "../../model/constants";
import classes from "./ShopSources.module.scss";

/** The real shops, even over the demo database, since this page describes where data comes from. */
export function ShopSources() {
  return (
    <ul className={classes.list}>
      {SHOP_SLUGS.map((slug) => {
        const shop = SHOPS[slug];
        return (
          <li key={slug} className={classes.shop}>
            <Anchor
              href={shop.baseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={classes.link}
            >
              {shop.name}
              <IconExternalLink aria-hidden className={classes.icon} />
              <VisuallyHidden>{ABOUT_TEXT.newTab}</VisuallyHidden>
            </Anchor>
            <span className={classes.host}>{new URL(shop.baseUrl).host}</span>
          </li>
        );
      })}
    </ul>
  );
}
