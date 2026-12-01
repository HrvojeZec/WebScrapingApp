import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react";
import type { SaleCheckDto } from "@storeseeker/shared";
import { saleCheckText } from "../../lib/sale-check-text";
import { SALE_CHECK_TEXT } from "../../model/constants";
import classes from "./SaleCheckNote.module.scss";

type Props = {
  check: SaleCheckDto | null;
  /** Smaller under a card's price, bigger on the product page */
  size: "card" | "page";
};

/** Whether a sale is real against the lowest price of the 30 days before it; nothing without a verdict. */
export function SaleCheckNote({ check, size }: Props) {
  const text = saleCheckText(check);
  if (!text) return null;

  const inflated = text.tone === "inflated";
  const Icon = inflated ? IconAlertTriangle : IconCircleCheck;
  return (
    <p className={`${classes.note} ${classes[size]} ${inflated ? classes.inflated : classes.real}`}>
      <Icon
        role="img"
        aria-label={inflated ? SALE_CHECK_TEXT.inflatedIcon : SALE_CHECK_TEXT.realIcon}
        className={classes.icon}
      />
      {text.label}
    </p>
  );
}
