import type { Metadata, Viewport } from "next";
import Link from "next/link";
import HeaderNav from "@/components/HeaderNav";
import "./globals.css";

const description =
  "好きなアイテムの写真をアップすると、背景を切り抜いておしゃれな棚に並べられます。専用URLでSNSにシェア。";

export const metadata: Metadata = {
  // OGP 画像などを絶対 URL にするための基準（本番では SITE_URL に本番の URL を入れる）
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:8250"),
  title: "推し棚 — 好きなものを並べるデジタル棚",
  description,
  openGraph: { siteName: "推し棚", type: "website", locale: "ja_JP", title: "推し棚 — 好きなものを並べるデジタル棚", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-line bg-white/80 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="text-lg font-bold tracking-wide">
              推し棚
            </Link>
            <HeaderNav />
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-12 border-t border-line bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-x-5 gap-y-2 px-4 py-6 text-xs text-muted">
            <Link href="/guide" className="hover:text-foreground">収益化スタートガイド</Link>
            <Link href="/terms" className="hover:text-foreground">利用規約</Link>
            <Link href="/privacy" className="hover:text-foreground">プライバシーポリシー</Link>
            <Link href="/legal" className="hover:text-foreground">特定商取引法に基づく表記</Link>
            <Link href="/report" className="hover:text-foreground">不適切なコンテンツの報告</Link>
            <Link href="/source" className="hover:text-foreground">ソースコード</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
