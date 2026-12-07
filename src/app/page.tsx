import Link from "next/link";
import ShelfShowcase from "@/components/ShelfShowcase";
import { sampleShelf } from "@/lib/sample-data";
import { toPublicShelf } from "@/lib/public";

export default function Home() {
  // サーバー側で非公開項目（購入価格メモ）を取り除いてからブラウザに渡す
  const shelf = toPublicShelf(sampleShelf);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <section className="mb-8 text-center">
        <h1 className="text-2xl font-bold leading-snug sm:text-3xl">
          好きなものを、
          <br className="sm:hidden" />
          きれいな棚に並べよう
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted">
          写真をアップするだけで背景を自動で切り抜き、デジタルの棚に並べられます。
          専用のURLをSNSのプロフィールに貼って、あなたの「好き」をシェアしましょう。
        </p>
        <Link
          href="/editor"
          className="mt-5 inline-block rounded-full bg-foreground px-6 py-3 text-sm font-bold text-background hover:opacity-90"
        >
          マイ棚をつくる
        </Link>
      </section>

      <section aria-label="棚の見本">
        <p className="mb-3 text-center text-xs font-bold tracking-widest text-muted">見本の棚</p>
        <ShelfShowcase shelf={shelf} />
      </section>
    </div>
  );
}
