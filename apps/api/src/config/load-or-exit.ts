export function loadOrExit<T>(load: () => T): T {
  try {
    return load();
  } catch (error) {
    // Fail at startup with the list of bad variables instead of a vague error on the first request
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
