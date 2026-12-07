// SNS で URL を貼ったときに出るカード画像（1200×630）。
// 日本語フォントを読み込まずに済むよう、画像内の文字は英数字（ユーザー名など）だけにする。
// 棚の名前などの日本語は og:title 側で表示される。
import "server-only";
import sharp from "sharp";
import { ImageResponse } from "next/og";
import type { PublicShelf, ThemeId } from "@/lib/types";

export const OG_SIZE = { width: 1200, height: 630 };

const THEMES: Record<ThemeId, { bg: string; frame: string; board: string; boardTop: string; text: string; sub: string; box: string }> = {
  wood: { bg: "linear-gradient(180deg, #e9d6b9, #dcc3a0)", frame: "#8a5a33", board: "linear-gradient(180deg, #b9824f, #7d4f2a)", boardTop: "#d3a475", text: "#4a2f19", sub: "#6e4a2c", box: "#c99a66" },
  glass: { bg: "linear-gradient(180deg, #eef3f8, #cfd9e6)", frame: "#b8c4d3", board: "linear-gradient(180deg, rgba(255,255,255,.95), rgba(190,215,230,.8))", boardTop: "#ffffff", text: "#22303f", sub: "#4a5a6e", box: "#9fb3c8" },
  dark: { bg: "linear-gradient(180deg, #17171a, #0d0d0f)", frame: "#2a2a2e", board: "linear-gradient(180deg, #2c2c30, #1b1b1e)", boardTop: "#4a4a50", text: "#f2f2f2", sub: "#a8a8b0", box: "#55555c" },
};

/** Storage の画像を取ってきて、カードに貼れる PNG（data URL）にする。webp はそのままだと貼れないため変換する */
async function toPngDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 8 * 1024 * 1024) return null;
    const png = await sharp(buf).resize(240, 240, { fit: "inside", withoutEnlargement: false }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

const MAX = 8; // 2段×4個まで載せる

export async function renderShelfCard(shelf: PublicShelf | null) {
  const theme = THEMES[shelf?.theme ?? "wood"];
  const items = shelf?.items.slice(0, MAX) ?? [];
  const allowed = process.env.SUPABASE_URL ?? "";
  const images = await Promise.all(
    items.map((it) => (it.imageUrl && allowed && it.imageUrl.startsWith(allowed) ? toPngDataUrl(it.imageUrl) : Promise.resolve(null))),
  );
  const rows = [images.slice(0, 4), images.slice(4, 8)];
  if (rows[1].length === 0) rows.pop();
  const total = shelf?.items.length ?? 0;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: theme.bg, border: `14px solid ${theme.frame}`, padding: "36px 56px 30px" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", color: theme.text }}>
          <div style={{ display: "flex", fontSize: 54, fontWeight: 700 }}>{shelf ? `@${shelf.username}` : "OSHI-TANA"}</div>
          <div style={{ display: "flex", fontSize: 26, color: theme.sub }}>{shelf ? `${total} items` : "digital shelf"}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 8 }}>
          {(rows.length ? rows : [[null, null, null, null]]).map((row, ri) => (
            <div key={ri} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: rows.length > 1 ? 180 : 300, padding: "0 20px" }}>
                {row.map((src, i) =>
                  src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={src} alt="" width={rows.length > 1 ? 170 : 260} height={rows.length > 1 ? 170 : 260} style={{ objectFit: "contain" }} />
                  ) : (
                    <div key={i} style={{ display: "flex", width: rows.length > 1 ? 120 : 170, height: rows.length > 1 ? 110 : 160, borderRadius: 14, background: theme.box, opacity: shelf ? 0.9 : 0.35, marginBottom: 4 }} />
                  ),
                )}
              </div>
              <div style={{ display: "flex", height: 22, background: theme.board, borderTop: `3px solid ${theme.boardTop}` }} />
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", fontSize: 24, color: theme.sub, marginTop: 14 }}>oshi-tana</div>
      </div>
    ),
    { ...OG_SIZE, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
  );
}
