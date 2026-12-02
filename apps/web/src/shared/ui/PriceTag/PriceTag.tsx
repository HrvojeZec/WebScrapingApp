import { VisuallyHidden } from "@mantine/core";
import { formatDiscount, formatPrice } from "@/shared/lib/format";
import { isOnSale, shownDiscount } from "@/shared/lib/price";
import classes from "./PriceTag.module.scss";

interface PriceTagProps {
  priceCents: number;
  regularPriceCents: number | null;
  discountPercent: number;
  /** 25 px on a product card, 39 px on the product page */
  size: "card" | "page";
  /**
   * False when something next to the tag already shows the discount (the badge of a deal); it is
   * still read to screen readers, since that badge is hidden from them
   */
  showDiscount?: boolean;
}

/** The price as a shelf label: flat left edge, yellow with the discount and the old price on sale. */
export function PriceTag({
  priceCents,
  regularPriceCents,
  discountPercent,
  size,
  showDiscount = true,
}: PriceTagProps) {
  const onSale = isOnSale(priceCents, regularPriceCents) && regularPriceCents !== null;
  const discount = onSale ? shownDiscount(discountPercent) : null;
  const className = [classes.root, classes[size], onSale && classes.sale].filter(Boolean).join(" ");

  let discountText = null;
  if (discount !== null) {
    discountText = showDiscount ? (
      <span className={classes.discount}>{formatDiscount(discount)}</span>
    ) : (
      <VisuallyHidden>{formatDiscount(discount)}</VisuallyHidden>
    );
  }

  return (
    <div className={className}>
      <span className={classes.main}>
        <VisuallyHidden>{onSale ? "Cijena na sniženju: " : "Cijena: "}</VisuallyHidden>
        {formatPrice(priceCents)}
        {/* A card is too narrow for both in the tag: the discount wrapped under the price */}
        {size === "page" && discountText}
      </span>
      {onSale && (
        <span className={classes.regularLine}>
          <s className={classes.regular}>
            <VisuallyHidden>Redovna cijena: </VisuallyHidden>
            {formatPrice(regularPriceCents)}
          </s>
          {size === "card" && discountText}
        </span>
      )}
    </div>
  );
}
