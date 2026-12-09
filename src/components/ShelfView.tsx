"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { PublicItem, ThemeId } from "@/lib/types";
import { themeDef, type Stand } from "@/lib/themes";

type Props = {
  theme: ThemeId;
  title: string;
  subtitle?: string;
  items: PublicItem[];
  onSelect?: (item: PublicItem) => void;
};

/** 棚の横幅に合わせて 1 段に並べる個数を決める */
function colsForWidth(w: number) {
  if (w >= 900) return 4;
  if (w >= 560) return 3;
  return 2;
}

/** 台座の幅（アイテム1枠に対する割合）。CSS の .stand-pedestal .shelf-pedestal と同じ値 */
const PEDESTAL_SCALE = 0.62;

function ItemVisual({ item }: { item: PublicItem }) {
  return item.imageUrl ? (
    // 切り抜き済み PNG はサイズがまちまちなので next/image ではなく img を使う
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.imageUrl} alt={item.name} loading="lazy" />
  ) : (
    <span className="shelf-item-emoji" aria-hidden>
      {item.emoji ?? "📦"}
    </span>
  );
}

/** 台座・ニッチなど、写真素材の位置を CSS 変数にして渡す */
function standStyle(stand: Stand): CSSProperties {
  if (stand.kind === "pedestal") {
    return {
      ["--stand" as string]: `url(${stand.src})`,
      // 天板の中心までの深さ。margin の % はアイテム枠の幅が基準になる
      ["--sink" as string]: `${(stand.top * PEDESTAL_SCALE * 100).toFixed(2)}%`,
      ["--top-w" as string]: `${(stand.width * PEDESTAL_SCALE * 100 * 0.9).toFixed(1)}%`,
    };
  }
  const { l, t, r, b } = stand.box;
  return {
    ["--stand" as string]: `url(${stand.src})`,
    ["--box-l" as string]: `${l * 100}%`,
    ["--box-t" as string]: `${t * 100}%`,
    ["--box-r" as string]: `${(1 - r) * 100}%`,
    ["--box-b" as string]: `${(1 - b) * 100}%`,
  };
}

export default function ShelfView({ theme, title, subtitle, items, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(2);
  const stand = themeDef(theme).stand;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setCols(colsForWidth(entry.contentRect.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 段ごとに分ける（最後の段が足りなくても棚板は端まで伸ばす）
  const rows: PublicItem[][] = [];
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));
  if (rows.length === 0) rows.push([]);

  const standClass = stand ? ` kind-${stand.kind}${stand.kind === "pedestal" ? ` light-${stand.light}` : ""}` : "";

  return (
    <div ref={ref} className={`shelf theme-${theme}${standClass}`} style={stand ? standStyle(stand) : undefined}>
      <header className="relative z-[3] mb-4 px-1 text-center">
        <h2 className="shelf-title text-lg font-bold tracking-wide sm:text-xl">{title}</h2>
        {subtitle ? <p className="shelf-sub mt-1 text-xs sm:text-sm">{subtitle}</p> : null}
      </header>

      {rows.map((row, r) => (
        <div className="shelf-row" key={r}>
          <div className="shelf-items" style={{ ["--cols" as string]: cols }}>
            {row.map((item) => (
              <button
                key={item.id}
                type="button"
                className="shelf-item"
                onClick={() => onSelect?.(item)}
                aria-label={`${item.name} の詳細を見る`}
              >
                {stand?.kind === "tile" ? (
                  <span className={`stand-tile${stand.glass ? " is-glass" : ""}`}>
                    <span className="stand-tile-box">
                      <span className="shelf-item-visual">
                        <ItemVisual item={item} />
                      </span>
                    </span>
                    <span className="shelf-item-label">{item.name}</span>
                  </span>
                ) : (
                  <>
                    <div className="shelf-item-visual">
                      <ItemVisual item={item} />
                    </div>
                    {/* 台座テーマのときだけ CSS で表示する台座 */}
                    <span className="shelf-pedestal" aria-hidden />
                    <span className="shelf-item-label">{item.name}</span>
                  </>
                )}
              </button>
            ))}
            {/* ニッチ・ケースのテーマは、段の残りを空のニッチで埋めて壁をそろえる */}
            {stand?.kind === "tile" && row.length > 0
              ? Array.from({ length: cols - row.length }, (_, i) => (
                  <span key={`empty-${i}`} className={`stand-tile is-empty${stand.glass ? " is-glass" : ""}`} aria-hidden />
                ))
              : null}
            {row.length === 0 ? (
              <p className="shelf-sub col-span-full py-12 text-center text-sm">まだアイテムがありません</p>
            ) : null}
          </div>
          <div className="shelf-board" />
        </div>
      ))}
    </div>
  );
}
