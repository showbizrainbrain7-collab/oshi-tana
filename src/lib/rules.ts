// アフィリエイトの「安全設計」ルール。画面（ロック表示）とサーバー（保存時の検査）の両方で使う。

import type { AffiliateLink, LinkType } from "./types";

/** 安全設計①：棚のアイテムがこの数以上でアフィリエイト欄を開放 */
export const MIN_ITEMS_FOR_AFFILIATE = 5;
/** 安全設計②：レビューがこの文字数以上でリンクを設定できる */
export const MIN_REVIEW_CHARS = 100;
export const MAX_REVIEW_CHARS = 2000;

/** レビューの文字数。空白・改行は数えない（スペースで水増しできないように） */
export function countReviewChars(text: string): number {
  return Array.from(text.replace(/\s/g, "")).length;
}

export const LINK_TYPES: { id: LinkType; label: string }[] = [
  { id: "amazon", label: "Amazon" },
  { id: "rakuten", label: "楽天市場" },
  { id: "other", label: "その他公式" },
];

export type AffiliateLock =
  | { locked: false }
  | { locked: true; reason: "items"; current: number }
  | { locked: true; reason: "review"; current: number };

/**
 * アフィリエイト欄がロックされているか。
 * @param savedItemCount 保存済みのアイテム数（新規追加中のアイテムは含めない）
 */
export function affiliateLock(savedItemCount: number, review: string): AffiliateLock {
  if (savedItemCount < MIN_ITEMS_FOR_AFFILIATE) {
    return { locked: true, reason: "items", current: savedItemCount };
  }
  const chars = countReviewChars(review);
  if (chars < MIN_REVIEW_CHARS) return { locked: true, reason: "review", current: chars };
  return { locked: false };
}

/** URL が http(s) で始まる正しい形か（javascript: などを弾く） */
export function isValidHttpUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** 公開してよいリンクか（棚の数・レビュー文字数・URL の形をすべて満たす） */
export function isAffiliateActive(
  itemCount: number,
  review: string,
  link: AffiliateLink | null | undefined,
): link is AffiliateLink {
  if (!link || !link.url) return false;
  if (!isValidHttpUrl(link.url)) return false;
  return !affiliateLock(itemCount, review).locked;
}
