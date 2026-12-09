import type { ThemeId } from "./types";

/**
 * 写真素材（public/stands/）を使うテーマの「台」の情報。
 * - pedestal … アイテムを台座の上に載せる。画像はすべて 360×360 の透過 webp（下ぞろえ）。
 *   top   = 天板の中心の高さ（画像の上端からの割合）。ここにアイテムの底をそろえる
 *   width = 台座の幅（画像の幅に対する割合）。アイテムはこれより少し細く収める
 *   light = 光が当たる向き。影は反対側に落とす
 * - tile … 壁のくぼみやケースの写真（すべて 480×540）の中にアイテムを置く。
 *   box   = アイテムを置く範囲（画像に対する割合）。b が床の位置
 *   glass = ケースのガラスをアイテムの手前に重ねる
 */
export type Stand =
  | { kind: "pedestal"; src: string; top: number; width: number; light: "left" | "right" }
  | { kind: "tile"; src: string; box: { l: number; t: number; r: number; b: number }; glass?: boolean };

export type ThemeDef = { id: ThemeId; emoji: string; label: string; stand?: Stand };

export const THEMES: ThemeDef[] = [
  { id: "wood", emoji: "🪵", label: "ナチュラルウッド" },
  { id: "glass", emoji: "💎", label: "ガラスショーケース" },
  { id: "dark", emoji: "🌙", label: "ミニマルダーク" },
  {
    id: "pedestal",
    emoji: "🏛️",
    label: "ギャラリー台座",
    stand: { kind: "pedestal", src: "/stands/stone.webp", top: 0.115, width: 0.833, light: "left" },
  },
  {
    id: "hex",
    emoji: "🤍",
    label: "白い六角台",
    stand: { kind: "pedestal", src: "/stands/hex.webp", top: 0.063, width: 0.597, light: "left" },
  },
  {
    id: "cube",
    emoji: "🧱",
    label: "トラバーチンの石",
    stand: { kind: "pedestal", src: "/stands/cube.webp", top: 0.231, width: 0.833, light: "right" },
  },
  {
    id: "cylinder",
    emoji: "🖤",
    label: "黒い円柱",
    stand: { kind: "pedestal", src: "/stands/cylinder.webp", top: 0.095, width: 0.675, light: "right" },
  },
  {
    id: "arch",
    emoji: "🚪",
    label: "アーチのニッチ",
    stand: { kind: "tile", src: "/stands/arch.webp", box: { l: 0.16, t: 0.2, r: 0.84, b: 0.85 } },
  },
  {
    id: "whitebox",
    emoji: "⬜",
    label: "ホワイトボックス",
    stand: { kind: "tile", src: "/stands/white.webp", box: { l: 0.14, t: 0.18, r: 0.86, b: 0.85 } },
  },
  {
    id: "led",
    emoji: "💡",
    label: "LED ニッチ",
    stand: { kind: "tile", src: "/stands/led.webp", box: { l: 0.12, t: 0.24, r: 0.88, b: 0.86 } },
  },
  {
    id: "acrylic",
    emoji: "🧊",
    label: "アクリルケース",
    stand: { kind: "tile", src: "/stands/acrylic.webp", box: { l: 0.14, t: 0.24, r: 0.8, b: 0.86 }, glass: true },
  },
];

export const THEME_IDS: ThemeId[] = THEMES.map((t) => t.id);

export function themeDef(id: ThemeId): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
