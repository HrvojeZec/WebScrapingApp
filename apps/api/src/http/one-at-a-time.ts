/**
 * Runs the given work one call after another. For a check followed by a write that are not atomic
 * (look for an active job, then queue one), so two clicks in parallel do the write once. It holds
 * only within one process, and the API is a single process.
 */
export function createOneAtATime() {
  let previous: Promise<unknown> = Promise.resolve();
  return <T>(work: () => Promise<T>): Promise<T> => {
    const result = previous.then(work, work);
    previous = result.catch(() => undefined);
    return result;
  };
}
