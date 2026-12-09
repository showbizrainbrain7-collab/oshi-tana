"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Lock, PenLine, X } from "lucide-react";
import type { Item, LinkType } from "@/lib/types";
import {
  affiliateLock,
  countReviewChars,
  isValidHttpUrl,
  LINK_TYPES,
  MAX_REVIEW_CHARS,
  MIN_ITEMS_FOR_AFFILIATE,
  MIN_REVIEW_CHARS,
} from "@/lib/rules";
import { removeBackgroundInBrowser, resizeImage, type BgProgress } from "@/lib/image-client";

const CATEGORY_PRESETS = ["推し活グッズ", "ガジェット", "本", "スニーカー", "コスメ", "ファッション", "暮らし", "ゲーム"];

type Props = {
  /** 編集するアイテム。null なら新規追加 */
  item: Item | null;
  /** 保存済みのアイテム数（ロック判定用） */
  savedItemCount: number;
  /** 「撮影して追加」で撮った写真。開いたらすぐ切り抜きを始める */
  initialFile?: File;
  onClose: () => void;
  /** 保存できたら、保存したアイテムの ID を渡す */
  onSaved: (id: string) => void;
};

export default function ItemEditorModal({ item, savedItemCount, initialFile, onClose, onSaved }: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [tagsText, setTagsText] = useState(item?.tags.join(" ") ?? "");
  const [priceMemo, setPriceMemo] = useState(item?.priceMemo != null ? String(item.priceMemo) : "");
  const [review, setReview] = useState(item?.review ?? "");
  const [linkType, setLinkType] = useState<LinkType>(item?.affiliate?.type ?? "amazon");
  const [linkUrl, setLinkUrl] = useState(item?.affiliate?.url ?? "");

  // 画像：original = 選んだ写真（縮小済み）、processed = 送信する画像
  const [original, setOriginal] = useState<Blob | null>(null);
  const [processed, setProcessed] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(item?.imageUrl ?? null);
  const [removeImage, setRemoveImage] = useState(false);
  const [cutout, setCutout] = useState(true);
  const [bg, setBg] = useState<BgProgress | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const jobRef = useRef(0);

  // プレビュー用の一時 URL（使い終わったら片付ける）
  const blobUrlRef = useRef<string | null>(null);
  function setProcessedImage(blob: Blob | null) {
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    blobUrlRef.current = blob ? URL.createObjectURL(blob) : null;
    setProcessed(blob);
    setPreviewUrl(blobUrlRef.current);
  }
  useEffect(() => () => {
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  // 「撮影して追加」から開いたときは、撮った写真をすぐ読み込む（最初の1回だけ）
  const initialRef = useRef(initialFile);
  useEffect(() => {
    const f = initialRef.current;
    initialRef.current = undefined;
    if (f) void onPickFile(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function processImage(src: Blob, doCutout: boolean) {
    const job = ++jobRef.current;
    setImageError(null);
    if (!doCutout) {
      setBg(null);
      setProcessedImage(src);
      return;
    }
    setBg({ phase: "download", percent: 0 });
    try {
      const out = await removeBackgroundInBrowser(src, (p) => job === jobRef.current && setBg(p));
      if (job !== jobRef.current) return; // 途中で別の写真が選ばれた
      setProcessedImage(out);
    } catch (e) {
      console.error(e);
      if (job !== jobRef.current) return;
      setImageError("背景の切り抜きに失敗しました。元の写真のまま使います。");
      setProcessedImage(src);
    } finally {
      if (job === jobRef.current) setBg(null);
    }
  }

  async function onPickFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageError("画像ファイルを選んでください");
      return;
    }
    try {
      const resized = await resizeImage(file);
      setOriginal(resized);
      setRemoveImage(false);
      await processImage(resized, cutout);
    } catch {
      setImageError("この画像は読み込めませんでした（HEIC の場合は JPEG で保存し直してください）");
    }
  }

  function onToggleCutout(v: boolean) {
    setCutout(v);
    if (original) processImage(original, v);
  }

  // ---- ロック判定（安全設計①②） ----
  const reviewChars = countReviewChars(review);
  const lock = affiliateLock(savedItemCount, review);
  const hadLink = Boolean(item?.affiliate?.url);
  const linkError = !lock.locked && linkUrl.trim() && !isValidHttpUrl(linkUrl.trim())
    ? "https:// から始まる URL を入力してください"
    : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (bg) return;
    setError(null);
    if (!name.trim()) return setError("アイテム名を入力してください");
    if (linkError) return setError(linkError);

    const data = {
      name,
      category,
      tags: tagsText.split(/[\s,、#]+/).filter(Boolean),
      priceMemo: priceMemo === "" ? null : Number(priceMemo),
      review,
      // ロック中はリンクを送らない（保存するとリンクは外れる）
      affiliate: !lock.locked && linkUrl.trim() ? { type: linkType, url: linkUrl.trim() } : null,
    };
    const form = new FormData();
    form.set("data", JSON.stringify(data));
    if (processed) form.set("image", processed, "item.webp");
    else if (removeImage) form.set("removeImage", "1");

    setSaving(true);
    try {
      const res = await fetch(item ? `/api/items/${item.id}` : "/api/items", {
        method: item ? "PUT" : "POST",
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "保存に失敗しました");
      onSaved(json.id ?? item?.id ?? "");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const fieldCls =
    "w-full rounded-lg border border-line bg-white px-3 py-2 text-base outline-none focus:border-foreground/60 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-muted sm:text-sm";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <form
        onSubmit={onSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-editor-title"
        className="relative flex max-h-[95dvh] w-full max-w-lg flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 id="item-editor-title" className="text-base font-bold">
            {item ? "アイテムを編集" : "アイテムを追加"}
          </h2>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-full p-2 text-muted hover:bg-black/5" aria-label="閉じる">
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* ---------- 画像 ---------- */}
          <section>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); onPickFile(e.dataTransfer.files[0]); }}
              onClick={() => !bg && fileRef.current?.click()}
              className={`checkerboard relative flex h-52 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-colors ${
                dragging ? "border-accent bg-orange-50" : "border-line"
              }`}
            >
              {previewUrl && !removeImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="選んだ画像" className="max-h-full max-w-full object-contain p-2" />
              ) : item?.emoji && !removeImage ? (
                <span className="text-8xl" aria-hidden>{item.emoji}</span>
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted">
                  <ImagePlus size={32} />
                  <p className="text-sm">写真をドラッグ＆ドロップ</p>
                  <p className="text-xs">またはタップして選ぶ</p>
                </div>
              )}
              {bg ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 text-sm">
                  <Loader2 className="animate-spin" size={24} />
                  <p>
                    {bg.phase === "download"
                      ? `切り抜き用のAIを準備中… ${bg.percent}%`
                      : "背景を切り抜いています…"}
                  </p>
                  {bg.phase === "download" ? (
                    <p className="text-xs text-muted">初回だけ数十MBを読み込みます（2回目からは速くなります）</p>
                  ) : null}
                </div>
              ) : null}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onPickFile(e.target.files?.[0]); e.target.value = ""; }} />
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { onPickFile(e.target.files?.[0]); e.target.value = ""; }} />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={cutout} onChange={(e) => onToggleCutout(e.target.checked)} disabled={Boolean(bg)} className="size-4 accent-foreground" />
                背景を自動切り抜きする
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => cameraRef.current?.click()} disabled={Boolean(bg)} className="flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs hover:bg-stone-50 sm:hidden">
                  <Camera size={14} /> カメラで撮る
                </button>
                {(previewUrl || item?.emoji) && !removeImage ? (
                  <button type="button" onClick={() => { setProcessedImage(null); setOriginal(null); setRemoveImage(true); jobRef.current++; setBg(null); }} disabled={Boolean(bg)} className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:bg-stone-50">
                    画像を外す
                  </button>
                ) : null}
              </div>
            </div>
            <p className="mt-1 text-xs text-muted">切り抜きはこの端末の中だけで行われ、写真が外部のAIに送られることはありません。</p>
            {imageError ? <p className="mt-1 text-xs text-red-600">{imageError}</p> : null}
          </section>

          {/* ---------- 基本情報 ---------- */}
          <section className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-sm font-bold">アイテム名 <span className="text-red-600">*</span></span>
              <input className={fieldCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-sm font-bold">カテゴリ</span>
                <input className={fieldCls} value={category} onChange={(e) => setCategory(e.target.value)} maxLength={30} list="category-presets" />
                <datalist id="category-presets">
                  {CATEGORY_PRESETS.map((c) => <option key={c} value={c} />)}
                </datalist>
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-bold">タグ</span>
                <input className={fieldCls} value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="推し活 限定" />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-sm font-bold">
                購入価格メモ
                <span className="flex items-center gap-0.5 rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-normal text-muted">
                  <Lock size={10} /> 自分だけ・公開されません
                </span>
              </span>
              <div className="flex items-center gap-2">
                <input className={fieldCls} type="number" inputMode="numeric" min={0} value={priceMemo} onChange={(e) => setPriceMemo(e.target.value)} placeholder="例: 3980" />
                <span className="text-sm text-muted">円</span>
              </div>
            </label>
          </section>

          {/* ---------- レビュー ---------- */}
          <section>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">お気に入りポイント・使用感レビュー</span>
              <textarea
                className={`${fieldCls} min-h-36 leading-7`}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                maxLength={MAX_REVIEW_CHARS}
                placeholder="どこが気に入っているか、実際に使ってみてどうだったか、気をつけたい点などを自分の言葉で書いてみましょう。"
              />
            </label>
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-muted">空白・改行は数えません</span>
              <span className={reviewChars >= MIN_REVIEW_CHARS ? "font-bold text-emerald-700" : "text-muted"}>
                {reviewChars} 文字{reviewChars >= MIN_REVIEW_CHARS ? " ✓" : ` / ${MIN_REVIEW_CHARS}`}
              </span>
            </div>
          </section>

          {/* ---------- アフィリエイト（安全設計①②） ---------- */}
          <section className="rounded-xl border border-line p-4">
            <h3 className="text-sm font-bold">アフィリエイト・購入リンク</h3>

            {lock.locked && lock.reason === "items" ? (
              <p className="mt-2 flex gap-2 rounded-lg bg-stone-100 p-3 text-xs leading-6 text-stone-700" role="status">
                <span aria-hidden>🔒</span>
                <span>
                  コンテンツ充実のため、アイテムを{MIN_ITEMS_FOR_AFFILIATE}個以上登録するとアフィリエイトリンク機能が開放されます（現在 {lock.current}/{MIN_ITEMS_FOR_AFFILIATE}個）
                  {!item && lock.current + 1 >= MIN_ITEMS_FOR_AFFILIATE ? (
                    <span className="block text-muted">このアイテムを保存すると{MIN_ITEMS_FOR_AFFILIATE}個になり、次の編集から設定できます。</span>
                  ) : null}
                </span>
              </p>
            ) : null}
            {lock.locked && lock.reason === "review" ? (
              <p className="mt-2 flex gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-6 text-amber-900" role="status">
                <span aria-hidden>✍️</span>
                <span>ASP審査対策のため、{MIN_REVIEW_CHARS}文字以上のレビューを書くとリンクを設定できます（現在 {lock.current}/{MIN_REVIEW_CHARS}文字）</span>
              </p>
            ) : null}
            {lock.locked && hadLink ? (
              <p className="mt-2 text-xs text-red-600">⚠ このまま保存すると、設定済みのリンクは解除されます。</p>
            ) : null}

            <fieldset disabled={lock.locked} className="mt-3 space-y-3 disabled:opacity-50">
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="リンクの種類">
                {LINK_TYPES.map((t) => (
                  <label key={t.id} className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs ${linkType === t.id ? "border-foreground bg-foreground text-background" : "border-line"} ${lock.locked ? "cursor-not-allowed" : ""}`}>
                    <input type="radio" name="linkType" value={t.id} checked={linkType === t.id} onChange={() => setLinkType(t.id)} className="sr-only" />
                    {t.label}
                  </label>
                ))}
              </div>
              <input
                className={fieldCls}
                type="url"
                inputMode="url"
                value={lock.locked ? "" : linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder={lock.locked ? "ロック中" : "https://"}
                aria-label="リンクURL"
              />
              {linkError ? <p className="text-xs text-red-600">{linkError}</p> : null}
              {!lock.locked ? (
                <p className="flex items-start gap-1 text-xs leading-5 text-muted">
                  <PenLine size={12} className="mt-0.5 shrink-0" />
                  公開ページには価格は表示されず、「最新価格を見る」ボタンとして表示されます。リンクを1つでも設定すると、棚の最上部に「PR」表記が自動で付きます。
                </p>
              ) : null}
            </fieldset>
          </section>

          {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p> : null}
        </div>

        <footer className="flex gap-2 border-t border-line px-5 py-3">
          <button type="button" onClick={onClose} disabled={saving} className="flex-1 rounded-full border border-line py-2.5 text-sm hover:bg-stone-50">
            キャンセル
          </button>
          <button type="submit" disabled={saving || Boolean(bg)} className="flex flex-1 items-center justify-center gap-1 rounded-full bg-foreground py-2.5 text-sm font-bold text-background disabled:opacity-50">
            {saving ? <Loader2 size={16} className="animate-spin" /> : null}
            保存する
          </button>
        </footer>
      </form>
    </div>
  );
}
