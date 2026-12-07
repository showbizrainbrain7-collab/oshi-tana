"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicItem, ThemeId } from "@/lib/types";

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

export default function ShelfView({ theme, title, subtitle, items, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(2);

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

  return (
    <div ref={ref} className={`shelf theme-${theme}`}>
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
                <div className="shelf-item-visual">
                  {item.imageUrl ? (
                    // 切り抜き済み PNG はサイズがまちまちなので next/image ではなく img を使う
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt={item.name} loading="lazy" />
                  ) : (
                    <span className="shelf-item-emoji" aria-hidden>
                      {item.emoji ?? "📦"}
                    </span>
                  )}
                </div>
                <span className="shelf-item-label">{item.name}</span>
              </button>
            ))}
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
