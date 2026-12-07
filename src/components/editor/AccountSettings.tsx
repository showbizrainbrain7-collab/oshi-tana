"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { NewPasswordForm } from "@/components/PasswordForms";

/** エディタ下部：パスワード変更と退会 */
export default function AccountSettings() {
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setError(null);
    setDeleting(true);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "退会に失敗しました");
      // 画面に残ったデータごと消すため、ページを読み込み直す
      window.location.replace("/?deleted=1");
    } catch (e) {
      setError((e as Error).message);
      setDeleting(false);
    }
  }

  return (
    <section className="mt-12 grid gap-6 border-t border-line pt-8 md:grid-cols-2">
      <details className="rounded-xl border border-line bg-white p-4">
        <summary className="cursor-pointer text-sm font-bold">パスワードを変更する</summary>
        <div className="mt-4">
          <NewPasswordForm onDone={() => undefined} />
        </div>
      </details>

      <details className="rounded-xl border border-red-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-bold text-red-700">退会する</summary>
        <div className="mt-4 space-y-3 text-sm">
          <p className="leading-6">
            棚・アイテム・画像・アカウントがすべて削除され、<strong>元に戻せません</strong>。公開URLも見られなくなります。
          </p>
          <label className="block">
            <span className="mb-1 block text-xs font-bold">確認のため「退会する」と入力してください</span>
            <input
              className="w-full rounded-lg border border-line px-3 py-2 text-base outline-none focus:border-red-400 sm:text-sm"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          {error ? <p className="text-red-700" role="alert">{error}</p> : null}
          <button
            type="button"
            onClick={onDelete}
            disabled={confirm !== "退会する" || deleting}
            className="flex items-center gap-2 rounded-full bg-red-600 px-5 py-2 font-bold text-white disabled:opacity-40"
          >
            {deleting ? <Loader2 size={14} className="animate-spin" /> : null}
            すべて削除して退会する
          </button>
        </div>
      </details>
    </section>
  );
}
