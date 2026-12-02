import { Button } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { Link } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { EmptyState } from "@/shared/ui/EmptyState/EmptyState";
import { WISHLIST_TEXT } from "../../model/constants";
import classes from "./EmptyWishlist.module.scss";

/** No saved products yet: the way to find some. */
export function EmptyWishlist({ title = WISHLIST_TEXT.emptyTitle }: { title?: string }) {
  return (
    <EmptyState
      title={title}
      action={
        <Button
          component={Link}
          to={ROUTES.search}
          leftSection={<IconSearch aria-hidden className={classes.icon} />}
        >
          {WISHLIST_TEXT.emptyAction}
        </Button>
      }
    >
      {WISHLIST_TEXT.emptyText}
    </EmptyState>
  );
}
