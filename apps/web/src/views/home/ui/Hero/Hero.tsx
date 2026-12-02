import { Container, Text } from "@mantine/core";
import { SearchBox } from "@/features/search-products/ui/SearchBox/SearchBox";
import { AnimatedHeading } from "@/shared/ui/motion/AnimatedHeading/AnimatedHeading";
import { HOME_TEXT } from "../../model/constants";
import { TrackedCatalog } from "../TrackedCatalog/TrackedCatalog";
import classes from "./Hero.module.scss";

/** The question, the search, and beside it (below on a phone) what the search can find. */
export function Hero() {
  return (
    <section className={classes.hero}>
      <Container className={classes.inner}>
        <div className={classes.intro}>
          <AnimatedHeading text={HOME_TEXT.heading} className={classes.heading} />
          <Text className={classes.lead}>{HOME_TEXT.lead}</Text>
          <div className={classes.search}>
            <SearchBox size="hero" />
          </div>
        </div>
        <TrackedCatalog />
      </Container>
    </section>
  );
}
