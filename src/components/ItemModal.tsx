"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { PublicItem } from "@/lib/types";
import BuyButton from "./BuyButton";

/**
 * アイテム詳細モーダル。
 * 価格は一切表示しない（PublicItem には価格の項目自体が無い）。
 * 有効なリンクがあるときだけ「最新価格を見る」ボタンを出す（安全設計③）。
 */
export default function ItemModal({ item, onClose }: { item: PublicItem | null; onClose: () => void }) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-modal-title"
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-full p-2 text-muted hover:bg-black/5"
          aria-label="閉じる"
        >
          <X size={20} />
        </button>

        <div className="flex h-40 items-end justify-center rounded-xl bg-gradient-to-b from-stone-50 to-stone-100 pb-3">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.imageUrl} alt={item.name} className="max-h-full object-contain" />
          ) : (
            <span className="text-8xl leading-none" aria-hidden>
              {item.emoji ?? "📦"}
            </span>
          )}
        </div>

        <p className="mt-4 text-xs text-muted">{item.category}</p>
        <h3 id="item-modal-title" className="mt-1 text-xl font-bold">
          {item.name}
        </h3>
        {item.tags.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {item.tags.map((t) => (
              <li key={t} className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs text-muted">
                #{t}
              </li>
            ))}
          </ul>
        ) : null}

        <h4 className="mt-5 text-sm font-bold">お気に入りポイント・使用感</h4>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{item.review}</p>

        {item.affiliate ? (
          <div className="mt-6 space-y-2">
            <BuyButton link={item.affiliate} />
            <p className="text-center text-[11px] leading-4 text-muted">
              <span className="mr-1 rounded bg-stone-200 px-1 py-px font-bold">PR</span>
              広告リンクです。価格・在庫はリンク先の販売ページでご確認ください。
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
