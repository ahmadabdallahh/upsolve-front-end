import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function SharedOpengraphImage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await params;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#101620",
        color: "#f2f0ea",
        border: "16px solid #ff4b1f",
      }}
    >
      <div style={{ fontSize: 32, letterSpacing: 4, textTransform: "uppercase" }}>
        UPSOLVE SHARED REPORT
      </div>
      <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1, textTransform: "uppercase" }}>
        Codeforces performance report
      </div>
      <div style={{ fontSize: 28, color: "#a9a69c" }}>
        See the full coaching report — upsolve.xyz
      </div>
    </div>,
    size,
  );
}
