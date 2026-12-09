"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import type { PublicItem, ThemeId } from "@/lib/types";
import { saveNodeAsImage, xPostUrl } from "@/lib/share-image";
import BuyButton from "./BuyButton";
import ItemStage from "./ItemStage";
import { BACKDROPS, NO_STAND, STAND_PIECES, comboQuery, parseCombo } from "@/lib/compose";

/** 公開ページから開いたときだけ渡す。アイテム1個のシェア（画像保存・X に投稿）を出す */
export type ItemShare = { username: string; displayName: string; theme: ThemeId };

/**
 * アイテム詳細モーダル。
 * 価格は一切表示しない（PublicItem には価格の項目自体が無い）。
 * 有効なリンクがあるときだけ「最新価格を見る」ボタンを出す（安全設計③）。
 */
export default function ItemModal({
  item,
  onClose,
  share,
}: {
  item: PublicItem | null;
  onClose: () => void;
  share?: ItemShare;
}) {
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

        {share ? <ItemShareButtons key={item.id} item={item} share={share} /> : null}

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

/**
 * アイテム1個のシェア。背景と展示台を選んで、X に載せやすい縦 4:5（1080×1350）の画像を作る。
 * 「棚のテーマ」を選ぶと、棚と同じ台・ニッチに飾る。
 */
export function ItemShareButtons({ item, share }: { item: PublicItem; share: ItemShare }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // null = 棚のテーマのまま
  const [bg, setBg] = useState<string | null>(null);
  // 展示台。棚が台座のテーマならその台座から始める
  const [st, setSt] = useState<string>(
    STAND_PIECES.some((s) => s.id === share.theme) ? share.theme : STAND_PIECES[0].id,
  );
  const combo = bg ? parseCombo(bg, st) : null;

  async function saveImage() {
    setError(null);
    setCapturing(true);
    try {
      // 画面の外にカードを描いてから撮る
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await saveNodeAsImage(cardRef.current!, {
        fileName: `oshi-tana-${share.username}-${item.id.slice(0, 8)}.png`,
        title: item.name,
      });
    } catch (e) {
      console.error(e);
      setError("画像の保存に失敗しました。もう一度お試しください。");
    } finally {
      setCapturing(false);
    }
  }

  function postToX() {
    // 選んだ組み合わせを URL に入れると、X のカード画像も同じ組み合わせになる
    const url = `${window.location.origin}/${encodeURIComponent(share.username)}/i/${item.id}${comboQuery(combo)}`;
    const text = `${item.name}\n${share.displayName}の推し棚より${item.affiliate ? " #PR" : ""}`;
    window.open(xPostUrl(text, url), "_blank", "noopener,noreferrer");
  }

  const stage = (
    <ItemStage item={item} theme={share.theme} username={share.username} pr={Boolean(item.affiliate)} combo={combo} />
  );

  return (
    <section className="mt-6 rounded-2xl border border-line bg-stone-50 p-4">
      <h4 className="text-sm font-bold">このアイテムだけをシェア</h4>

      <div className="mx-auto mt-3 w-52">{stage}</div>

      <p className="mt-4 text-xs font-bold text-muted">背景</p>
      <div className="-mx-1 mt-1.5 flex gap-1.5 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="背景">
        <button
          type="button"
          role="radio"
          aria-checked={bg === null}
          onClick={() => setBg(null)}
          className={`flex h-[60px] w-12 shrink-0 items-center justify-center rounded-md border-2 bg-white text-[10px] font-bold leading-3 ${
            bg === null ? "border-foreground" : "border-transparent"
          }`}
        >
          棚の
          <br />
          テーマ
        </button>
        {BACKDROPS.map((b) => (
          <button
            key={b.id}
            type="button"
            role="radio"
            aria-checked={bg === b.id}
            aria-label={b.label}
            title={b.label}
            onClick={() => setBg(b.id)}
            className={`h-[60px] w-12 shrink-0 rounded-md border-2 bg-cover bg-center ${
              bg === b.id ? "border-foreground" : "border-transparent"
            }`}
            style={{ backgroundImage: `url(${b.src})` }}
          />
        ))}
      </div>

      <p className={`mt-3 text-xs font-bold ${bg ? "text-muted" : "text-muted/50"}`}>
        展示台{bg ? "" : "（背景を選ぶと変えられます）"}
      </p>
      <div className="-mx-1 mt-1.5 flex gap-1.5 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="展示台">
        {[...STAND_PIECES, null].map((s) => {
          const id = s?.id ?? NO_STAND;
          const active = st === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={s?.label ?? "展示台なし"}
              title={s?.label ?? "展示台なし"}
              disabled={!bg}
              onClick={() => setSt(id)}
              className={`flex h-14 w-14 shrink-0 items-end justify-center rounded-md border-2 bg-white bg-contain bg-bottom bg-no-repeat text-[10px] font-bold text-muted disabled:opacity-40 ${
                active && bg ? "border-foreground" : "border-transparent"
              }`}
              style={s ? { backgroundImage: `url(${s.src})` } : undefined}
            >
              {s ? null : <span className="mb-4">なし</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={saveImage}
          disabled={capturing}
          className="flex items-center justify-center gap-1.5 rounded-full border border-line bg-white px-3 py-2.5 text-sm font-bold hover:border-foreground/40 disabled:opacity-60"
        >
          {capturing ? <Loader2 size={15} className="animate-spin" /> : <span aria-hidden>📸</span>}
          画像を保存
        </button>
        <button
          type="button"
          onClick={postToX}
          className="flex items-center justify-center gap-1.5 rounded-full bg-black px-3 py-2.5 text-sm font-bold text-white hover:opacity-85"
        >
          <span aria-hidden className="font-black">𝕏</span>
          でポスト
        </button>
      </div>
      {error ? <p className="mt-2 text-center text-xs text-red-600">{error}</p> : null}
      <p className="mt-2 text-center text-[11px] leading-4 text-muted">
        X のリンクのカードも、選んだ背景と展示台で表示されます
      </p>
      {capturing ? (
        // 撮影用のカード（幅 540px → 2倍で 1080×1350）。画面の外に置く
        <div aria-hidden className="pointer-events-none fixed left-[-10000px] top-0">
          <div ref={cardRef} style={{ width: 540 }}>
            {stage}
          </div>
        </div>
      ) : null}
    </section>
  );
}
