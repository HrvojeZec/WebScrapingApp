import { useRef, useState, type KeyboardEvent } from "react";
import { Button, NumberInput } from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import type { WishlistItemDto } from "@storeseeker/shared";
import { EUROS_INPUT_FORMAT } from "@/shared/constants/ui";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useSetTargetPrice } from "../../hooks/useSetTargetPrice";
import { targetCentsFromInput, targetDraft } from "../../lib/target-price";
import { TARGET_PRICE_TEXT } from "../../model/constants";
import classes from "./TargetPriceInput.module.scss";

type Props = { item: WishlistItemDto };

/** The target price in whole euros, saved when the focus leaves the field or on Enter. */
export function TargetPriceInput({ item }: Props) {
  const { product, targetPriceCents } = item;
  const save = useSetTargetPrice();
  const field = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | number>(targetDraft(targetPriceCents));
  const [shown, setShown] = useState(targetPriceCents);
  const [error, setError] = useState<string | null>(null);

  // The field follows a target saved elsewhere (the other tab, a refetch) during render
  if (shown !== targetPriceCents) {
    setShown(targetPriceCents);
    setDraft(targetDraft(targetPriceCents));
    setError(null);
  }

  const send = (cents: number | null) =>
    save.mutate({ productId: product.id, targetPriceCents: cents });

  const apply = () => {
    const read = targetCentsFromInput(draft);
    if ("error" in read) {
      setError(read.error);
      return;
    }
    setError(null);
    if (read.value !== targetPriceCents) send(read.value);
  };

  const clear = () => {
    setDraft("");
    setError(null);
    send(null);
    // The button goes away with the target, so the focus would fall to the page
    field.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") apply();
  };

  const shownError = error ?? (save.isError ? apiErrorMessage(save.error) : null);

  return (
    <div className={classes.root}>
      <NumberInput
        ref={field}
        label={TARGET_PRICE_TEXT.label}
        description={TARGET_PRICE_TEXT.description}
        value={draft}
        onChange={(value) => {
          setDraft(value);
          setError(null);
          save.reset();
        }}
        onBlur={apply}
        onKeyDown={onKeyDown}
        error={shownError}
        // Cents are typed and refused with a sentence; a swallowed comma would make 10,5 into 105
        allowDecimal
        allowNegative={false}
        thousandSeparator={EUROS_INPUT_FORMAT.thousandSeparator}
        decimalSeparator={EUROS_INPUT_FORMAT.decimalSeparator}
        clampBehavior="none"
        hideControls
        inputMode="numeric"
        rightSection={TARGET_PRICE_TEXT.currency}
        className={classes.field}
      />
      {targetPriceCents !== null && (
        <Button
          variant="subtle"
          color="gray"
          size="compact-sm"
          // Not disabled while saving: the blur of an edited field saves first and would
          // disable the button between its mousedown and its click
          onClick={clear}
          leftSection={<IconX aria-hidden className={classes.icon} />}
          className={classes.clear}
        >
          {TARGET_PRICE_TEXT.clear}
        </Button>
      )}
    </div>
  );
}
