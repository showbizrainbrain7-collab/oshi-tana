import type { Item, PublicItem, PublicShelf, Shelf } from "./types";
import { isAffiliateActive } from "./rules";

/**
 * 公開ページに渡す前に必ず通す関数。
 * - 非公開項目（購入価格メモ）を取り除く
 * - ルール（5個以上・100文字以上）を満たさないリンクは公開しない
 * スプレッド（...item）でコピーすると将来の非公開項目まで漏れるので、
 * 公開してよい項目だけを1つずつ書き出す。
 */
export function toPublicItem(item: Item, itemCount: number): PublicItem {
  const affiliate = isAffiliateActive(itemCount, item.review, item.affiliate)
    ? { type: item.affiliate.type, url: item.affiliate.url }
    : null;
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    tags: item.tags,
    imageUrl: item.imageUrl ?? null,
    emoji: item.emoji ?? null,
    review: item.review,
    affiliate,
    createdAt: item.createdAt,
  };
}

export function toPublicShelf(shelf: Shelf): PublicShelf {
  return {
    username: shelf.username,
    displayName: shelf.displayName,
    bio: shelf.bio,
    theme: shelf.theme,
    items: shelf.items.map((it) => toPublicItem(it, shelf.items.length)),
  };
}
