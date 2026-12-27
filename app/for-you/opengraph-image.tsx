import { ImageResponse } from "next/og";
import { site } from "../content";

/** What the person sees in the chat before they open a sent butterfly: half pencil, half alive. */
export const alt = "Someone drew you a butterfly";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: "#fdfdfc", padding: "0 80px", gap: 64 }}>
        <svg width="470" height="470" viewBox="0 0 64 64">
          <g fill="none" stroke="#35302c" strokeWidth="0.55" strokeDasharray="0.1 1.5" strokeLinecap="round">
            <path d="M30.8 30.5C27.6 18.6 17.2 9.8 8.2 12.3 2.6 13.9 3.4 23.6 9.4 28.4c5 4 12.8 4.2 21.4 2.1z" />
            <path d="M30.8 33.4c-8.2-.2-16 3-17 9.8-.9 6.2 5 10.2 10.2 7.1 4.2-2.6 6.2-8.6 6.8-16.9z" />
          </g>
          <path d="M31.4 25.5C30 20 27 15.6 23.6 13.4M32.6 25.5C34 20 37 15.6 40.4 13.4" fill="none" stroke="#2a2522" strokeWidth="0.7" strokeLinecap="round" />
          <path d="M33.2 30.5c3.2-11.9 13.6-20.7 22.6-18.2 5.6 1.6 4.8 11.3-1.2 16.1-5 4-12.8 4.2-21.4 2.1z" fill="#3b2619" />
          <path d="M33.2 30.5C35 25 38.5 21 42.5 19.5 40 24 37 28 33.2 30.5z" fill="#e9781f" />
          <path d="M39.5 27.5c3-3.6 7.6-6.4 12.6-6.6 1.4 3.2-.6 5.6-3.4 6.4-3 .9-6.4.8-9.2.2z" fill="#a9d0ec" />
          <path d="M33.2 33.4c8.2-.2 16 3 17 9.8.9 6.2-5 10.2-10.2 7.1-4.2-2.6-6.2-8.6-6.8-16.9z" fill="#c6deec" />
          <path d="M47.5 42.5c-1.5-3-4.5-5-8-5.5 1.5 3 3.5 6.5 8 5.5z" fill="#ec8424" />
          <rect x="30.9" y="24.5" width="2.2" height="22" rx="1.1" fill="#5b4330" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 76, lineHeight: 1.05, letterSpacing: -2.5, color: "#1b1917" }}>Someone drew you a butterfly.</div>
          <div style={{ marginTop: 28, fontSize: 32, color: "#d8401f" }}>Open it and watch it come alive.</div>
          <div style={{ marginTop: 56, fontSize: 24, color: "#625b54" }}>{site.name}</div>
        </div>
      </div>
    ),
    size,
  );
}
