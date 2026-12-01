import type { ReactNode } from "react";
import { Title } from "@mantine/core";
import classes from "./PrivacySection.module.scss";

type Props = { id: string; heading: string; children: ReactNode };

/** One titled part of the page, labelled by its heading for screen readers. */
export function PrivacySection({ id, heading, children }: Props) {
  const headingId = `${id}-heading`;
  return (
    <section className={classes.section} aria-labelledby={headingId}>
      <Title order={2} id={headingId} className={classes.heading}>
        {heading}
      </Title>
      {children}
    </section>
  );
}
