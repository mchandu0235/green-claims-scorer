/** Minimum overlay time so enter/fade animations don't flash on fast responses. */
export const LOADING_MIN_MS = 700;
export const LOADING_FADE_MS = 350;

export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Wait for the API, then ensure a brief minimum for smooth overlay transitions. */
export async function withLoadingDelay(promise, minMs = LOADING_MIN_MS) {
  const started = Date.now();
  const result = await promise;
  const remaining = minMs - (Date.now() - started);
  if (remaining > 0) {
    await wait(remaining);
  }
  return result;
}
