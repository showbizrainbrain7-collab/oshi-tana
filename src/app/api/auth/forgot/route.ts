import { NextResponse } from "next/server";
import { normalizeEmail, requestPasswordReset, tooManyAttempts } from "@/lib/auth";
import { InputError } from "@/lib/validate";
import { assertSameOrigin, clientKey, errorResponse } from "@/lib/api-helpers";

// パスワード再設定メールを送る。登録されていないメールでも同じ応答（登録の有無を漏らさない）
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    if (tooManyAttempts(`forgot:${clientKey(req)}`)) {
      return NextResponse.json({ error: "試行回数が多すぎます。しばらくしてからお試しください" }, { status: 429 });
    }
    const b = (await req.json()) as Record<string, unknown>;
    const email = normalizeEmail(typeof b.email === "string" ? b.email : "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError("メールアドレスの形が正しくありません");
    await requestPasswordReset(email);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
