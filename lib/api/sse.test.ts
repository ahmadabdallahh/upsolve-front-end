import { describe, expect, it } from "vitest";
import { parseSseFrame, readAnalysisStream, type AnalysisStreamEvent } from "./sse";

function streamOf(chunks: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

async function collect(body: ReadableStream<Uint8Array>) {
  const events: AnalysisStreamEvent[] = [];
  for await (const event of readAnalysisStream(body)) events.push(event);
  return events;
}

const meta =
  'event: meta\ndata: {"analysisId":"c4721c7d-5b90-4743-8db9-7ab3dfd95754","status":"processing","createdAt":"2026-01-03T10:15:00.000Z"}\n\n';
const done =
  'event: complete\ndata: {"analysisId":"c4721c7d-5b90-4743-8db9-7ab3dfd95754","status":"completed","completedAt":"2026-01-03T10:16:00.000Z","reportUrl":"/api/v1/analyses/c4721c7d-5b90-4743-8db9-7ab3dfd95754"}\n\n';

describe("readAnalysisStream", () => {
  it("parses events split across chunks and ignores heartbeats", async () => {
    const encoder = new TextEncoder();
    const joined = `${meta}: heartbeat\n\n${done}`;
    const bytes = encoder.encode(joined);
    const chunks = [
      bytes.slice(0, 17),
      bytes.slice(17, 83),
      bytes.slice(83, 141),
      bytes.slice(141),
    ];

    const events = await collect(streamOf(chunks));

    expect(events.map((event) => event.event)).toEqual(["meta", "complete"]);
    expect(events[0]).toMatchObject({
      event: "meta",
      data: { analysisId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754", status: "processing" },
    });
    expect(events[1]).toMatchObject({ event: "complete", data: { status: "completed" } });
  });

  it("supports CRLF delimiters and a final complete frame without trailing blank lines", async () => {
    const encoder = new TextEncoder();
    const event =
      'event: progress\r\ndata: {"stage":"fetching_codeforces","progress":5,"message":"Fetching Codeforces activity"}\r\n\r\n';
    const events = await collect(streamOf([encoder.encode(event + event.trimEnd())]));

    expect(events).toHaveLength(2);
    expect(events[0]).toEqual({
      event: "progress",
      data: { stage: "fetching_codeforces", progress: 5, message: "Fetching Codeforces activity" },
    });
  });

  it("skips malformed frames while reading a stream", async () => {
    const encoder = new TextEncoder();
    const chunk = `event: meta\ndata: {\n\n${meta}event: progress\ndata: \n\n${done}`;
    const events = await collect(streamOf([encoder.encode(chunk)]));

    expect(events.map((event) => event.event)).toEqual(["meta", "complete"]);
  });

  it("decodes UTF-8 split inside a multi-byte character", async () => {
    const bytes = new TextEncoder().encode(
      'event: progress\ndata: {"stage":"ai_section_started","progress":30,"message":"Analyzing — data","section":"performance"}\n\n',
    );
    const dashIndex = bytes.findIndex((byte) => byte === 0xe2);
    const events = await collect(
      streamOf([bytes.slice(0, dashIndex + 1), bytes.slice(dashIndex + 1)]),
    );

    expect(events[0].event).toBe("progress");
    if (events[0].event === "progress") expect(events[0].data.message).toBe("Analyzing — data");
  });
});

describe("parseSseFrame", () => {
  it("ignores comments and blank frames", () => {
    expect(parseSseFrame(": heartbeat")).toBeNull();
    expect(parseSseFrame("")).toBeNull();
  });

  it("parses a retryable terminal error", () => {
    expect(
      parseSseFrame(
        'event: error\ndata: {"code":"ANALYSIS_FAILED","message":"Analysis could not be completed.","retryable":true,"stage":"ai_section_failed","section":"topics"}',
      ),
    ).toEqual({
      event: "error",
      data: {
        code: "ANALYSIS_FAILED",
        message: "Analysis could not be completed.",
        retryable: true,
        stage: "ai_section_failed",
        section: "topics",
      },
    });
  });

  it("ignores empty data, missing data, and malformed JSON frames", () => {
    expect(parseSseFrame("event: meta\ndata: {")).toBeNull();
    expect(parseSseFrame("event: progress")).toBeNull();
    expect(parseSseFrame("event: progress\ndata: ")).toBeNull();
    expect(parseSseFrame("event: progress\ndata:   ")).toBeNull();
  });

  it("skips unknown event names instead of throwing", () => {
    expect(parseSseFrame('event: mystery\ndata: {"value":1}')).toBeNull();
  });

  it("parses the backend recommendations section payload without summary", async () => {
    const frame =
      'event: section\ndata: {"section":"recommendations","output":{"items":[{"title":"Practice DP","action":"Solve 3 DP problems","rationale":"Low solve rate","priority":"high","evidenceMetricPaths":["topic.dp.solveRate"]}]}}';
    const parsed = parseSseFrame(frame);
    expect(parsed).toMatchObject({
      event: "section",
      data: { section: "recommendations", output: { items: [{ title: "Practice DP" }] } },
    });
    const encoder = new TextEncoder();
    const events = await collect(streamOf([encoder.encode(`${meta}${frame}\n\n${done}`)]));
    expect(events.map((event) => event.event)).toEqual(["meta", "section", "complete"]);
  });
});
