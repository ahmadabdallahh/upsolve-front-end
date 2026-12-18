import { z } from "zod";
import { csrfResponseSchema } from "./contracts";

const DEFAULT_API_BASE_URL = "http://localhost:8000/api/v1";

const errorEnvelopeSchema = z.object({
    error: z.object({
        code: z.string(),
        message: z.string(),
        details: z.unknown().optional(),
    }),
});

let csrfRequest: Promise<string> | null = null;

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
    const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
    if (!configured && process.env.NODE_ENV === "production") {
        throw new Error("NEXT_PUBLIC_API_BASE_URL must be set in production.");
    }
    const base = (configured ?? DEFAULT_API_BASE_URL).replace(/\/$/, "");
    return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function getCsrfToken(forceRefresh = false) {
    if (forceRefresh) csrfRequest = null;
    if (!csrfRequest) {
        csrfRequest = fetch(apiUrl("/auth/csrf"), {
            headers: { Accept: "application/json" },
            credentials: "include",
        })
            .then(async (response) => {
                if (!response.ok) throw await apiErrorFromResponse(response);
                const json: unknown = await response.json();
                const envelope = z.object({ data: csrfResponseSchema }).parse(json);
                return envelope.data.csrfToken;
            })
            .catch((error: unknown) => {
                csrfRequest = null;
                throw error;
            });
    }
    return csrfRequest;
}

export function resetCsrfToken() {
    csrfRequest = null;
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

export async function apiFetch<T>(
    path: string,
    schema: z.ZodType<T>,
    options: ApiFetchOptions = {},
): Promise<T> {
    const { csrf = true, ...init } = options;
    const method = (init.method ?? "GET").toUpperCase();
    const headers = new Headers(init.headers);
    headers.set("Accept", headers.get("Accept") ?? "application/json");

    if (csrf && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        headers.set("X-CSRF-Token", await getCsrfToken());
    }

    const response = await fetch(apiUrl(path), {
        ...init,
        method,
        headers,
        credentials: "include",
    });

    if (response.status === 204) return undefined as T;
    if (!response.ok) {
        if (response.status === 403) resetCsrfToken();
        throw await apiErrorFromResponse(response);
    }

    const json: unknown = await response.json();
    const envelope = z.object({ data: schema }).safeParse(json);
    if (!envelope.success) {
        throw new ApiError("The server returned an unexpected response.", response.status, "INVALID_RESPONSE", envelope.error.issues);
    }
    return envelope.data.data;
}
