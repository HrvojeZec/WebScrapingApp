import { Button, Text, Title, VisuallyHidden } from "@mantine/core";
import { IconTarget, IconTrash } from "@tabler/icons-react";
import { Link } from "react-router";
import type { WishlistItemDto } from "@storeseeker/shared";
import { priceChange, targetReached } from "@/entities/wishlist/lib/price-change";
import { TargetPriceInput } from "@/features/set-target-price/ui/TargetPriceInput/TargetPriceInput";
import { ROUTES } from "@/shared/constants/routes";
import { PriceTag } from "@/shared/ui/PriceTag/PriceTag";
import { ProductImage } from "@/shared/ui/ProductImage/ProductImage";
import { StoreBadge } from "@/shared/ui/StoreBadge/StoreBadge";
import { changeText } from "../../lib/change-text";
import { WISHLIST_TEXT } from "../../model/constants";
import classes from "./WishlistRow.module.scss";

type Props = {
  item: WishlistItemDto;
  onRemove: () => void;
};

/** A saved product: its price now against the price it was added at, and its target price. */
export function WishlistRow({ item, onRemove }: Props) {
  const { product } = item;
  const change = priceChange(item);
  const moved = changeText(change);
  const reached = targetReached(item);
  const productPath = ROUTES.product(product.id);

  return (
    <article className={classes.row}>
      {/* The name links to the same page; the image is one more way in, for a pointer only */}
      <Link to={productPath} className={classes.media} tabIndex={-1} aria-hidden>
        <ProductImage src={product.imageUrl} alt="" />
      </Link>

      <div className={classes.body}>
        <StoreBadge name={product.storeName} />
        <Title order={2} className={classes.title}>
          <Link to={productPath} className={classes.link} data-product-id={product.id}>
            {product.title}
          </Link>
        </Title>
        <div className={classes.prices}>
          <PriceTag
            priceCents={product.priceCents}
            regularPriceCents={product.regularPriceCents}
            discountPercent={product.discountPercent}
            size="card"
          />
          <Text className={classes.added}>
            {WISHLIST_TEXT.added(item.addedPriceCents)}
            {moved && (
              <>
                {" "}
                <span className={change.direction === "down" ? classes.down : classes.up}>
                  {moved}
                </span>
              </>
            )}
          </Text>
        </div>
        {(reached || !product.available) && (
          <div className={classes.tags}>
            {reached && (
              <span className={classes.reached}>
                <IconTarget aria-hidden className={classes.icon} />
                {WISHLIST_TEXT.targetReached}
              </span>
            )}
            {!product.available && (
              <span className={classes.unavailable}>{WISHLIST_TEXT.unavailable}</span>
            )}
          </div>
        )}
      </div>

      <div className={classes.side}>
        <TargetPriceInput item={item} />
        <Button
          variant="default"
          size="sm"
          onClick={onRemove}
          leftSection={<IconTrash aria-hidden className={classes.icon} />}
        >
          {WISHLIST_TEXT.remove}
          <VisuallyHidden>{WISHLIST_TEXT.removeContext(product.title)}</VisuallyHidden>
        </Button>
      </div>
    </article>
  );
}
