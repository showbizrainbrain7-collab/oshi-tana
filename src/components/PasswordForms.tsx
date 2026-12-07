"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

const field = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base outline-none focus:border-foreground/60 sm:text-sm";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "うまくいきませんでした");
}

/** パスワードを忘れた人：再設定メールを送る */
export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (state === "sent") {
    return (
      <div className="text-center text-sm leading-7">
        <p className="text-5xl" aria-hidden>📮</p>
        <p className="mt-3">
          <span className="font-bold">{email}</span> が登録されていれば、パスワード再設定のメールを送りました。
          メールのリンクから新しいパスワードを設定してください。
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setState("sending");
        try {
          await post("/api/auth/forgot", { email });
          setState("sent");
        } catch (err) {
          setError((err as Error).message);
          setState("idle");
        }
      }}
      className="space-y-4 rounded-2xl border border-line bg-white p-5 sm:p-6"
    >
      <label className="block">
        <span className="mb-1 block text-sm font-bold">登録したメールアドレス</span>
        <input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={200} />
      </label>
      {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p> : null}
      <button type="submit" disabled={state === "sending"} className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground py-3 text-sm font-bold text-background disabled:opacity-50">
        {state === "sending" ? <Loader2 size={16} className="animate-spin" /> : null}
        再設定メールを送る
      </button>
      <p className="text-center text-sm"><Link href="/login" className="text-muted underline">ログインに戻る</Link></p>
    </form>
  );
}

/** 新しいパスワードを決める（再設定リンクから来た人・エディタの設定から） */
export function NewPasswordForm({ onDone }: { onDone?: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  if (state === "done" && !onDone) {
    return (
      <div className="text-center text-sm leading-7">
        <p className="font-bold">パスワードを変更しました</p>
        <Link href="/editor" className="mt-4 inline-block rounded-full bg-foreground px-6 py-2.5 text-sm font-bold text-background">マイ棚へ</Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        if (password !== confirm) return setError("確認用のパスワードが一致しません");
        setState("sending");
        try {
          await post("/api/auth/password", { password });
          setState("done");
          setPassword("");
          setConfirm("");
          onDone?.();
        } catch (err) {
          setError((err as Error).message);
          setState("idle");
        }
      }}
      className="space-y-3"
    >
      <label className="block">
        <span className="mb-1 block text-sm font-bold">新しいパスワード（8文字以上）</span>
        <input className={field} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={72} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-bold">もう一度入力</span>
        <input className={field} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} maxLength={72} />
      </label>
      {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p> : null}
      {state === "done" && onDone ? <p className="text-sm text-emerald-700">パスワードを変更しました</p> : null}
      <button type="submit" disabled={state === "sending"} className="flex items-center justify-center gap-2 rounded-full bg-foreground px-6 py-2.5 text-sm font-bold text-background disabled:opacity-50">
        {state === "sending" ? <Loader2 size={16} className="animate-spin" /> : null}
        パスワードを変更
      </button>
    </form>
  );
}
