import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#101010",
        color: "#f2f0ea",
        border: "16px solid #ff4b1f",
      }}
    >
      <div style={{ fontSize: 32, letterSpacing: 4, textTransform: "uppercase" }}>UPSOLVE</div>
      <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1, textTransform: "uppercase" }}>
        Turn every contest into next week&apos;s training plan.
      </div>
      <div style={{ fontSize: 28, color: "#a9a69c" }}>
        Analyze · Fix missed opportunities · Train weekly
      </div>
    </div>,
    size,
  );
}
