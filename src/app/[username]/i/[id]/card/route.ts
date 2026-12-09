import { connection } from "next/server";
import { getShelfByUsername } from "@/lib/store";
import { toPublicShelf } from "@/lib/public";
import { parseCombo } from "@/lib/compose";
import { renderItemCard } from "@/lib/og/shelf-card";

// アイテム1個のページの SNS カード画像（1200×630）。
// ?bg=…&st=… があれば、その背景と展示台の組み合わせで描く（X に投稿したリンクのカード用）。
export async function GET(req: Request, ctx: RouteContext<"/[username]/i/[id]/card">) {
  await connection();
  const { username, id } = await ctx.params;
  const sp = new URL(req.url).searchParams;
  const shelf = await getShelfByUsername(decodeURIComponent(username)).catch(() => null);
  const pub = shelf ? toPublicShelf(shelf) : null;
  const item = pub?.items.find((it) => it.id === id) ?? null;
  return renderItemCard(pub, item, parseCombo(sp.get("bg"), sp.get("st")));
}
