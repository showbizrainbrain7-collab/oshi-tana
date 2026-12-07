import type { Metadata } from "next";
import AdminApp from "@/components/admin/AdminApp";

export const metadata: Metadata = { title: "管理 — 推し棚", robots: { index: false, follow: false } };

// 権限の確認は API 側（と DB）で行う。管理者でなければ API が 404 を返し、画面も「見つかりません」になる
export default function AdminPage() {
  return <AdminApp />;
}
