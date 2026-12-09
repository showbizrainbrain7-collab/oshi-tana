import { THEMES } from "./themes";

/**
 * アイテム1個をシェアするときの「背景 × 展示台」の組み合わせ。
 * 背景は public/backdrops/（すべて 720×900 = 4:5）、展示台は public/stands/（すべて 360×360 の透過・下ぞろえ）。
 * URL では ?bg=b03&st=hex のように短い ID で受け渡す。
 */

export type Backdrop = {
  id: string;
  label: string;
  src: string;
  /** 暗い背景（文字を白にする） */
  dark?: boolean;
  /** 写真に床が写っている（床の影を足さない） */
  floor?: boolean;
};

export type StandPiece = {
  id: string;
  label: string;
  src: string;
  /** 天板の中心の高さ（画像の上端からの割合） */
  top: number;
  /** 台の幅（画像の幅に対する割合） */
  width: number;
  /** 光が当たる向き。影は反対側に落とす */
  light: "left" | "right";
};

const bd = (n: number, label: string, opt: { dark?: boolean; floor?: boolean } = {}): Backdrop => ({
  id: `b${String(n).padStart(2, "0")}`,
  label,
  src: `/backdrops/b${String(n).padStart(2, "0")}.webp`,
  ...opt,
});

export const BACKDROPS: Backdrop[] = [
  bd(17, "アイボリー", { floor: true }),
  bd(9, "白壁と木漏れ日"),
  bd(7, "コンクリート"),
  bd(3, "白い板壁"),
  bd(1, "ナチュラルオーク"),
  bd(8, "木のルーバー", { dark: true }),
  bd(16, "ベージュの漆喰"),
  bd(2, "ピンクの部屋", { floor: true }),
  bd(10, "ピンクの腰壁", { floor: true }),
  bd(11, "ピンクとライト", { floor: true }),
  bd(15, "ピンクのタイル"),
  bd(0, "ピンクのサテン"),
  bd(13, "水色と葉の影"),
  bd(6, "ガラスの部屋", { floor: true }),
  bd(14, "シルバー"),
  bd(12, "古材の板壁", { dark: true, floor: true }),
  bd(5, "ウォルナット", { dark: true }),
  bd(4, "スポットライト", { dark: true, floor: true }),
];

/** 棚のテーマの台座（4種）＋組み合わせ専用の台（3種） */
export const STAND_PIECES: StandPiece[] = [
  ...THEMES.flatMap((t) =>
    t.stand?.kind === "pedestal"
      ? [{ id: t.id, label: t.label, src: t.stand.src, top: t.stand.top, width: t.stand.width, light: t.stand.light }]
      : [],
  ),
  { id: "table", label: "白い丸テーブル", src: "/stands/table.webp", top: 0.497, width: 0.833, light: "left" },
  { id: "block", label: "グレーの箱", src: "/stands/block.webp", top: 0.68, width: 0.833, light: "left" },
  { id: "slab", label: "黒い板", src: "/stands/slab.webp", top: 0.871, width: 0.833, light: "left" },
];

/** 展示台なし（床に直接置く） */
export const NO_STAND = "none";

export type Combo = { backdrop: Backdrop; stand: StandPiece | null };

/** URL の bg / st を検査して組み合わせにする。知らない ID なら null（棚のテーマのまま） */
export function parseCombo(bg: unknown, st: unknown): Combo | null {
  if (typeof bg !== "string") return null;
  const backdrop = BACKDROPS.find((b) => b.id === bg);
  if (!backdrop) return null;
  const stand = typeof st === "string" ? (STAND_PIECES.find((s) => s.id === st) ?? null) : null;
  return { backdrop, stand };
}

export function comboQuery(c: Combo | null): string {
  if (!c) return "";
  const q = new URLSearchParams({ bg: c.backdrop.id, st: c.stand?.id ?? NO_STAND });
  return `?${q.toString()}`;
}
