"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, EyeOff, Eye, Loader2 } from "lucide-react";

type Status = "open" | "resolved" | "rejected";
type Report = {
  id: string;
  target: string;
  reasonLabel: string;
  detail: string;
  email: string | null;
  status: Status;
  adminNote: string;
  createdAt: string;
  handledAt: string | null;
  shelf: { username: string; displayName: string; hidden: boolean; hiddenReason: string; itemCount: number } | null;
};

const STATUS_LABEL: Record<Status, string> = { open: "未対応", resolved: "対応済み", rejected: "対応不要" };
const FILTERS: { id: Status | "all"; label: string }[] = [
  { id: "open", label: "未対応" },
  { id: "resolved", label: "対応済み" },
  { id: "rejected", label: "対応不要" },
  { id: "all", label: "すべて" },
];

const fmt = (iso: string) => new Date(iso).toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" });

async function send(url: string, body: unknown) {
  const res = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "保存に失敗しました");
}

export default function AdminApp() {
  const [filter, setFilter] = useState<Status | "all">("open");
  const [reports, setReports] = useState<Report[] | null>(null);
  const [state, setState] = useState<"ok" | "forbidden" | "error">("ok");

  const load = useCallback((f: Status | "all") => {
    return fetch(`/api/admin/reports?status=${f}`, { cache: "no-store" }).then(async (res) => {
      if (res.status === 404 || res.status === 401) return setState("forbidden");
      if (!res.ok) return setState("error");
      setState("ok");
      setReports((await res.json()).reports);
    }, () => setState("error"));
  }, []);

  useEffect(() => {
    let alive = true;
    fetch(`/api/admin/reports?status=${filter}`, { cache: "no-store" }).then(async (res) => {
      if (!alive) return;
      if (res.status === 404 || res.status === 401) return setState("forbidden");
      if (!res.ok) return setState("error");
      const json = await res.json();
      if (alive) {
        setState("ok");
        setReports(json.reports);
      }
    }, () => alive && setState("error"));
    return () => {
      alive = false;
    };
  }, [filter]);

  if (state === "forbidden") {
    return (
      <div className="p-16 text-center">
        <p className="text-lg font-bold">ページが見つかりません</p>
      </div>
    );
  }
  if (state === "error") return <p className="p-8 text-center text-sm text-red-700">読み込みに失敗しました</p>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <h1 className="text-xl font-bold sm:text-2xl">通報の管理</h1>
      <p className="mt-1 text-sm text-muted">届いた通報を確認し、必要なら棚を非公開にします。非公開にした棚は公開ページが「見つかりません」になり、持ち主のエディタには理由が表示されます。</p>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => {
              setReports(null);
              setFilter(f.id);
            }}
            className={`rounded-full border px-4 py-1.5 text-sm ${filter === f.id ? "border-foreground bg-foreground font-bold text-background" : "border-line bg-white"}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!reports ? (
        <div className="flex justify-center p-16 text-muted"><Loader2 className="animate-spin" /></div>
      ) : reports.length === 0 ? (
        <p className="mt-8 rounded-xl border border-line bg-white p-8 text-center text-sm text-muted">該当する通報はありません</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {reports.map((r) => (
            <ReportCard key={r.id} report={r} onChanged={() => load(filter)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ReportCard({ report: r, onChanged }: { report: Report; onChanged: () => void }) {
  const [note, setNote] = useState(r.adminNote);
  const [hideReason, setHideReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const setStatus = (status: Status) => run(() => send(`/api/admin/reports/${r.id}`, { status, note }));
  const setHidden = (hidden: boolean) => {
    if (!r.shelf) return;
    if (hidden && !window.confirm(`/${r.shelf.username} を非公開にしますか？`)) return;
    run(() => send("/api/admin/shelves", { username: r.shelf!.username, hidden, reason: hideReason }));
  };

  return (
    <li className="rounded-xl border border-line bg-white p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${r.status === "open" ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-muted"}`}>
          {STATUS_LABEL[r.status]}
        </span>
        <span className="text-xs text-muted">
          受付 {fmt(r.createdAt)}
          {r.handledAt ? ` ／ 対応 ${fmt(r.handledAt)}` : ""}
        </span>
      </div>

      <dl className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-[6rem_1fr]">
        <dt className="text-xs font-bold text-muted">対象</dt>
        <dd className="break-all">{r.target}</dd>
        <dt className="text-xs font-bold text-muted">理由</dt>
        <dd>{r.reasonLabel}</dd>
        <dt className="text-xs font-bold text-muted">詳細</dt>
        <dd className="whitespace-pre-wrap break-words">{r.detail || "（なし）"}</dd>
        <dt className="text-xs font-bold text-muted">連絡先</dt>
        <dd className="break-all">{r.email ?? "（なし）"}</dd>
      </dl>

      <div className="mt-4 rounded-lg bg-stone-50 p-3">
        {r.shelf ? (
          <div className="space-y-2">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-bold">{r.shelf.displayName}</span>
              <span className="text-muted">/{r.shelf.username}・{r.shelf.itemCount}個</span>
              {r.shelf.hidden ? (
                <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">非公開中：{r.shelf.hiddenReason}</span>
              ) : (
                <a href={`/${r.shelf.username}`} target="_blank" rel="noopener" className="flex items-center gap-1 text-xs underline">
                  公開ページを開く <ExternalLink size={12} />
                </a>
              )}
            </p>
            {r.shelf.hidden ? (
              <button type="button" disabled={busy} onClick={() => setHidden(false)} className="flex items-center gap-1 rounded-full border border-line bg-white px-4 py-1.5 text-xs font-bold disabled:opacity-50">
                <Eye size={14} /> 公開に戻す
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={hideReason}
                  onChange={(e) => setHideReason(e.target.value)}
                  maxLength={200}
                  placeholder="非公開の理由（持ち主に表示されます）"
                  className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-1.5 text-base outline-none focus:border-foreground/60 sm:text-sm"
                />
                <button type="button" disabled={busy || !hideReason.trim()} onClick={() => setHidden(true)} className="flex items-center gap-1 rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-40">
                  <EyeOff size={14} /> 棚を非公開にする
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted">対象の棚が見つかりません（すでに退会済みか、入力が棚のURLではありません）</p>
        )}
      </div>

      <label className="mt-3 block">
        <span className="mb-1 block text-xs font-bold">運営メモ（通報者・持ち主には見えません）</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          rows={2}
          className="w-full rounded-lg border border-line px-3 py-2 text-base outline-none focus:border-foreground/60 sm:text-sm"
        />
      </label>
      {error ? <p className="mt-2 text-red-700" role="alert">{error}</p> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        {(["resolved", "rejected", "open"] as Status[])
          .filter((s) => s !== r.status)
          .map((s) => (
            <button key={s} type="button" disabled={busy} onClick={() => setStatus(s)} className="rounded-full border border-line px-4 py-1.5 text-xs font-bold hover:bg-stone-50 disabled:opacity-50">
              {s === "open" ? "未対応に戻す" : `${STATUS_LABEL[s]}にする`}
            </button>
          ))}
        {note !== r.adminNote ? (
          <button type="button" disabled={busy} onClick={() => setStatus(r.status)} className="rounded-full bg-foreground px-4 py-1.5 text-xs font-bold text-background disabled:opacity-50">
            メモだけ保存
          </button>
        ) : null}
      </div>
    </li>
  );
}
