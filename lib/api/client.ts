import { z } from "zod";
import { csrfResponseSchema } from "./contracts";

const API_BASE_URL_ERROR = "NEXT_PUBLIC_API_BASE_URL must be configured.";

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

function fetchCsrfToken() {
    const epoch = ++csrfRequestEpoch;
    const request = fetch(apiUrl("/auth/csrf"), {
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
}

function isRetryableBody(body: BodyInit | null | undefined) {
    return body == null || typeof body === "string" || body instanceof URLSearchParams ||
        body instanceof Blob || body instanceof ArrayBuffer || ArrayBuffer.isView(body) ||
        body instanceof FormData;
}

export async function apiFetch<T>(
    path: string,
    schema: z.ZodType<T>,
    options: ApiFetchOptions = {},
): Promise<T> {
    const { csrf = true, ...init } = options;
    const method = (init.method ?? "GET").toUpperCase();
    const baseHeaders = new Headers(init.headers);
    baseHeaders.set("Accept", baseHeaders.get("Accept") ?? "application/json");
    const mutation = csrf && ["POST", "PUT", "PATCH", "DELETE"].includes(method);
    const canRetryCsrf = mutation && isRetryableBody(init.body);

    async function request(token?: string) {
        const headers = new Headers(baseHeaders);
        if (token) headers.set("X-CSRF-Token", token);
        return fetch(apiUrl(path), {
            ...init,
            method,
            headers,
            credentials: "include",
        });
    }

    let token = mutation ? await getCsrfToken() : undefined;
    let response = await request(token);

    if (!response.ok && response.status === 403) {
        const error = await apiErrorFromResponse(response);
        if (error.code === "CSRF_INVALID") {
            if (canRetryCsrf) {
                token = await getCsrfToken(true);
                response = await request(token);
                if (response.ok || response.status === 204) {
                    // Fall through to normal response handling below.
                } else if (response.status === 403) {
                    const retryError = await apiErrorFromResponse(response);
                    if (retryError.code === "CSRF_INVALID") resetCsrfToken();
                    throw retryError;
                } else {
                    throw await apiErrorFromResponse(response);
                }
            } else {
                throw error;
            }
        } else {
            throw error;
        }
    }

    if (response.status === 204) return undefined as T;
    if (!response.ok) throw await apiErrorFromResponse(response);

    const json: unknown = await response.json();
    const envelope = z.object({ data: schema }).safeParse(json);
    if (!envelope.success) {
        throw new ApiError("The server returned an unexpected response.", response.status, "INVALID_RESPONSE", envelope.error.issues);
    }
    return envelope.data.data;
}
