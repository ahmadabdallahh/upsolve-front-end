import { z } from "zod";
import { csrfResponseSchema } from "./contracts";

const API_BASE_URL_ERROR = "NEXT_PUBLIC_API_BASE_URL must be configured.";
export const REQUEST_TIMEOUT_MS = 15_000;
export const LONG_REQUEST_TIMEOUT_MS = 150_000;
export const CONTEST_REQUEST_TIMEOUT_MS = 150_000;
export const EXPORT_REQUEST_TIMEOUT_MS = 120_000;

const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

let csrfRequest: Promise<string> | null = null;
let csrfRequestEpoch = 0;
let csrfRefreshRequest: Promise<string> | null = null;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details?: unknown,
    public readonly retryAfter?: string | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiUrl(path: string) {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!configured) {
    throw new Error(API_BASE_URL_ERROR);
  }
  const base = configured.replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function createRequestSignal(signal?: AbortSignal | null, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  const cleanup = () => {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  };
  return { signal: controller.signal, cleanup, didTimeout: () => timedOut };
}

export async function fetchWithTimeout(
  input: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
) {
  const requestSignal = createRequestSignal(init.signal, timeoutMs);
  try {
    return await fetch(input, { ...init, signal: requestSignal.signal });
  } catch (error) {
    if (requestSignal.didTimeout()) {
      throw new ApiError("The request timed out. Try again.", 408, "TIMEOUT");
    }
    throw error;
  } finally {
    requestSignal.cleanup();
  }
}

function fetchCsrfToken() {
  const epoch = ++csrfRequestEpoch;
  const request = fetchWithTimeout(apiUrl("/auth/csrf"), {
    headers: { Accept: "application/json" },
    credentials: "include",
  }).then(async (response) => {
    if (!response.ok) throw await apiErrorFromResponse(response);
    const json: unknown = await response.json();
    const envelope = z.object({ data: csrfResponseSchema }).parse(json);
    return envelope.data.csrfToken;
  });
  csrfRequest = request;
  void request.catch(() => {
    // An old request must never clear a newer token/cookie pair.
    if (csrfRequestEpoch === epoch && csrfRequest === request) csrfRequest = null;
  });
  return request;
}

export function getCsrfToken(forceRefresh = false) {
  if (forceRefresh) {
    if (csrfRefreshRequest) return csrfRefreshRequest;
    const request = fetchCsrfToken();
    csrfRefreshRequest = request;
    const clear = () => {
      if (csrfRefreshRequest === request) csrfRefreshRequest = null;
    };
    void request.then(clear, clear);
    return request;
  }
  return csrfRequest ?? fetchCsrfToken();
}

export function resetCsrfToken() {
  csrfRequestEpoch += 1;
  csrfRequest = null;
  csrfRefreshRequest = null;
}

export async function apiErrorFromResponse(response: Response) {
  let envelope: z.infer<typeof errorEnvelopeSchema> | null = null;
  try {
    const json: unknown = await response.json();
    const parsed = errorEnvelopeSchema.safeParse(json);
    envelope = parsed.success ? parsed.data : null;
  } catch {
    // Non-JSON error responses still get a stable client error.
  }

  return new ApiError(
    envelope?.error.message ?? `Request failed with status ${response.status}.`,
    response.status,
    envelope?.error.code ?? "HTTP_ERROR",
    envelope?.error.details,
    response.headers.get("Retry-After"),
  );
}

interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: BodyInit | null;
  csrf?: boolean;
  timeoutMs?: number;
}

function isRetryableBody(body: BodyInit | null | undefined) {
  return (
    body == null ||
    typeof body === "string" ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body) ||
    body instanceof FormData
  );
}

export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { csrf = true, timeoutMs, ...init } = options;
  const method = (init.method ?? "GET").toUpperCase();
  const baseHeaders = new Headers(init.headers);
  baseHeaders.set("Accept", baseHeaders.get("Accept") ?? "application/json");
  const mutation = csrf && ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const canRetryCsrf = mutation && isRetryableBody(init.body);

  async function request(token?: string) {
    const headers = new Headers(baseHeaders);
    if (token) headers.set("X-CSRF-Token", token);
    return fetchWithTimeout(
      apiUrl(path),
      {
        ...init,
        method,
        headers,
        credentials: "include",
      },
      timeoutMs,
    );
  }

  let token = mutation ? await getCsrfToken() : undefined;
  let response = await request(token);

  if (!response.ok && response.status === 403) {
    const error = await apiErrorFromResponse(response);
    if (error.code === "CSRF_INVALID") {
      if (canRetryCsrf) {
        token = await getCsrfToken(true);
        response = await request(token);
        if (!response.ok && response.status === 403) {
          const retryError = await apiErrorFromResponse(response);
          if (retryError.code === "CSRF_INVALID") resetCsrfToken();
          throw retryError;
        }
        if (!response.ok && response.status !== 204) {
          throw await apiErrorFromResponse(response);
        }
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  }

  if (!response.ok) throw await apiErrorFromResponse(response);

  if (response.status === 204) {
    const parsed = schema.safeParse(undefined);
    if (!parsed.success) {
      throw new ApiError(
        "Expected a response body but got 204 No Content.",
        204,
        "INVALID_RESPONSE",
        parsed.error.issues,
      );
    }
    return parsed.data;
  }

  const text = await response.text();
  let json: unknown = undefined;
  if (text.length > 0) {
    try {
      json = JSON.parse(text);
    } catch {
      throw new ApiError("The server returned invalid JSON.", response.status, "INVALID_RESPONSE");
    }
  }

  const envelope = z.object({ data: schema }).safeParse(json);
  if (!envelope.success) {
    if (schema.safeParse(undefined).success && json === undefined) return undefined as T;
    throw new ApiError(
      "The server returned an unexpected response.",
      response.status,
      "INVALID_RESPONSE",
      envelope.error.issues,
    );
  }
  return envelope.data.data;
}
