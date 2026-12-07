// Supabase への接続（サーバー側だけで使う。ブラウザからは直接つながない）
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

function env() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY が設定されていません（.env.local を確認）");
  }
  return { url, key };
}

/**
 * ログイン中の本人として DB を触るクライアント（Route Handler 用）。
 * 権限チェックは DB の RLS が行う。ログイン状態は Cookie に保存される。
 */
export async function createUserClient() {
  const { url, key } = env();
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        for (const { name, value, options } of list) store.set(name, value, options);
      },
    },
  });
}

/** ログインに関係なく、公開データを読むだけのクライアント（公開ページ・報告用） */
export function createPublicClient() {
  const { url, key } = env();
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const IMAGE_BUCKET = "item-images";

/** Storage のパス → 誰でも見られる画像 URL */
export function publicImageUrl(path: string | null): string | null {
  if (!path) return null;
  return `${env().url}/storage/v1/object/public/${IMAGE_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
