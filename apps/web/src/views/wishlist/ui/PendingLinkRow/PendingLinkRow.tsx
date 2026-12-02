import { Button, Loader, Text, VisuallyHidden } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { SHOPS, shopOfProductUrl, type LinkJobDto } from "@storeseeker/shared";
import { StoreBadge } from "@/shared/ui/StoreBadge/StoreBadge";
import { linkLabel, pendingLinkText } from "../../lib/pending-link-text";
import { PENDING_LINK_TEXT } from "../../model/constants";
import classes from "./PendingLinkRow.module.scss";

type Props = {
  job: LinkJobDto;
  onRemove: () => void;
};

/**
 * A pasted link the worker has not turned into a wishlist item yet. A failed one, or one still
 * waiting in the queue, can be removed; a running one cannot.
 */
export function PendingLinkRow({ job, onRemove }: Props) {
  const shop = shopOfProductUrl(job.url);
  const label = linkLabel(job.url);
  const failed = job.status === "failed";

  return (
    <article className={failed ? classes.failedRow : classes.row}>
      <div className={classes.body}>
        {shop && <StoreBadge name={SHOPS[shop].name} />}
        <Text className={classes.url} title={job.url}>
          {label}
        </Text>
        <Text className={failed ? classes.failed : classes.status}>
          {!failed && <Loader size="xs" className={classes.loader} aria-hidden />}
          {pendingLinkText(job)}
        </Text>
      </div>
      {job.status !== "running" && (
        <Button
          variant="default"
          size="sm"
          className={classes.remove}
          onClick={onRemove}
          leftSection={<IconTrash aria-hidden className={classes.icon} />}
        >
          {PENDING_LINK_TEXT.remove}
          <VisuallyHidden>{PENDING_LINK_TEXT.removeContext(label)}</VisuallyHidden>
        </Button>
      )}
    </article>
  );
}
