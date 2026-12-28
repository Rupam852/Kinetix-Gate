import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0F172A",
          borderRadius: "128px",
        }}
      >
        <svg
          width="512"
          height="512"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M32 12L49 26L32 40L15 26L32 12Z"
            fill="#4F46E5"
            fillOpacity="0.9"
          />
          <path
            d="M32 24L49 38L32 52L15 38L32 24Z"
            stroke="#38BDF8"
            strokeWidth="3.2"
            fill="#0F172A"
            fillOpacity="0.55"
          />
          <circle cx="32" cy="32" r="3.5" fill="#F8FAFC" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
