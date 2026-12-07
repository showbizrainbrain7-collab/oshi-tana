"use client";

import { useCallback, useState } from "react";
import ShelfView from "./ShelfView";
import ThemeSwitcher from "./ThemeSwitcher";
import ItemModal from "./ItemModal";
import type { PublicItem, PublicShelf, ThemeId } from "@/lib/types";

/** テーマ切り替え付きの棚（Step 1 のデモ用。Step 3 で公開ページに流用する） */
export default function ShelfShowcase({ shelf }: { shelf: PublicShelf }) {
  const [theme, setTheme] = useState<ThemeId>(shelf.theme);
  const [selected, setSelected] = useState<PublicItem | null>(null);
  const close = useCallback(() => setSelected(null), []);

  return (
    <div className="flex flex-col gap-5">
      <ThemeSwitcher value={theme} onChange={setTheme} />
      <ShelfView
        theme={theme}
        title={shelf.displayName}
        subtitle={shelf.bio}
        items={shelf.items}
        onSelect={setSelected}
      />
      <p className="text-center text-xs text-muted">アイテムをタップするとレビューが読めます</p>
      <ItemModal item={selected} onClose={close} />
    </div>
  );
}
