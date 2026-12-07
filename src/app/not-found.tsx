import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="text-5xl" aria-hidden>📦</p>
      <h1 className="mt-4 text-xl font-bold">ページが見つかりません</h1>
      <p className="mt-2 text-sm text-muted">URL が間違っているか、棚の名前が変わった可能性があります。</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-foreground px-6 py-2.5 text-sm font-bold text-background">
        トップへ戻る
      </Link>
    </div>
  );
}
