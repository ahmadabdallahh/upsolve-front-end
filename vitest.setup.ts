import "@testing-library/jest-dom/vitest";
import { ReadableStream as NodeReadableStream } from "node:stream/web";

if (typeof globalThis.ReadableStream === "undefined") {
  globalThis.ReadableStream = NodeReadableStream as unknown as typeof ReadableStream;
}

process.env.NEXT_PUBLIC_API_BASE_URL ??= "http://localhost:8000/api/v1";
process.env.API_PROXY_TARGET ??= "http://localhost:8000";
