import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the Pathwise trail on violet, edge to edge (iOS rounds it). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#7c3aed" }}>
        <svg viewBox="0 0 32 32" width="180" height="180">
          <path
            d="M7.5 23.5 C 12.5 23.5, 12 16, 16 16 S 19.5 8.5, 24.5 8.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="0.1 3"
            opacity="0.6"
          />
          <circle cx="7.5" cy="23.5" r="2.4" fill="#ffffff" opacity="0.7" />
          <circle cx="16" cy="16" r="2.2" fill="#ffffff" opacity="0.85" />
          <circle cx="24.5" cy="8.5" r="3.3" fill="#ffffff" />
        </svg>
      </div>
    ),
    size,
  );
}
