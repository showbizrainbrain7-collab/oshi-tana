// 棚データの読み書き（Supabase 版）。
// 書き込みはすべて「ログイン中の本人」のクライアントで行い、権限チェックは DB の RLS に任せる。
import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AffiliateLink, Item, Shelf, ThemeId } from "./types";
import { InputError } from "./validate";
import { createPublicClient, IMAGE_BUCKET, publicImageUrl } from "./supabase/server";

type Db = SupabaseClient;

const ITEM_COLUMNS = "id, name, category, tags, image_path, emoji, review, affiliate_type, affiliate_url, created_at";
const SHELF_COLUMNS = "id, owner_id, username, display_name, bio, theme, hidden, hidden_reason";

type ItemRow = {
  id: string;
  name: string;
  category: string;
  tags: string[];
  image_path: string | null;
  emoji: string | null;
  review: string;
  affiliate_type: AffiliateLink["type"] | null;
  affiliate_url: string | null;
  created_at: string;
  item_private?: { price_memo: number | null } | null;
};
type ShelfRow = {
  id: string;
  owner_id: string | null;
  username: string;
  display_name: string;
  bio: string;
  theme: ThemeId;
  hidden: boolean;
  hidden_reason: string;
  items: ItemRow[];
};

function toItem(r: ItemRow): Item {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    tags: r.tags ?? [],
    imageUrl: publicImageUrl(r.image_path),
    imagePath: r.image_path,
    emoji: r.emoji,
    review: r.review,
    priceMemo: r.item_private?.price_memo ?? null,
    affiliate: r.affiliate_type && r.affiliate_url ? { type: r.affiliate_type, url: r.affiliate_url } : null,
    createdAt: r.created_at,
  };
}

function toShelf(r: ShelfRow): Shelf {
  return {
    id: r.id,
    ownerId: r.owner_id,
    username: r.username,
    displayName: r.display_name,
    bio: r.bio,
    theme: r.theme,
    items: (r.items ?? []).map(toItem),
    hidden: r.hidden,
    hiddenReason: r.hidden_reason,
  };
}

/** DB のエラーを、利用者に見せてよい日本語のエラーに変える */
function dbError(e: { code?: string; message?: string } | null): never {
  if (e?.code === "23505") throw new InputError("このユーザー名はすでに使われています");
  if (e?.code === "P0001" && e.message?.includes("affiliate locked")) {
    throw new InputError(
      e.message.includes("5 items")
        ? "アイテムが5個以上になるまでアフィリエイトリンクは設定できません"
        : "レビューを100文字以上書くとアフィリエイトリンクを設定できます",
    );
  }
  if (e?.code === "23514") throw new InputError("入力内容が正しくありません");
  throw new Error(`DB error: ${e?.code} ${e?.message}`);
}

/** 公開ページ用：ユーザー名から棚を読む（価格メモは読みにいかない） */
export async function getShelfByUsername(username: string): Promise<Shelf | null> {
  const db = createPublicClient();
  const { data, error } = await db
    .from("shelves")
    .select(`${SHELF_COLUMNS}, items(${ITEM_COLUMNS})`)
    .eq("username", username.toLowerCase())
    .order("created_at", { referencedTable: "items" })
    .maybeSingle();
  if (error) dbError(error);
  return data ? toShelf(data as ShelfRow) : null;
}

/** 本人の棚（価格メモつき） */
export async function getMyShelf(db: Db, userId: string): Promise<Shelf | null> {
  const { data, error } = await db
    .from("shelves")
    .select(`${SHELF_COLUMNS}, items(${ITEM_COLUMNS}, item_private(price_memo))`)
    .eq("owner_id", userId)
    .order("created_at", { referencedTable: "items" })
    .maybeSingle();
  if (error) dbError(error);
  return data ? toShelf(data as unknown as ShelfRow) : null;
}

