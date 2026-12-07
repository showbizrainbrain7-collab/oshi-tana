import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/PasswordForms";

export const metadata: Metadata = { title: "新しいパスワード — 推し棚", robots: { index: false } };

// 再設定メールのリンク → /auth/confirm でログイン状態になってからここに来る
export default function ResetPasswordPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-10 sm:py-16">
      <h1 className="text-center text-2xl font-bold">新しいパスワード</h1>
      <p className="mt-2 mb-8 text-center text-sm text-muted">新しく使うパスワードを入力してください</p>
      <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <NewPasswordForm />
      </div>
    </div>
  );
}
