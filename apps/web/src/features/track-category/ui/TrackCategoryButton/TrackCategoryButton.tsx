import { Button, Text } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useLocation, useNavigate } from "react-router";
import { CATEGORY_LABELS, type CategorySlug } from "@storeseeker/shared";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { ROUTES } from "@/shared/constants/routes";
import { StoreBadge } from "@/shared/ui/StoreBadge/StoreBadge";
import { useTrackCategory } from "../../hooks/useTrackCategory";
import { TRACK_TEXT } from "../../model/constants";
import classes from "./TrackCategoryButton.module.scss";

type Props = {
  slug: CategorySlug;
  /** In a list of categories: the name stands before a smaller button, the outcome below both */
  named?: boolean;
};

/** Adds a category to the crawl for everyone and shows its first crawl; a guest signs in first. */
export function TrackCategoryButton({ slug, named = false }: Props) {
  const { user, isPending } = useCurrentUser();
  const { start, message, storeLines, error, isRunning, isDone } = useTrackCategory(slug);
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();

  const onClick = () => {
    if (!user) {
      void navigate(ROUTES.loginWith(`${pathname}${search}${hash}`));
      return;
    }
    start();
  };

  return (
    <div className={classes.root}>
      <div className={named ? classes.named : classes.row}>
        {named && <span className={classes.name}>{CATEGORY_LABELS[slug]}</span>}
        <Button
          variant="default"
          size={named ? "xs" : "sm"}
          leftSection={<IconPlus aria-hidden className={classes.icon} />}
          onClick={onClick}
          loading={isRunning}
          // Until the session is known, a click could not tell an account from a guest
          disabled={isPending || isDone}
          // Starts with the visible text, so a voice command by what is on screen still finds it
          aria-label={TRACK_TEXT.buttonFor(CATEGORY_LABELS[slug])}
        >
          {TRACK_TEXT.button}
        </Button>
      </div>
      <div role="status" className={classes.status}>
        {message && <Text className={classes.message}>{message}</Text>}
        {storeLines.length > 0 && (
          <ul className={classes.stores}>
            {storeLines.map((line) => (
              <li key={line.storeSlug} className={classes.store}>
                <StoreBadge name={line.name} />
                <span>{line.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <Text role="alert" className={classes.error}>
          {error}
        </Text>
      )}
    </div>
  );
}
