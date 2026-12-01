import type { ReactNode } from "react";
import { Title } from "@mantine/core";
import classes from "./AccountSection.module.scss";

type Props = {
  id: string;
  heading: string;
  /** The deletion section: a red frame sets it apart from the rest */
  danger?: boolean;
  children: ReactNode;
};

/** One framed part of the account page, labelled by its heading for screen readers. */
export function AccountSection({ id, heading, danger = false, children }: Props) {
  const headingId = `${id}-heading`;
  return (
    <section
      className={danger ? `${classes.section} ${classes.danger}` : classes.section}
      aria-labelledby={headingId}
    >
      <Title order={2} id={headingId} className={classes.heading}>
        {heading}
      </Title>
      {children}
    </section>
  );
}
