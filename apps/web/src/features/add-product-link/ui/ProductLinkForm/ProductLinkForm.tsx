import { useRef, useState, type FormEvent } from "react";
import { Button, Text, TextInput } from "@mantine/core";
import { IconLink } from "@tabler/icons-react";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useAddProductLink } from "../../hooks/useAddProductLink";
import { linkInputError } from "../../lib/link-input";
import { PRODUCT_LINK_TEXT as TEXT } from "../../model/constants";
import classes from "./ProductLinkForm.module.scss";

/** The field for a product link and "Prati"; the focus stays in the field for the next link. */
export function ProductLinkForm() {
  const add = useAddProductLink();
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [added, setAdded] = useState(false);

  const error =
    linkInputError(value, submitted) ?? (add.isError ? apiErrorMessage(add.error) : null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    setAdded(false);
    // A click on "Prati" took the focus; the next link goes into the same field
    field.current?.focus();
    if (linkInputError(value, true) !== null) return;
    add.mutate(value.trim(), {
      onSuccess: (response) => {
        setValue("");
        setSubmitted(false);
        // A new link shows up as a pending row; a known product is on the list already
        setAdded("item" in response);
      },
    });
  };

  return (
    <form className={classes.form} onSubmit={onSubmit} noValidate>
      <TextInput
        ref={field}
        type="url"
        label={TEXT.label}
        description={TEXT.description}
        placeholder={TEXT.placeholder}
        value={value}
        onChange={(event) => {
          setValue(event.currentTarget.value);
          setAdded(false);
          add.reset();
        }}
        error={error}
        autoComplete="off"
        spellCheck={false}
        // The button sits beside the input itself, so the error line below does not move it
        inputContainer={(input) => (
          <div className={classes.control}>
            <div className={classes.input}>{input}</div>
            <Button
              type="submit"
              loading={add.isPending}
              leftSection={<IconLink aria-hidden className={classes.icon} />}
            >
              {TEXT.submit}
            </Button>
          </div>
        )}
      />
      <div role="status">{added && <Text className={classes.added}>{TEXT.added}</Text>}</div>
    </form>
  );
}
