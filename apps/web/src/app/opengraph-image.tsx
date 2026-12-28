import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const alt = "Kinetix Gate — Unified AI API Router & Gateway";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "radial-gradient(circle at 20% 20%, #1e1b4b 0%, #030712 65%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
            <path
              d="M32 7L54 24.5L32 42L10 24.5L32 7Z"
              fill="#4F46E5"
              fillOpacity="0.92"
            />
            <path
              d="M32 22L54 39.5L32 57L10 39.5L32 22Z"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeLinejoin="round"
              fill="#0F172A"
              fillOpacity="0.6"
            />
            <circle cx="32" cy="32" r="4" fill="#F8FAFC" />
          </svg>
          <span style={{ fontSize: "30px", fontWeight: 700 }}>
            Kinetix Gate
          </span>
          <span
            style={{
              marginLeft: "12px",
              padding: "6px 14px",
              borderRadius: "999px",
              background: "rgba(99, 102, 241, 0.2)",
              border: "1px solid rgba(129, 140, 248, 0.4)",
              color: "#a5b4fc",
              fontSize: "16px",
              fontWeight: 600,
            }}
          >
            AI API Gateway
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
            }}
          >
            One AI Gateway. Zero Downtime.
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#94a3b8",
              lineHeight: 1.4,
              maxWidth: "900px",
            }}
          >
            Unify Gemini, Groq, NVIDIA NIM, OpenRouter, and Cloudflare Workers AI
            behind a single OpenAI-compatible endpoint with automatic failover.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            fontSize: "18px",
            color: "#cbd5e1",
          }}
        >
          <span>• Multi-Key Pools</span>
          <span>• Per-App Virtual Keys</span>
          <span>• Automatic 429/5xx Failover</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
