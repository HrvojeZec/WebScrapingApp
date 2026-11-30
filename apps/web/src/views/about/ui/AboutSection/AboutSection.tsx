import type { ReactNode } from "react";
import { Title } from "@mantine/core";
import classes from "./AboutSection.module.scss";

type AboutSectionProps = { id: string; heading: string; children: ReactNode };

/** One titled part of the page, labelled by its heading for screen readers. */
export function AboutSection({ id, heading, children }: AboutSectionProps) {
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
