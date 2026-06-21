import { ImageResponse } from "next/og";

// Branded social-share card (also reused as the Twitter image). Inline styles only —
// ImageResponse renders a subset of CSS and needs explicit display:flex on containers.
export const alt = "LoyaltyKit — multi-tenant loyalty and rewards platform";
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
        justifyContent: "center",
        padding: "100px",
        background: "#18181b",
        color: "#fafafa",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "96px",
            height: "96px",
            borderRadius: "20px",
            background: "#fafafa",
            color: "#18181b",
            fontSize: "64px",
            fontWeight: 700,
          }}
        >
          L
        </div>
        <div style={{ fontSize: "72px", fontWeight: 700 }}>LoyaltyKit</div>
      </div>
      <div style={{ marginTop: "32px", fontSize: "36px", color: "#a1a1aa", maxWidth: "900px" }}>
        Multi-tenant loyalty and rewards platform for members, staff, and campaigns.
      </div>
    </div>,
    { ...size },
  );
}
