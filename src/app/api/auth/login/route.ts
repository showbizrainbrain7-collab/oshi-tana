import { NextResponse } from "next/server";
import { clearLoginFailures, loginLocked, normalizeEmail, recordLoginFailure, signIn } from "@/lib/auth";
import { assertSameOrigin, clientKey, errorResponse } from "@/lib/api-helpers";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const b = (await req.json()) as Record<string, unknown>;
    const email = normalizeEmail(typeof b.email === "string" ? b.email : "");
    const password = typeof b.password === "string" ? b.password : "";
    // 送信元ごと・メールアドレスごとの両方で、失敗した回数を数える
    const ipKey = `login-ip:${clientKey(req)}`;
    const emailKey = `login-email:${email}`;
    if (loginLocked(ipKey) || loginLocked(emailKey)) {
      return NextResponse.json({ error: "ログインの試行回数が多すぎます。15分ほどしてからお試しください" }, { status: 429 });
    }
    const ok = email && password ? await signIn(email, password) : false;
    if (!ok) {
      recordLoginFailure(ipKey);
      recordLoginFailure(emailKey);
      // どちらが違うかは教えない
      return NextResponse.json({ error: "メールアドレスまたはパスワードが正しくありません" }, { status: 401 });
    }
    clearLoginFailures(emailKey);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
