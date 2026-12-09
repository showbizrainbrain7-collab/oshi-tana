"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Link2, Loader2, Lock, Pencil, Plus, Send, Trash2, X } from "lucide-react";
import type { Item, PublicItem, Shelf, ThemeId } from "@/lib/types";
import { toPublicShelf } from "@/lib/public";
import { affiliateLock, countReviewChars, isAffiliateActive, MIN_ITEMS_FOR_AFFILIATE, MIN_REVIEW_CHARS } from "@/lib/rules";
import ShelfView from "@/components/ShelfView";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import ItemEditorModal from "./ItemEditorModal";
import { ItemShareButtons } from "@/components/ItemModal";
import AccountSettings from "./AccountSettings";

type Editing = { item: Item | null; file?: File } | null;
/** 投稿画面を開いているアイテム。justAdded = いま棚に追加したばかり */
type Sharing = { id: string; justAdded?: boolean } | null;

async function fetchShelf(): Promise<Shelf> {
  const res = await fetch("/api/shelf", { cache: "no-store" });
  if (res.status === 401) {
    // ログインしていなければログイン画面へ（ログイン後はここに戻ってくる）
    window.location.replace("/login?next=/editor");
    return new Promise<Shelf>(() => {}); // 移動するまで読み込み中のまま
  }
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "読み込みに失敗しました");
  return json;
}

