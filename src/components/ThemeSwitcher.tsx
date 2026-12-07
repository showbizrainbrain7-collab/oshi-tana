"use client";

import { THEMES } from "@/lib/themes";
import type { ThemeId } from "@/lib/types";

export default function ThemeSwitcher({
  value,
  onChange,
}: {
  value: ThemeId;
  onChange: (t: ThemeId) => void;
}) {
  return (
    <div role="radiogroup" aria-label="棚のテーマ" className="flex flex-wrap justify-center gap-2">
      {THEMES.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(t.id)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              active
                ? "border-foreground bg-foreground text-background"
                : "border-line bg-white text-foreground hover:border-foreground/40"
            }`}
          >
            <span aria-hidden>{t.emoji}</span> {t.label}
          </button>
        );
      })}
    </div>
  );
}
