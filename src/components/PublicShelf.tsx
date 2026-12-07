"use client";

import { useCallback, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import ShelfView from "./ShelfView";
import ItemModal from "./ItemModal";
import type { PublicItem, PublicShelf as PublicShelfData } from "@/lib/types";

/** 公開ページの棚（詳細モーダル＋SNSシェア画像の保存） */
export default function PublicShelf({ shelf, hasPr }: { shelf: PublicShelfData; hasPr: boolean }) {
  const [selected, setSelected] = useState<PublicItem | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const captureRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setSelected(null), []);

  async function saveImage() {
    setError(null);
    setCapturing(true);
    try {
      // 透かしを描画してから撮る
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const { toBlob } = await import("html-to-image");
      const node = captureRef.current!;
      const blob = await toBlob(node, {
        pixelRatio: 2,
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        cacheBust: false,
      });
      if (!blob) throw new Error("画像を作れませんでした");
      const fileName = `oshi-tana-${shelf.username}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      // スマホは共有シート（写真に保存・SNSに直接投稿）、PC はダウンロード
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      if (isTouch && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: shelf.displayName });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return; // 利用者が閉じた
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      console.error(e);
      setError("画像の保存に失敗しました。もう一度お試しください。");
    } finally {
      setCapturing(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div ref={captureRef} className="relative">
        <ShelfView
          theme={shelf.theme}
          title={shelf.displayName}
          subtitle={shelf.bio}
          items={shelf.items}
          onSelect={setSelected}
        />
        {capturing ? (
          // 画像にだけ入る透かし（ユーザー名）と PR 表記
          <>
            <div className="pointer-events-none absolute bottom-3 right-4 z-10 rounded-full bg-black/45 px-3 py-1 text-xs font-bold tracking-wide text-white">
              @{shelf.username} ・ 推し棚
            </div>
            {hasPr ? (
              <div className="pointer-events-none absolute left-4 top-3 z-10 rounded bg-amber-100/90 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                PR
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={saveImage}
          disabled={capturing}
          className="flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-bold text-background hover:opacity-90 disabled:opacity-60"
        >
          {capturing ? <Loader2 size={16} className="animate-spin" /> : <span aria-hidden>📸</span>}
          SNSシェア用画像を保存
        </button>
        {error ? <p className="text-xs text-red-600">{error}</p> : null}
        <p className="text-xs text-muted">アイテムをタップするとレビューが読めます</p>
      </div>

      <ItemModal item={selected} onClose={close} />
    </div>
  );
}
