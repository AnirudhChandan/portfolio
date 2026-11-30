import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";
export const ogAlt = (title: string) => `${title} — Anirudh Chandan`;

// Shared social card: text on the left over public/og/<key>.jpg, whose left 55% blender/og.py keeps plain indigo.
export async function blogOgImage(key: string, title: string, tag: string, section = "Writing") {
  const bg = await readFile(join(process.cwd(), "public/og", `${key}.jpg`));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#0d0b1e",
          backgroundImage: `url(data:image/jpeg;base64,${bg.toString("base64")})`,
          backgroundSize: "1200px 630px",
          color: "#f2f0fa",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px", maxWidth: "580px" }}>
          <div style={{ width: "12px", height: "12px", borderRadius: "9999px", background: "#3cc4b4", flexShrink: 0 }} />
          <div style={{ fontSize: "20px", letterSpacing: "4px", lineHeight: 1.4, color: "#e2b65c", textTransform: "uppercase" }}>
            {`${section} · ${tag}`}
          </div>
        </div>

        <div style={{ display: "flex", fontSize: "58px", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-2px", maxWidth: "580px" }}>
          {title}
        </div>

        <div style={{ display: "flex", gap: "20px", fontSize: "24px", color: "#8c8a9a" }}>
          <span>Anirudh Chandan</span>
          <span style={{ color: "#eac989" }}>anirudhchandan.com</span>
        </div>
      </div>
    ),
    { ...ogSize },
  );
}
