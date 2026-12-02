import { useId, useState } from "react";
import { Button, Collapse } from "@mantine/core";
import { IconChevronDown, IconPlus } from "@tabler/icons-react";
import { useCategoryOffer } from "@/features/track-category/hooks/useCategoryOffer";
import { CategoryOfferList } from "@/features/track-category/ui/CategoryOfferList/CategoryOfferList";
import { HOME_TEXT } from "../../model/constants";
import classes from "./MoreCategories.module.scss";

/** "Još kategorija": the untracked categories, each of which a signed-in user can add. */
export function MoreCategories() {
  const offer = useCategoryOffer();
  const [opened, setOpened] = useState(false);
  const panelId = useId();

  if (!offer || offer.length === 0) return null;

  return (
    <div className={classes.root}>
      <Button
        variant="subtle"
        size="sm"
        color="ink"
        leftSection={<IconPlus aria-hidden className={classes.icon} />}
        rightSection={
          <IconChevronDown
            aria-hidden
            className={classes.chevron}
            data-opened={opened || undefined}
          />
        }
        aria-expanded={opened}
        aria-controls={panelId}
        onClick={() => setOpened((value) => !value)}
        className={classes.toggle}
      >
        {HOME_TEXT.moreCategories}
      </Button>
      <Collapse expanded={opened} id={panelId}>
        <div className={classes.panel}>
          <CategoryOfferList slugs={offer} />
        </div>
      </Collapse>
    </div>
  );
}
