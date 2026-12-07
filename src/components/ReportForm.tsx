"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { REPORT_REASONS } from "@/lib/report-reasons";

export default function ReportForm() {
  const params = useSearchParams();
  const [target, setTarget] = useState(params.get("u") ? `/${params.get("u")}` : "");
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // ボット対策のおとり欄
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, reason, detail, email, website }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "送信に失敗しました");
      setState("done");
    } catch (e) {
      setError((e as Error).message);
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center text-sm leading-7">
        <p className="text-base font-bold">報告を受け付けました</p>
        <p className="mt-1">ご協力ありがとうございます。内容を確認のうえ対応いたします。</p>
      </div>
    );
  }

  const field = "w-full rounded-lg border border-line bg-white px-3 py-2 text-base outline-none focus:border-foreground/60 sm:text-sm";

  return (
    <form onSubmit={onSubmit} className="not-prose space-y-5">
      <label className="block">
        <span className="mb-1 block text-sm font-bold">報告する棚のURLまたはユーザー名 <span className="text-red-600">*</span></span>
        <input className={field} value={target} onChange={(e) => setTarget(e.target.value)} required maxLength={200} placeholder="例：/demo" />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-bold">理由 <span className="text-red-600">*</span></legend>
        <div className="space-y-2">
          {REPORT_REASONS.map((r) => (
            <label key={r.id} className="flex items-start gap-2 text-sm">
              <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} required className="mt-1 accent-foreground" />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">詳しい内容</span>
        <textarea className={`${field} min-h-32`} value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={2000} placeholder="どのアイテムの、どの部分が問題かを書いてください" />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">メールアドレス（任意）</span>
        <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} />
        <span className="mt-1 block text-xs text-muted">確認のためにご連絡する場合があります。報告の対応以外には使いません。</span>
      </label>

      {/* 人には見えないおとり欄 */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p> : null}

      <button type="submit" disabled={state === "sending"} className="flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-bold text-background disabled:opacity-50">
        {state === "sending" ? <Loader2 size={16} className="animate-spin" /> : null}
        報告を送信する
      </button>
    </form>
  );
}
