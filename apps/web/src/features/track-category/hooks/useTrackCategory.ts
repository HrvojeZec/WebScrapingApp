import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CategorySlug } from "@storeseeker/shared";
import { trackCategory } from "@/entities/category/api/categories.api";
import { categoryKeys } from "@/entities/category/api/query-keys";
import { productKeys } from "@/entities/product/api/query-keys";
import { scrapeKeys } from "@/entities/scrape-job/api/query-keys";
import { useScrapeJob } from "@/entities/scrape-job/hooks/useScrapeJob";
import { isJobFinished } from "@/entities/scrape-job/lib/job-status";
import { jobStoreLines } from "@/entities/scrape-job/lib/store-lines";
import { storeKeys } from "@/entities/store/api/query-keys";
import { useStores } from "@/entities/store/hooks/useStores";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { describeTrack } from "../lib/describe-track";
import { TRACK_TEXT } from "../model/constants";

/**
 * "Dodaj u praćenje": asks the API to track the category, then follows its first crawl. Categories
 * and products reload only when the crawl ends, so the offer the button sits in does not vanish
 * while it runs.
 */
export function useTrackCategory(slug: CategorySlug) {
  const queryClient = useQueryClient();
  const stores = useStores();
  const track = useMutation({
    mutationFn: () => trackCategory(slug),
    onSuccess: (response) => {
      if ("tracked" in response) {
        void queryClient.invalidateQueries({ queryKey: categoryKeys.all });
        void queryClient.invalidateQueries({ queryKey: productKeys.all });
      } else {
        queryClient.setQueryData(scrapeKeys.job(response.id), response);
      }
    },
  });
  const response = track.data;
  const jobId = response && !("tracked" in response) ? response.id : null;
  const jobQuery = useScrapeJob(jobId);
  const job = jobQuery.data ?? null;
  const finished = job !== null && isJobFinished(job.status);

  useEffect(() => {
    if (!finished) return;
    void queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    void queryClient.invalidateQueries({ queryKey: productKeys.all });
    void queryClient.invalidateQueries({ queryKey: storeKeys.all });
  }, [finished, jobId, queryClient]);

  let message: string | null = null;
  if (response && "tracked" in response) message = TRACK_TEXT.alreadyTracked;
  else if (job) message = describeTrack(job);

  const failure = track.error ?? jobQuery.error;

  return {
    start: () => track.mutate(),
    message,
    storeLines: job ? jobStoreLines(job.perStore, stores.data ?? []) : [],
    error: failure ? apiErrorMessage(failure) : null,
    isRunning: track.isPending || (job !== null && !finished),
    // Once asked, the button has done its part; a second click would only say "already tracked"
    isDone: response !== undefined,
  };
}
