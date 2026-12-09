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
  pedestal: { bg: "linear-gradient(180deg, #ddd6cc, #c7bcae)", frame: "#e9e2d8", board: "linear-gradient(180deg, #d9ccb9, #c4b39c)", boardTop: "#e6dccd", text: "#3d362e", sub: "#6b6156", box: "#efe7da" },
  hex: { bg: "linear-gradient(180deg, #e2dfda, #cdc9c3)", frame: "#f1f0ed", board: "linear-gradient(180deg, #c6c1b9, #d4d0c9)", boardTop: "#dad6cf", text: "#35332f", sub: "#66625b", box: "#f3f1ed" },
  cube: { bg: "linear-gradient(180deg, #e8d2b7, #d9bc99)", frame: "#f5ebde", board: "linear-gradient(180deg, #d0b08a, #dec3a2)", boardTop: "#e6cfb1", text: "#4a3624", sub: "#7a5c40", box: "#efdcc4" },
  cylinder: { bg: "linear-gradient(180deg, #e4c9a9, #d2b08b)", frame: "#f3e7d8", board: "linear-gradient(180deg, #c9a67e, #d8ba96)", boardTop: "#e0c6a6", text: "#3f2e1f", sub: "#74563a", box: "#2e2b28" },
  arch: { bg: "linear-gradient(180deg, #ddd0c0, #cdbba7)", frame: "#bfa98f", board: "linear-gradient(180deg, #d6c6b2, #c8b49c)", boardTop: "#e4d7c6", text: "#3d342b", sub: "#6b5d4f", box: "#e6dbcc" },
  whitebox: { bg: "linear-gradient(180deg, #f6f1ea, #e8dfd2)", frame: "#e2d8ca", board: "linear-gradient(180deg, #efe7dc, #e2d7c8)", boardTop: "#ffffff", text: "#3d362e", sub: "#6b6156", box: "#e9e0d2" },
  led: { bg: "linear-gradient(180deg, #2c2a28, #161617)", frame: "#3a3a3d", board: "linear-gradient(180deg, #2c2c30, #1b1b1e)", boardTop: "#d9b98a", text: "#f2f2f2", sub: "#a8a8b0", box: "#4a4542" },
  acrylic: { bg: "linear-gradient(180deg, #16201f, #0b0f12)", frame: "#2a3439", board: "linear-gradient(180deg, rgba(220,235,245,.5), rgba(120,150,170,.3))", boardTop: "#e6f2fa", text: "#eef3f6", sub: "#9fb0bb", box: "#3b4a52" },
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
