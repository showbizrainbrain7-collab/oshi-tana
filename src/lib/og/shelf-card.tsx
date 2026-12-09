// SNS で URL を貼ったときに出るカード画像（1200×630）。
// 日本語フォントを読み込まずに済むよう、画像内の文字は英数字（ユーザー名など）だけにする。
// 棚の名前などの日本語は og:title 側で表示される。
import "server-only";
import sharp from "sharp";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { PublicItem, PublicShelf, ThemeId } from "@/lib/types";
import { themeDef } from "@/lib/themes";
import type { Combo, StandPiece } from "@/lib/compose";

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
async function toPngDataUrl(url: string, box = 240): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 8 * 1024 * 1024) return null;
    const png = await sharp(buf).resize(box, box, { fit: "inside", withoutEnlargement: false }).png().toBuffer();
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

/**
 * カード画像の「寄り」の構図。左側（幅 STAGE_W）に、大きな台座の天板が下から OG_REST px にくるように置く。
 * 背の高い台座は下がカードの外にはみ出る。
 */
const STAGE_W = 660;
const OG_PED = 640;
const OG_REST = 170;
function ogPedestalGeometry(p: { top: number; width: number }) {
  const ih = OG_SIZE.height - OG_REST - 24;
  const iw = Math.round(Math.min(STAGE_W - 60, Math.max(OG_PED * p.width * 0.95, ih * 0.8)));
  return {
    pedLeft: Math.round(STAGE_W / 2 - OG_PED / 2),
    pedBottom: Math.round(OG_REST - OG_PED * (1 - p.top)),
    itemLeft: Math.round(STAGE_W / 2 - iw / 2),
    iw,
    ih,
  };
}

/** public/stands/ の台座・ニッチの写真を、カードに貼れる PNG（data URL）にする */
async function standPng(src: string, width: number): Promise<string | null> {
  try {
    const buf = await readFile(path.join(process.cwd(), "public", src));
    const png = await sharp(buf).resize({ width }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * アイテム1個のカード（X に1個だけ投稿したとき用）。
 * 左にテーマの台座・ニッチに載せたアイテム、右にユーザー名。
 * 日本語フォントは読み込まないので、アイテム名は og:title 側で表示される。
 */
export async function renderItemCard(shelf: PublicShelf | null, item: PublicItem | null, combo: Combo | null = null) {
  if (!shelf || !item) return renderShelfCard(shelf);
  if (combo) return renderComboCard(shelf, item, combo);
  const theme = THEMES[shelf.theme] ?? THEMES.wood;
  const stand = themeDef(shelf.theme).stand;
  const allowed = process.env.SUPABASE_URL ?? "";
  const itemSrc =
    item.imageUrl && allowed && item.imageUrl.startsWith(allowed) ? await toPngDataUrl(item.imageUrl, 520) : null;

  const H = OG_SIZE.height;
  const placeholder = (w: number, h: number) => (
    <div style={{ display: "flex", width: w, height: h, borderRadius: 18, background: theme.box, opacity: 0.9 }} />
  );
  const itemImg = (w: number, h: number) =>
    itemSrc ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={itemSrc} alt="" width={w} height={h} style={{ objectFit: "contain", objectPosition: "50% 100%" }} />
    ) : (
      placeholder(Math.round(w * 0.6), Math.round(h * 0.6))
    );

  let stage;
  if (stand?.kind === "tile") {
    // 寄りの構図：くぼみが左側いっぱい（幅 STAGE_W）・床が下から 40px にくるように写真を拡大して敷く
    const { l, t, r, b } = stand.box;
    const pw = Math.round((STAGE_W - 80) / (r - l));
    const ph = Math.round(pw * (540 / 480));
    const photo = await standPng(stand.src, pw);
    const px = Math.round(STAGE_W / 2 - ((l + r) / 2) * pw);
    const py = Math.round(H - 40 - b * ph);
    const top = Math.max(py + Math.round(t * ph), 20);
    const bw = Math.round((r - l) * pw);
    stage = (
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: STAGE_W, height: H, overflow: "hidden" }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={pw} height={ph} style={{ position: "absolute", left: px, top: py }} />
        ) : null}
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: px + Math.round(l * pw),
            top,
            width: bw,
            height: H - 40 - top,
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          {itemImg(bw, H - 40 - top)}
        </div>
      </div>
    );
  } else if (stand?.kind === "pedestal") {
    const ped = await standPng(stand.src, OG_PED);
    const g = ogPedestalGeometry(stand);
    stage = (
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: STAGE_W, height: H }}>
        <div style={{ display: "flex", position: "absolute", left: 0, bottom: 0, width: 1200, height: 110, background: theme.board }} />
        {ped ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ped} alt="" width={OG_PED} height={OG_PED} style={{ position: "absolute", left: g.pedLeft, bottom: g.pedBottom }} />
        ) : null}
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: g.itemLeft,
            bottom: OG_REST,
            width: g.iw,
            height: g.ih,
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          {itemImg(g.iw, g.ih)}
        </div>
      </div>
    );
  } else {
    stage = (
      <div style={{ display: "flex", position: "absolute", left: 70, top: 0, width: 480, height: H }}>
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 30,
            bottom: 112,
            width: 520,
            height: 480,
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          {itemImg(520, 480)}
        </div>
        <div style={{ display: "flex", position: "absolute", left: -70, bottom: 120, width: 1200, height: 32, background: theme.board, borderTop: `4px solid ${theme.boardTop}` }} />
      </div>
    );
  }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: theme.bg }}>
        {stage}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "absolute",
            right: 70,
            top: 0,
            height: H,
            width: 500,
            justifyContent: "center",
            alignItems: "flex-end",
            color: theme.text,
          }}
        >
          <div style={{ display: "flex", fontSize: 30, color: theme.sub }}>my favorite</div>
          <div style={{ display: "flex", fontSize: 60, fontWeight: 700, marginTop: 8 }}>@{shelf.username}</div>
          <div style={{ display: "flex", fontSize: 26, color: theme.sub, marginTop: 18 }}>{`${shelf.items.length} items on the shelf`}</div>
        </div>
        {item.affiliate ? (
          <div style={{ display: "flex", position: "absolute", left: 26, top: 22, fontSize: 24, fontWeight: 700, color: "#451a03", background: "#fef3c7", borderRadius: 6, padding: "2px 12px" }}>
            PR
          </div>
        ) : null}
        <div style={{ display: "flex", position: "absolute", right: 40, bottom: 26, fontSize: 24, color: theme.sub }}>oshi-tana</div>
      </div>
    ),
    { ...OG_SIZE, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
  );
}

