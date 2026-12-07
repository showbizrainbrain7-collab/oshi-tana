import { connection } from "next/server";
import { getShelfByUsername } from "@/lib/store";
import { toPublicShelf } from "@/lib/public";
import { OG_SIZE, renderShelfCard } from "@/lib/og/shelf-card";

export const alt = "推し棚の棚";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  await connection(); // 棚は更新されるので、ビルド時に作り置きしない
  const { username } = await params;
  const shelf = await getShelfByUsername(decodeURIComponent(username)).catch(() => null);
  return renderShelfCard(shelf ? toPublicShelf(shelf) : null);
}
