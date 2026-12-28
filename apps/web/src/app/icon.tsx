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
          background: "transparent",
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
            d="M32 7L54 24.5L32 42L10 24.5L32 7Z"
            fill="#4F46E5"
            fillOpacity="0.92"
          />
          <path
            d="M32 22L54 39.5L32 57L10 39.5L32 22Z"
            stroke="#0EA5E9"
            strokeWidth="4.2"
            strokeLinejoin="round"
            fill="#4F46E5"
            fillOpacity="0.22"
          />
          <circle cx="32" cy="32" r="4.2" fill="#FFFFFF" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
