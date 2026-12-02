type ResultState = {
  /** undefined while the first page loads */
  total: number | undefined;
  /** Filters other than the term are on */
  filtered: boolean;
  term: string | undefined;
  /** The page shown is the previous search's, kept while the next one loads */
  placeholder: boolean;
};

/**
 * Which tools stand around the results. With nothing found and nothing to narrow, the filter panel
 * was a column of disabled zeros and the sort menu had nothing to sort. A term is never crawled,
 * so a refresh cannot find what the database does not have; an empty database without a term is
 * the one empty state a refresh can fix. An old empty page standing in for the next search keeps
 * everything, or clearing the last filter would unmount the panel the user is in.
 */
export function resultChrome({ total, filtered, term, placeholder }: ResultState): {
  filters: boolean;
  refresh: boolean;
} {
  const nothingToNarrow = total === 0 && !filtered && !placeholder;
  return { filters: !nothingToNarrow, refresh: !(nothingToNarrow && term) };
}