export default function EditorApp() {
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [sharing, setSharing] = useState<Sharing>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    fetchShelf().then(setShelf, (e: Error) => setLoadError(e.message));
  }, []);

  useEffect(() => {
    let alive = true;
    fetchShelf().then(
      (s) => alive && setShelf(s),
      (e: Error) => alive && setLoadError(e.message),
    );
    return () => {
      alive = false;
    };
  }, []);

  if (loadError) return <p className="p-8 text-center text-sm text-red-700">{loadError}</p>;
  if (!shelf) {
    return (
      <div className="flex justify-center p-16 text-muted">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  const count = shelf.items.length;
  const unlocked = count >= MIN_ITEMS_FOR_AFFILIATE;

  async function onDelete(item: Item) {
    if (!window.confirm(`「${item.name}」を棚から削除しますか？（元に戻せません）`)) return;
    const res = await fetch(`/api/items/${item.id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      window.alert(json.error ?? "削除に失敗しました");
    }
    load();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">マイ棚エディタ</h1>
          <p className="mt-1 text-sm text-muted">アイテムを追加・編集すると、下の棚にすぐ反映されます。</p>
          <a href={`/${shelf.username}`} target="_blank" rel="noopener" className="mt-1 inline-block text-sm font-bold underline">
            公開ページを見る（/{shelf.username}）→
          </a>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* スマホではそのままカメラが開く。撮った写真は切り抜いて棚に追加し、続けて投稿できる */}
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="flex items-center gap-1.5 rounded-full bg-foreground px-5 py-2.5 text-sm font-bold text-background hover:opacity-90"
          >
            <Camera size={16} /> 撮影して追加
          </button>
          <button
            type="button"
            onClick={() => setEditing({ item: null })}
            className="flex items-center gap-1 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-bold hover:border-foreground/40"
          >
            <Plus size={16} /> 写真を選んで追加
          </button>
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) setEditing({ item: null, file });
            }}
          />
        </div>
      </div>

      {shelf.hidden ? (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-900" role="alert">
          <p className="font-bold">この棚は運営により非公開になっています</p>
          <p>理由：{shelf.hiddenReason || "利用規約に関わる内容があったため"}</p>
          <p className="text-xs">公開ページは他の人から見えません。内容を見直したうえで、運営までご連絡ください。</p>
        </div>
      ) : null}

      {/* 進み具合（安全設計①） */}
      <div className={`mb-6 rounded-xl border p-4 text-sm ${unlocked ? "border-emerald-200 bg-emerald-50" : "border-line bg-white"}`}>
        <div className="flex items-center justify-between gap-3">
          <p className="font-bold">
            {unlocked ? "🔓 アフィリエイトリンク機能：開放済み" : "🔒 アフィリエイトリンク機能：ロック中"}
          </p>
          <p className="text-muted">
            {count}/{MIN_ITEMS_FOR_AFFILIATE}個
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, (count / MIN_ITEMS_FOR_AFFILIATE) * 100)}%` }} />
        </div>
        <p className="mt-2 text-xs leading-5 text-muted">
          {unlocked
            ? `レビューが${MIN_REVIEW_CHARS}文字以上のアイテムに、購入リンクを設定できます。`
            : `あと${MIN_ITEMS_FOR_AFFILIATE - count}個登録すると、レビューが${MIN_REVIEW_CHARS}文字以上のアイテムに購入リンクを設定できるようになります。`}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* 棚のプレビュー（公開用のデータで表示） */}
        <section aria-label="棚のプレビュー" className="order-2 lg:order-1">
          <ShelfView
            theme={shelf.theme}
            title={shelf.displayName}
            subtitle={shelf.bio}
            items={toPublicShelf(shelf).items}
            onSelect={(pi) => setEditing({ item: shelf.items.find((it) => it.id === pi.id) ?? null })}
          />
          <p className="mt-2 text-center text-xs text-muted">棚のアイテムをタップしても編集できます</p>
        </section>

        <div className="order-1 space-y-6 lg:order-2">
          <ProfileForm shelf={shelf} onSaved={setShelf} />

          <section>
            <h2 className="mb-1 text-sm font-bold">マイコレクション（{count}個）</h2>
            <p className="mb-2 text-xs text-muted">
              <Send size={11} className="inline" /> を押すと、背景と展示台を選んで何回でも投稿できます
            </p>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
              {shelf.items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  count={count}
                  onShare={() => setSharing({ id: item.id })}
                  onEdit={() => setEditing({ item })}
                  onDelete={() => onDelete(item)}
                />
              ))}
              {count === 0 ? <li className="p-6 text-center text-sm text-muted">まだアイテムがありません</li> : null}
            </ul>
          </section>
        </div>
      </div>

      <AccountSettings />

      {editing ? (
        <ItemEditorModal
          key={editing.item?.id ?? "new"}
          item={editing.item}
          savedItemCount={count}
          initialFile={editing.file}
          onClose={() => setEditing(null)}
          onSaved={(id) => {
            const isNew = !editing.item;
            setEditing(null);
            load();
            // 新しく追加したアイテムは、そのまま投稿画面を開く
            if (isNew && id) setSharing({ id, justAdded: true });
          }}
        />
      ) : null}

      {sharing ? (
        <ShareModal
          shelf={shelf}
          item={toPublicShelf(shelf).items.find((it) => it.id === sharing.id) ?? null}
          justAdded={Boolean(sharing.justAdded)}
          onClose={() => setSharing(null)}
        />
      ) : null}
    </div>
  );
}

