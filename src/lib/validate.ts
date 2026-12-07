// API に届いた値の検査。画面のロックはすり抜けられるので、最後の砦はここ。
import type { AffiliateLink, LinkType, ThemeId } from "./types";
import { affiliateLock, isValidHttpUrl, MAX_REVIEW_CHARS } from "./rules";
import type { ItemInput } from "./store";

export class InputError extends Error {}

const THEME_IDS: ThemeId[] = ["wood", "glass", "dark"];
const LINK_TYPE_IDS: LinkType[] = ["amazon", "rakuten", "other"];
export const RESERVED_USERNAMES = new Set([
  "editor", "api", "uploads", "terms", "legal", "guide", "report", "admin", "login", "signup", "logout", "account",
  "settings", "about", "help", "auth", "forgot", "reset-password", "_next", "favicon.ico", "robots.txt", "sitemap.xml",
  "source", "licenses", "opengraph-image", "twitter-image",
]);

function str(v: unknown, label: string, max: number, required = false): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) throw new InputError(`${label}を入力してください`);
  if (Array.from(s).length > max) throw new InputError(`${label}は${max}文字以内にしてください`);
  return s;
}

export function parseUsername(v: unknown): string {
  const username = str(v, "ユーザー名", 30, true).toLowerCase();
  if (!/^[a-z0-9_-]{3,30}$/.test(username)) {
    throw new InputError("ユーザー名は半角の英小文字・数字・_・- で3〜30文字にしてください");
  }
  if (RESERVED_USERNAMES.has(username)) throw new InputError("このユーザー名は使えません");
  return username;
}

export function parseProfile(body: unknown) {
  const b = (body ?? {}) as Record<string, unknown>;
  const username = parseUsername(b.username);
  const theme = THEME_IDS.includes(b.theme as ThemeId) ? (b.theme as ThemeId) : "wood";
  return {
    username,
    displayName: str(b.displayName, "棚の名前", 40, true),
    bio: str(b.bio, "ひとこと", 120),
    theme,
  };
}

/**
 * アイテムの入力を検査する。
 * @param savedItemCount ロック判定に使う保存済みアイテム数（新規なら自分を含まない）
 */
export function parseItem(body: unknown, savedItemCount: number): ItemInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = str(b.name, "アイテム名", 60, true);
  const category = str(b.category, "カテゴリ", 30);
  const review = typeof b.review === "string" ? b.review.trim() : "";
  if (Array.from(review).length > MAX_REVIEW_CHARS) {
    throw new InputError(`レビューは${MAX_REVIEW_CHARS}文字以内にしてください`);
  }
  const tags = (Array.isArray(b.tags) ? b.tags : [])
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim().replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 8)
    .map((t) => Array.from(t).slice(0, 20).join(""));

  let priceMemo: number | null = null;
  if (b.priceMemo !== null && b.priceMemo !== undefined && b.priceMemo !== "") {
    const n = Number(b.priceMemo);
    if (!Number.isFinite(n) || n < 0 || n > 100_000_000) throw new InputError("購入価格メモは0以上の数字で入力してください");
    priceMemo = Math.round(n);
  }

  let affiliate: AffiliateLink | null = null;
  const a = b.affiliate as Record<string, unknown> | null | undefined;
  const url = typeof a?.url === "string" ? a.url.trim() : "";
  if (url) {
    // 安全設計①②：ロック中はリンクを保存させない
    const lock = affiliateLock(savedItemCount, review);
    if (lock.locked) {
      throw new InputError(
        lock.reason === "items"
          ? "アイテムが5個以上になるまでアフィリエイトリンクは設定できません"
          : "レビューを100文字以上書くとアフィリエイトリンクを設定できます",
      );
    }
    if (!isValidHttpUrl(url) || url.length > 2000) throw new InputError("リンクは https:// から始まる URL を入力してください");
    const type = LINK_TYPE_IDS.includes(a?.type as LinkType) ? (a?.type as LinkType) : "other";
    affiliate = { type, url };
  }

  return { name, category, tags, review, priceMemo, affiliate };
}
