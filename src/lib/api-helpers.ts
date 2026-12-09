import "server-only";
import { NextResponse } from "next/server";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import { InputError } from "./validate";
import { uploadImage } from "./store";
import { getSession } from "./auth";
import type { SessionUser } from "./types";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** ログインが必要な操作で、ログインしていないとき */
export class AuthError extends Error {}

/**
 * 他のサイトから勝手に送信された書き込みを断る（CSRF 対策）。
 * ブラウザが付ける Origin がこのサイト自身でなければ拒否する。
 */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return; // curl などブラウザ以外。Cookie は SameSite=Lax なので他サイトからは送られない
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {}
  if (!host || originHost !== host) throw new InputError("不正な送信元です");
}

/** ログイン必須の API の入口。本人の情報と、本人として DB を触るクライアントを返す */
export async function requireUser(req: Request): Promise<{ user: SessionUser; db: SupabaseClient }> {
  if (req.method !== "GET") assertSameOrigin(req);
  const { user, db } = await getSession();
  if (!user) throw new AuthError();
  return { user, db };
}

export function clientKey(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

export function errorResponse(e: unknown) {
  if (e instanceof AuthError) return NextResponse.json({ error: "ログインしてください" }, { status: 401 });
  if (e instanceof InputError) return NextResponse.json({ error: e.message }, { status: 400 });
  console.error(e);
  return NextResponse.json({ error: "処理に失敗しました。時間をおいてもう一度お試しください" }, { status: 500 });
}

/** 画像の中身（先頭のバイト）で種類を判定する。拡張子や Content-Type は信用しない */
function detectImage(b: Buffer): "png" | "jpg" | "webp" | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

/** フォームの image を本人のフォルダに保存してパスを返す。画像が無ければ null */
export async function saveImageFromForm(form: FormData, db: SupabaseClient, userId: string): Promise<string | null> {
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_IMAGE_BYTES) throw new InputError("画像は8MB以下にしてください");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!detectImage(buf)) throw new InputError("画像は PNG・JPEG・WebP のいずれかにしてください");
  // サーバーでも必ず変換し直す。撮影場所（GPS）などのメタデータはここで消える（プライバシーポリシー 2-3）
  let clean: Buffer;
  try {
    clean = await sharp(buf, { limitInputPixels: 40_000_000 })
      .rotate() // 向きの情報を画素に反映してから捨てる
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 90 })
      .toBuffer();
  } catch {
    throw new InputError("この画像は読み込めませんでした");
  }
  return uploadImage(db, userId, clean, "webp");
}

export function parseDataField(form: FormData): unknown {
  const raw = form.get("data");
  if (typeof raw !== "string") throw new InputError("送信内容が正しくありません");
  try {
    return JSON.parse(raw);
  } catch {
    throw new InputError("送信内容が正しくありません");
  }
}
