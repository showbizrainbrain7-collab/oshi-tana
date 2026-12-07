"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Me = { email: string; username: string | null; isAdmin?: boolean } | null;

/** ヘッダー右側：ログイン状態で表示を切り替える */
export default function HeaderNav() {
  const [me, setMe] = useState<Me | undefined>(undefined); // undefined = 確認中

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => alive && setMe(j.user ?? null))
      .catch(() => alive && setMe(null));
    return () => {
      alive = false;
    };
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    // 画面に残った本人のデータごと消すため、あえてページを読み込み直す
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  if (me === undefined) return <nav className="h-5 w-24" aria-hidden />;

  if (!me) {
    return (
      <nav className="flex items-center gap-3 text-sm">
        <Link href="/login" className="text-muted hover:text-foreground">ログイン</Link>
        <Link href="/signup" className="rounded-full bg-foreground px-4 py-1.5 font-bold text-background hover:opacity-90">
          新規登録
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-3 text-sm sm:gap-4">
      {me.username ? (
        <Link href={`/${me.username}`} className="hidden text-muted hover:text-foreground sm:inline">
          公開ページ
        </Link>
      ) : null}
      {me.isAdmin ? (
        <Link href="/admin" className="text-muted hover:text-foreground">管理</Link>
      ) : null}
      <Link href="/editor" className="font-bold hover:opacity-80">マイ棚</Link>
      <button type="button" onClick={logout} className="text-muted hover:text-foreground" title={me.email}>
        ログアウト
      </button>
    </nav>
  );
}
