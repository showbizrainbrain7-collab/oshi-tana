import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Loader2 } from "lucide-react";
import { getShelfByUsername } from "@/lib/store";
import { toPublicShelf } from "@/lib/public";
import PrBanner from "@/components/PrBanner";
import PublicShelf from "@/components/PublicShelf";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { username } = await params;
  const shelf = await getShelfByUsername(decodeURIComponent(username));
  if (!shelf) return { title: "棚が見つかりません — 推し棚", robots: { index: false } };
  const title = `${shelf.displayName}（@${shelf.username}）— 推し棚`;
  const description = shelf.bio || `${shelf.displayName}の好きなものを並べた棚です。`;
  return {
    title,
    description,
    alternates: { canonical: `/${shelf.username}` },
    // 画像は同じフォルダの opengraph-image.tsx が自動で付く
    openGraph: { type: "profile", title, description, url: `/${shelf.username}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center p-16 text-muted">
          <Loader2 className="animate-spin" />
        </div>
      }
    >
      <ShelfPage params={params} />
    </Suspense>
  );
}

async function ShelfPage({ params }: Props) {
  await connection(); // 毎回最新の棚を読む
  const { username } = await params;
  const shelf = await getShelfByUsername(decodeURIComponent(username));
  if (!shelf) notFound();

  // 非公開項目を除き、ルールを満たさないリンクも外した公開用データ
  const pub = toPublicShelf(shelf);
  const hasPr = pub.items.some((it) => it.affiliate);

  return (
    <>
      {hasPr ? <PrBanner /> : null}
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <PublicShelf shelf={pub} hasPr={hasPr} />
        <p className="mt-10 text-center text-xs text-muted">
          この棚に問題がある場合は{" "}
          <Link href={`/report?u=${encodeURIComponent(pub.username)}`} className="underline hover:text-foreground">
            運営に報告
          </Link>
          {" "}できます。
        </p>
      </div>
    </>
  );
}