/** 自分のアイテムを投稿する画面（背景と展示台を選んで、画像保存または X に投稿） */
function ShareModal({
  shelf,
  item,
  justAdded,
  onClose,
}: {
  shelf: Shelf;
  item: PublicItem | null;
  justAdded: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="アイテムを投稿"
        className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-full p-2 text-muted hover:bg-black/5" aria-label="閉じる">
          <X size={20} />
        </button>
        {justAdded ? <p className="pr-10 text-sm font-bold text-emerald-700">✓ コレクションに追加しました</p> : null}
        {item ? (
          <>
            <h2 className="mt-1 pr-10 text-lg font-bold">{item.name}</h2>
            {shelf.hidden ? (
              <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-800">棚が非公開のため、投稿したリンクは他の人から見られません。</p>
            ) : null}
            <ItemShareButtons
              item={item}
              share={{ username: shelf.username, displayName: shelf.displayName, theme: shelf.theme }}
            />
            {justAdded ? (
              <button type="button" onClick={onClose} className="mt-3 w-full rounded-full py-2 text-sm text-muted hover:bg-stone-100">
                あとで投稿する
              </button>
            ) : null}
          </>
        ) : (
          <div className="flex justify-center p-10 text-muted">
            <Loader2 className="animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}

function ItemRow({
  item,
  count,
  onShare,
  onEdit,
  onDelete,
}: {
  item: Item;
  count: number;
  onShare: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const chars = countReviewChars(item.review);
  const active = isAffiliateActive(count, item.review, item.affiliate);
  const lock = affiliateLock(count, item.review);
  return (
    <li className="flex items-center gap-3 p-3">
      <div className="checkerboard flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt="" className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-2xl" aria-hidden>{item.emoji ?? "📦"}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">{item.name}</p>
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-[11px] text-muted">
          <span className={chars >= MIN_REVIEW_CHARS ? "text-emerald-700" : ""}>レビュー {chars}字</span>
          {item.priceMemo != null ? (
            <span className="flex items-center gap-0.5"><Lock size={9} />{item.priceMemo.toLocaleString("ja-JP")}円</span>
          ) : null}
          {active ? (
            <span className="flex items-center gap-0.5 text-emerald-700"><Link2 size={10} />リンクあり</span>
          ) : !lock.locked ? (
            <span>リンク設定可</span>
          ) : null}
        </p>
      </div>
      <button
        type="button"
        onClick={onShare}
        className="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-bold hover:bg-stone-200"
        aria-label={`${item.name}を投稿`}
      >
        <Send size={13} /> 投稿
      </button>
      <button type="button" onClick={onEdit} className="rounded-full p-2 text-muted hover:bg-stone-100" aria-label={`${item.name}を編集`}>
        <Pencil size={16} />
      </button>
      <button type="button" onClick={onDelete} className="rounded-full p-2 text-muted hover:bg-red-50 hover:text-red-600" aria-label={`${item.name}を削除`}>
        <Trash2 size={16} />
      </button>
    </li>
  );
}

function ProfileForm({ shelf, onSaved }: { shelf: Shelf; onSaved: (s: Shelf) => void }) {
  const [username, setUsername] = useState(shelf.username);
  const [displayName, setDisplayName] = useState(shelf.displayName);
  const [bio, setBio] = useState(shelf.bio);
  const [theme, setTheme] = useState<ThemeId>(shelf.theme);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(next: Partial<{ theme: ThemeId }> = {}) {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/shelf", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, displayName, bio, theme, ...next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "保存に失敗しました");
      onSaved(json);
      setUsername(json.username);
      setMsg({ ok: true, text: "保存しました" });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  const fieldCls = "w-full rounded-lg border border-line bg-white px-3 py-2 text-base outline-none focus:border-foreground/60 sm:text-sm";

  return (
    <section className="rounded-xl border border-line bg-white p-4">
      <h2 className="mb-3 text-sm font-bold">棚の設定</h2>
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs font-bold">公開URL（ユーザー名）</span>
          <div className="flex items-center rounded-lg border border-line focus-within:border-foreground/60">
            <span className="pl-3 text-sm text-muted">/</span>
            <input className="w-full rounded-lg bg-transparent px-1 py-2 text-base outline-none sm:text-sm" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={30} autoCapitalize="off" spellCheck={false} />
          </div>
          <span className="mt-1 block text-[11px] text-muted">半角の英小文字・数字・_・- で3〜30文字</span>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold">棚の名前</span>
          <input className={fieldCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold">ひとこと</span>
          <input className={fieldCls} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={120} />
        </label>
        <div>
          <span className="mb-1 block text-xs font-bold">テーマ</span>
          <ThemeSwitcher
            value={theme}
            onChange={(t) => {
              setTheme(t);
              save({ theme: t }); // テーマは押したらすぐ保存して棚に反映
            }}
          />
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => save()} disabled={saving} className="rounded-full bg-foreground px-5 py-2 text-sm font-bold text-background disabled:opacity-50">
            設定を保存
          </button>
          {msg ? <span className={`text-xs ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</span> : null}
        </div>
      </div>
    </section>
  );
}
