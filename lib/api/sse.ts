import { z } from "zod";

export const analysisSectionNameSchema = z.enum([
  "performance",
  "topics",
  "difficulty",
  "consistency",
  "recommendations",
]);

export const analysisStreamEventSchema = z.discriminatedUnion("event", [
  z.object({
    event: z.literal("meta"),
    data: z.object({
      analysisId: z.string().uuid(),
      status: z.literal("processing"),
      createdAt: z.string(),
    }),
  }),
  z.object({
    event: z.literal("progress"),
    data: z.object({
      stage: z.string(),
      progress: z.number().int().min(0).max(99),
      message: z.string(),
      section: analysisSectionNameSchema.optional(),
    }),
  }),
  z.object({
    event: z.literal("section"),
    data: z.object({
      section: analysisSectionNameSchema,
      output: z.looseObject({ summary: z.string() }),
    }),
  }),
  z.object({
    event: z.literal("complete"),
    data: z.object({
      analysisId: z.string().uuid(),
      status: z.literal("completed"),
      completedAt: z.string(),
      reportUrl: z.string(),
    }),
  }),
  z.object({
    event: z.literal("error"),
    data: z.object({
      code: z.string(),
      message: z.string(),
      retryable: z.boolean(),
      stage: z.string().optional(),
      section: analysisSectionNameSchema.optional(),
    }),
  }),
]);

export type AnalysisStreamEvent = z.infer<typeof analysisStreamEventSchema>;
export type AnalysisSectionName = z.infer<typeof analysisSectionNameSchema>;

export function parseSseFrame(frame: string): AnalysisStreamEvent | null {
  const lines = frame.split(/\r?\n/);
  const eventLine = lines.find((line) => line.startsWith("event:"));
  const data = lines
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trimStart())
    .join("\n")
    .trim();

  if (!eventLine && !data) return null;
  if (!data) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return null;
  }
  const raw = {
    event: eventLine?.slice(6).trim() ?? "message",
    data: parsed,
  };
  return analysisStreamEventSchema.parse(raw);
}

export async function* readAnalysisStream(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<AnalysisStreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let drained = false;

  const drain = function* () {
    let match = /\r?\n\r?\n/.exec(buffer);
    while (match) {
      const frame = buffer.slice(0, match.index);
      buffer = buffer.slice(match.index + match[0].length);
      const event = parseSseFrame(frame);
      if (event) yield event;
      match = /\r?\n\r?\n/.exec(buffer);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      yield* drain();
      if (done) {
        drained = true;
        break;
      }
    }

    if (buffer.trim()) {
      const event = parseSseFrame(buffer);
      if (event) yield event;
    }
  } finally {
    if (!drained) {
      try {
        await reader.cancel();
      } catch {
        // The stream already closed; nothing to cancel.
      }
    }
    reader.releaseLock();
  }
}