/** 背景の写真をカード全面（1200×630）に敷ける JPEG（data URL）にする */
async function backdropJpeg(src: string): Promise<string | null> {
  try {
    const buf = await readFile(path.join(process.cwd(), "public", src));
    const jpg = await sharp(buf).resize(OG_SIZE.width, OG_SIZE.height, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

/** 背景 × 展示台の組み合わせのカード。左に展示台とアイテム、右にユーザー名 */
async function renderComboCard(shelf: PublicShelf, item: PublicItem, combo: Combo) {
  const H = OG_SIZE.height;
  const allowed = process.env.SUPABASE_URL ?? "";
  const [bg, itemSrc, ped] = await Promise.all([
    backdropJpeg(combo.backdrop.src),
    item.imageUrl && allowed && item.imageUrl.startsWith(allowed) ? toPngDataUrl(item.imageUrl, 520) : Promise.resolve(null),
    combo.stand ? standPng(combo.stand.src, OG_PED) : Promise.resolve(null),
  ]);
  const dark = Boolean(combo.backdrop.dark);
  const ink = dark ? "#ffffff" : "#2f2924";
  const sub = dark ? "#e6e0d8" : "#5a5048";

  const piece: StandPiece | null = combo.stand;
  const g = piece ? ogPedestalGeometry(piece) : null;
  const rest = g ? OG_REST : 40;
  const ih = g ? g.ih : H - 70;
  const iw = g ? g.iw : STAGE_W - 60;
  const itemLeft = g ? g.itemLeft : 30;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#e9e4dc" }}>
        {bg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bg} alt="" width={OG_SIZE.width} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
        ) : null}
        {combo.backdrop.floor ? null : (
          <div style={{ display: "flex", position: "absolute", left: 0, bottom: 0, width: OG_SIZE.width, height: 180, background: "linear-gradient(0deg, rgba(40,28,16,.22), rgba(40,28,16,.06) 60%, rgba(40,28,16,0))" }} />
        )}
        {g && g.pedBottom < -10 ? null : (
          <div style={{ display: "flex", position: "absolute", left: STAGE_W / 2 - 220, bottom: (g ? g.pedBottom : 40) - 14, width: 440, height: 28, borderRadius: 999, background: "radial-gradient(closest-side, rgba(40,28,16,.45), rgba(40,28,16,0))" }} />
        )}
        {ped && g ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ped} alt="" width={OG_PED} height={OG_PED} style={{ position: "absolute", left: g.pedLeft, bottom: g.pedBottom }} />
        ) : null}
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: itemLeft,
            bottom: rest,
            width: iw,
            height: ih,
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          {itemSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={itemSrc} alt="" width={iw} height={ih} style={{ objectFit: "contain", objectPosition: "50% 100%" }} />
          ) : (
            <div style={{ display: "flex", width: Math.round(iw * 0.6), height: Math.round(ih * 0.6), borderRadius: 18, background: "rgba(255,255,255,.55)" }} />
          )}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "absolute",
            right: 60,
            top: 175,
            padding: "28px 40px",
            borderRadius: 24,
            background: dark ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.55)",
            alignItems: "flex-end",
            color: ink,
          }}
        >
          <div style={{ display: "flex", fontSize: 30, color: sub }}>my favorite</div>
          <div style={{ display: "flex", fontSize: 60, fontWeight: 700, marginTop: 8 }}>@{shelf.username}</div>
          <div style={{ display: "flex", fontSize: 26, color: sub, marginTop: 18 }}>{`${shelf.items.length} items on the shelf`}</div>
        </div>
        {item.affiliate ? (
          <div style={{ display: "flex", position: "absolute", left: 26, top: 22, fontSize: 24, fontWeight: 700, color: "#451a03", background: "#fef3c7", borderRadius: 6, padding: "2px 12px" }}>
            PR
          </div>
        ) : null}
        <div style={{ display: "flex", position: "absolute", right: 40, bottom: 26, fontSize: 24, color: sub }}>oshi-tana</div>
      </div>
    ),
    { ...OG_SIZE, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
  );
}
