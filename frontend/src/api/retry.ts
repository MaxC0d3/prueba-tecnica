export async function fetchWithRetry(
  url: string,
  init: RequestInit,
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, init);
    } catch (error) {
      if (
        !(error instanceof TypeError) ||
        init.signal?.aborted ||
        attempt === 2
      )
        throw error;
      await new Promise((resolve) => setTimeout(resolve, 200 * 2 ** attempt));
      init.signal?.throwIfAborted();
    }
  }
}
