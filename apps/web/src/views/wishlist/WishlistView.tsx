import { useRef, type ReactNode } from "react";
import { Container, Skeleton, Tabs, Text, Title, VisuallyHidden } from "@mantine/core";
import type { WishlistItemDto } from "@storeseeker/shared";
import { useSearchParams } from "react-router";
import { usePendingLinks } from "@/entities/wishlist/hooks/usePendingLinks";
import { useWishlist } from "@/entities/wishlist/hooks/useWishlist";
import { useDismissLinkJob } from "@/features/add-product-link/hooks/useDismissLinkJob";
import { ProductLinkForm } from "@/features/add-product-link/ui/ProductLinkForm/ProductLinkForm";
import { useToggleWishlist } from "@/features/toggle-wishlist/hooks/useToggleWishlist";
import { WISHLIST_TAB } from "@/shared/constants/routes";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { ErrorState } from "@/shared/ui/ErrorState/ErrorState";
import { SKELETON_ROWS, WISHLIST_TABS, WISHLIST_TEXT as TEXT } from "./model/constants";
import { EmptyWishlist } from "./ui/EmptyWishlist/EmptyWishlist";
import { PendingLinkRow } from "./ui/PendingLinkRow/PendingLinkRow";
import { WishlistItems } from "./ui/WishlistItems/WishlistItems";
import classes from "./WishlistView.module.scss";

/**
 * The account's products, newest first, with their target prices: "Spremljeno" holds the ones
 * saved with a heart, "Po poveznici" the ones added by a pasted link and the links still waiting.
 */
export function WishlistView() {
  useDocumentTitle(TEXT.documentTitle);
  const { wishlist, error, refetch } = useWishlist();
  const pending = usePendingLinks();
  const toggle = useToggleWishlist();
  const dismiss = useDismissLinkJob();
  const heading = useRef<HTMLHeadingElement>(null);
  const [params, setParams] = useSearchParams();
  const tab =
    params.get(WISHLIST_TAB.param) === WISHLIST_TABS.links
      ? WISHLIST_TABS.links
      : WISHLIST_TABS.saved;

  const onTabChange = (value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === WISHLIST_TABS.links) next.set(WISHLIST_TAB.param, WISHLIST_TABS.links);
    else next.delete(WISHLIST_TAB.param);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const items = wishlist?.items ?? [];
  const saved = items.filter((item) => item.source !== "link");
  const linked = items.filter((item) => item.source === "link");
  // A link the worker has not read yet already takes its place on the list, as in the API
  const used = items.length + pending.activeCount;
  const full = wishlist !== undefined && used >= wishlist.max;

  const remove = (item: WishlistItemDto) => toggle.mutate({ product: item.product, add: false });
  const focusHeading = () => heading.current?.focus();
  // The row and its button go at once, so the focus would fall to the page
  const dismissLink = (jobId: string) => {
    focusHeading();
    dismiss.mutate(jobId);
  };

  const itemsOr = (list: WishlistItemDto[], empty: ReactNode) => {
    if (error) return <ErrorState error={error} onRetry={refetch} />;
    if (!wishlist) {
      return (
        <div className={classes.skeletons} aria-busy>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} className={classes.skeleton} />
          ))}
        </div>
      );
    }
    if (list.length === 0) return empty;
    return <WishlistItems items={list} onRemove={remove} focusFallback={focusHeading} />;
  };

  const nothingAtAll = items.length === 0 && pending.jobs.length === 0;

  return (
    <Container className={classes.page}>
      <header className={classes.header}>
        <div className={classes.heading}>
          <Title order={1} className={classes.title} ref={heading} tabIndex={-1}>
            {TEXT.title}
          </Title>
          {wishlist && (
            <Text className={classes.counter}>
              <VisuallyHidden>{TEXT.counter}: </VisuallyHidden>
              {used} / {wishlist.max}
            </Text>
          )}
        </div>
        <Text className={classes.lead}>{TEXT.lead}</Text>
        {full && <Text className={classes.full}>{TEXT.full}</Text>}
      </header>

      <Tabs value={tab} onChange={onTabChange} keepMounted={false} className={classes.tabs}>
        <Tabs.List>
          <Tabs.Tab value={WISHLIST_TABS.saved}>{TEXT.tabSaved(saved.length)}</Tabs.Tab>
          <Tabs.Tab value={WISHLIST_TABS.links}>{TEXT.tabLinks(linked.length)}</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value={WISHLIST_TABS.saved} className={classes.panel}>
          {itemsOr(
            saved,
            <EmptyWishlist title={nothingAtAll ? TEXT.emptyTitle : TEXT.emptySavedTitle} />,
          )}
        </Tabs.Panel>

        <Tabs.Panel value={WISHLIST_TABS.links} className={classes.panel}>
          <ProductLinkForm />
          {pending.jobs.length > 0 && (
            <ul className={classes.pending} aria-label={TEXT.pendingLabel} aria-live="polite">
              {pending.jobs.map((job) => (
                <li key={job.id}>
                  <PendingLinkRow job={job} onRemove={() => dismissLink(job.id)} />
                </li>
              ))}
            </ul>
          )}
          {itemsOr(
            linked,
            pending.jobs.length === 0 && <Text className={classes.lead}>{TEXT.emptyLinks}</Text>,
          )}
        </Tabs.Panel>
      </Tabs>
    </Container>
  );
}
