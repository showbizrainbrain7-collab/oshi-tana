"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

/** ログイン後の移動先。自サイト内のパスだけを許す（外部サイトへ飛ばされないように） */
function safeNext(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/editor";
}

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [agree, setAgree] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") === "link" ? "リンクが無効か、有効期限が切れています。もう一度お試しください" : null,
  );
  const [sentTo, setSentTo] = useState<string | null>(null);
  const isSignup = mode === "signup";

  if (sentTo) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <p className="text-5xl" aria-hidden>📮</p>
        <h1 className="mt-4 text-xl font-bold">確認メールを送りました</h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          <span className="font-bold text-foreground">{sentTo}</span> に届いたメールのリンクを押すと、登録が完了してマイ棚を作れます。
          メールが届かない場合は、迷惑メールフォルダも確認してください。
        </p>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (isSignup && !agree) return setError("利用規約とプライバシーポリシーへの同意が必要です");
    setSending(true);
    try {
      const res = await fetch(isSignup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isSignup ? { email, password, username, agree } : { email, password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "うまくいきませんでした");
      if (json.needsConfirmation) {
        // 確認メールのリンクを押すまでログインできない
        setSentTo(email);
        setSending(false);
        return;
      }
      // ヘッダーの表示も切り替えるため、ページごと読み込み直す
      window.location.assign(next);
    } catch (e) {
      setError((e as Error).message);
      setSending(false);
    }
  }

  const field = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base outline-none focus:border-foreground/60 sm:text-sm";

  return (
    <div className="mx-auto max-w-sm px-4 py-10 sm:py-16">
      <h1 className="text-center text-2xl font-bold">{isSignup ? "新規登録" : "ログイン"}</h1>
      <p className="mt-2 text-center text-sm text-muted">
        {isSignup ? "無料であなたの棚をつくれます" : "マイ棚の編集にはログインが必要です"}
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <label className="block">
          <span className="mb-1 block text-sm font-bold">メールアドレス</span>
          <input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={200} />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-bold">パスワード</span>
          <div className="relative">
            <input
              className={`${field} pr-10`}
              type={showPw ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={isSignup ? 8 : undefined}
              maxLength={200}
            />
            <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute inset-y-0 right-0 px-3 text-muted" aria-label={showPw ? "パスワードを隠す" : "パスワードを表示"}>
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {isSignup ? (
            <span className="mt-1 block text-xs text-muted">8文字以上</span>
          ) : (
            <Link href="/forgot" className="mt-1 inline-block text-xs text-muted underline hover:text-foreground">
              パスワードを忘れた方
            </Link>
          )}
        </label>

        {isSignup ? (
          <>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">ユーザー名（公開URLになります）</span>
              <div className="flex items-center rounded-lg border border-line focus-within:border-foreground/60">
                <span className="pl-3 text-sm text-muted">/</span>
                <input
                  className="w-full rounded-lg bg-transparent px-1 py-2.5 text-base outline-none sm:text-sm"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  required
                  pattern="[a-z0-9_\-]{3,30}"
                  maxLength={30}
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </div>
              <span className="mt-1 block text-xs text-muted">半角の英小文字・数字・_・- で3〜30文字。あとから変えられます</span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 size-4 accent-foreground" />
              <span>
                <Link href="/terms" target="_blank" className="underline">利用規約</Link>と
                <Link href="/privacy" target="_blank" className="underline">プライバシーポリシー</Link>に同意します
              </span>
            </label>
          </>
        ) : null}

        {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p> : null}

        <button type="submit" disabled={sending} className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground py-3 text-sm font-bold text-background disabled:opacity-50">
          {sending ? <Loader2 size={16} className="animate-spin" /> : null}
          {isSignup ? "登録して棚をつくる" : "ログイン"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {isSignup ? (
          <>すでに登録済みの方は <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-bold text-foreground underline">ログイン</Link></>
        ) : (
          <>はじめての方は <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-bold text-foreground underline">新規登録</Link></>
        )}
      </p>
    </div>
  );
}
