import type { Metadata } from "next";
import { ForgotForm } from "@/components/PasswordForms";

export const metadata: Metadata = { title: "パスワードの再設定 — 推し棚", robots: { index: false } };

export default function ForgotPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-10 sm:py-16">
      <h1 className="text-center text-2xl font-bold">パスワードの再設定</h1>
      <p className="mt-2 mb-8 text-center text-sm text-muted">登録したメールアドレスに、再設定用のリンクを送ります</p>
      <ForgotForm />
    </div>
  );
}
