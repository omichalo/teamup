import {
  isAbortError,
  isNetworkError,
  NETWORK_ERROR_MESSAGE,
} from "@/lib/http/user-facing-error";

function requestMethod(init?: RequestInit): string {
  return (init?.method ?? "GET").toUpperCase();
}

async function fetchOrThrow(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (error) {
    if (isAbortError(error) || !isNetworkError(error)) {
      throw error;
    }
    throw new Error(NETWORK_ERROR_MESSAGE);
  }
}

/** Fetch navigateur : un GET réseau raté est retenté une fois, puis le message reste en français. */
export async function clientFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  try {
    return await fetchOrThrow(input, init);
  } catch (error) {
    if (
      requestMethod(init) !== "GET" ||
      isAbortError(error) ||
      !(error instanceof Error) ||
      error.message !== NETWORK_ERROR_MESSAGE
    ) {
      throw error;
    }
    return fetchOrThrow(input, init);
  }
}
