import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Loader2 } from "lucide-react";
import { getShelfByUsername } from "@/lib/store";
import { toPublicShelf } from "@/lib/public";
import type { PublicItem, PublicShelf } from "@/lib/types";
import { comboQuery, parseCombo } from "@/lib/compose";
import PrBanner from "@/components/PrBanner";
import ItemStage from "@/components/ItemStage";
import BuyButton from "@/components/BuyButton";

// アイテム1個のページ（/ユーザー名/i/アイテムID）。
// X にアイテムを1個だけ投稿したときのリンク先で、カード画像（card/route.ts）もこのアイテムだけになる。
// ?bg=…&st=… が付いていれば、投稿した人が選んだ背景と展示台で表示する。

type Props = {
  params: Promise<{ username: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function load(params: Props["params"]): Promise<{ shelf: PublicShelf; item: PublicItem } | null> {
  const { username, id } = await params;
  const shelf = await getShelfByUsername(decodeURIComponent(username)).catch(() => null);
  if (!shelf) return null;
  const pub = toPublicShelf(shelf);
  const item = pub.items.find((it) => it.id === id);
  return item ? { shelf: pub, item } : null;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  await connection();
  const found = await load(params);
  if (!found) return { title: "アイテムが見つかりません — 推し棚", robots: { index: false } };
  const { shelf, item } = found;
  const title = `${item.name}｜${shelf.displayName}（@${shelf.username}）の推し棚`;
  const review = item.review.replace(/\s+/g, " ").trim();
  const description = review.length > 90 ? `${review.slice(0, 90)}…` : review || `${shelf.displayName}の好きなもの`;
  const url = `/${shelf.username}/i/${item.id}`;
  const sp = await searchParams;
  const image = { url: `${url}/card${comboQuery(parseCombo(sp.bg, sp.st))}`, width: 1200, height: 630, alt: item.name };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center p-16 text-muted">
          <Loader2 className="animate-spin" />
        </div>
      }
    >
      <ItemPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ItemPage({ params, searchParams }: Props) {
  await connection();
  const found = await load(params);
  if (!found) notFound();
  const { shelf, item } = found;
  const sp = await searchParams;
  const combo = parseCombo(sp.bg, sp.st);

  return (
    <>
      {item.affiliate ? <PrBanner /> : null}
      <div className="mx-auto max-w-md px-4 py-6 sm:py-10">
        <ItemStage item={item} theme={shelf.theme} username={shelf.username} pr={Boolean(item.affiliate)} combo={combo} />

        <p className="mt-6 text-xs text-muted">{item.category}</p>
        <h1 className="mt-1 text-xl font-bold">{item.name}</h1>
        {item.tags.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {item.tags.map((t) => (
              <li key={t} className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs text-muted">
                #{t}
              </li>
            ))}
          </ul>
        ) : null}

        <h2 className="mt-5 text-sm font-bold">お気に入りポイント・使用感</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{item.review}</p>

        {item.affiliate ? (
          <div className="mt-6 space-y-2">
            <BuyButton link={item.affiliate} />
            <p className="text-center text-[11px] leading-4 text-muted">
              <span className="mr-1 rounded bg-stone-200 px-1 py-px font-bold">PR</span>
              広告リンクです。価格・在庫はリンク先の販売ページでご確認ください。
            </p>
          </div>
        ) : null}

        <Link
          href={`/${encodeURIComponent(shelf.username)}`}
          className="mt-8 flex items-center justify-center rounded-full bg-foreground px-6 py-3 text-sm font-bold text-background hover:opacity-90"
        >
          {shelf.displayName}の棚をすべて見る（{shelf.items.length}個）
        </Link>
        <p className="mt-8 text-center text-xs text-muted">
          この棚に問題がある場合は{" "}
          <Link href={`/report?u=${encodeURIComponent(shelf.username)}`} className="underline hover:text-foreground">
            運営に報告
          </Link>{" "}
          できます。
        </p>
      </div>
    </>
  );
}