export async function updateProfile(
  db: Db,
  userId: string,
  p: { username: string; displayName: string; bio: string; theme: ThemeId },
): Promise<Shelf> {
  const { error } = await db
    .from("shelves")
    .update({ username: p.username, display_name: p.displayName, bio: p.bio, theme: p.theme })
    .eq("owner_id", userId);
  if (error) dbError(error);
  const shelf = await getMyShelf(db, userId);
  if (!shelf) throw new InputError("棚が見つかりません");
  return shelf;
}

export type ItemInput = Omit<Item, "id" | "createdAt" | "imageUrl" | "imagePath" | "emoji">;

function itemColumns(input: ItemInput) {
  return {
    name: input.name,
    category: input.category,
    tags: input.tags,
    review: input.review,
    affiliate_type: input.affiliate?.type ?? null,
    affiliate_url: input.affiliate?.url ?? null,
  };
}

async function savePrice(db: Db, userId: string, itemId: string, price: number | null | undefined) {
  const { error } = await db
    .from("item_private")
    .upsert({ item_id: itemId, owner_id: userId, price_memo: price ?? null });
  if (error) dbError(error);
}

export async function createItem(db: Db, userId: string, shelf: Shelf, input: ItemInput, imagePath: string | null) {
  if (shelf.items.length >= 100) throw new InputError("1つの棚に置けるアイテムは100個までです");
  const { data, error } = await db
    .from("items")
    .insert({ ...itemColumns(input), shelf_id: shelf.id, image_path: imagePath })
    .select("id")
    .single();
  if (error) dbError(error);
  await savePrice(db, userId, data.id, input.priceMemo);
  return data.id as string;
}

/** @param imagePath undefined = 画像は変えない / null = 画像を外す */
export async function updateItem(db: Db, userId: string, prev: Item, input: ItemInput, imagePath: string | null | undefined) {
  const cols: Record<string, unknown> = itemColumns(input);
  if (imagePath !== undefined) {
    cols.image_path = imagePath;
    if (imagePath) cols.emoji = null;
  }
  const { error } = await db.from("items").update(cols).eq("id", prev.id);
  if (error) dbError(error);
  await savePrice(db, userId, prev.id, input.priceMemo);
  if (imagePath !== undefined && prev.imagePath && prev.imagePath !== imagePath) {
    await removeImage(db, prev.imagePath);
  }
}

export async function deleteItem(db: Db, item: Item) {
  const { error } = await db.from("items").delete().eq("id", item.id);
  if (error) dbError(error);
  if (item.imagePath) await removeImage(db, item.imagePath);
}

/** 画像を本人のフォルダに保存し、保存場所（パス）を返す */
export async function uploadImage(db: Db, userId: string, bytes: Buffer, ext: "png" | "jpg" | "webp") {
  const path = `${userId}/${randomUUID()}.${ext}`;
  const contentType = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" }[ext];
  const { error } = await db.storage.from(IMAGE_BUCKET).upload(path, bytes, {
    contentType,
    cacheControl: "31536000", // ファイル名は毎回新しいので長くキャッシュしてよい
    upsert: false,
  });
  if (error) throw new Error(`upload failed: ${error.message}`);
  return path;
}

export async function removeImage(db: Db, path: string) {
  const { error } = await db.storage.from(IMAGE_BUCKET).remove([path]);
  if (error) console.error("image remove failed", path, error.message);
}

/** 退会前に、本人の画像をすべて消す */
export async function removeAllImages(db: Db, userId: string) {
  for (;;) {
    const { data, error } = await db.storage.from(IMAGE_BUCKET).list(userId, { limit: 100 });
    if (error) throw new Error(`list failed: ${error.message}`);
    if (!data?.length) return;
    const { error: rmError } = await db.storage.from(IMAGE_BUCKET).remove(data.map((f) => `${userId}/${f.name}`));
    if (rmError) throw new Error(`remove failed: ${rmError.message}`);
  }
}

/** 不適切コンテンツの報告を保存（誰でも送れる。読めるのは運営だけ） */
export async function saveReport(r: { target: string; reason: string; detail: string; email: string | null }) {
  const { error } = await createPublicClient().from("reports").insert(r);
  if (error) dbError(error);
}
