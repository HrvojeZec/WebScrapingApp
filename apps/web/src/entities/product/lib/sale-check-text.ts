import { LIMITS, type SaleCheckDto } from "@storeseeker/shared";
import { formatDiscount } from "@/shared/lib/format";
import { SALE_CHECK_TEXT } from "../model/constants";

export type SaleCheckText = { label: string; tone: "real" | "inflated" };

/** What the sale is worth against the lowest price of the 30 days before it; null without a verdict. */
export function saleCheckText(check: SaleCheckDto | null): SaleCheckText | null {
  if (check === null) return null;
  if (check.inflated) return { label: SALE_CHECK_TEXT.inflated, tone: "inflated" };
  // A sale of less than 1 % reads "−0 %", which says nothing
  if (check.realDiscountPercent === 0) return null;
  return {
    label: SALE_CHECK_TEXT.real(
      formatDiscount(check.realDiscountPercent),
      LIMITS.lowestPriceWindowDays,
    ),
    tone: "real",
  };
}
