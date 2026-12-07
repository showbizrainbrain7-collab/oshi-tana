import { NextResponse } from "next/server";
import { verifyEmailLink } from "@/lib/auth";

/** 自サイト内のパスだけを許す（外部サイトへ飛ばされないように） */
function safeNext(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/editor";
}

// 確認メール・再設定メールのリンクの戻り先。リンクの中の token_hash を確かめてログイン状態にする
export async function GET(req: Request) {
  const url = new URL(req.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = safeNext(url.searchParams.get("next"));

  if (tokenHash && (type === "email" || type === "recovery" || type === "signup")) {
    if (await verifyEmailLink(tokenHash, type)) {
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }
  return NextResponse.redirect(new URL("/login?error=link", url.origin));
}
