import { NextResponse } from "next/server";
import { updatePassword } from "@/lib/auth";
import { assertSameOrigin, errorResponse } from "@/lib/api-helpers";

// 新しいパスワードを設定する（再設定メールのリンクから来た人・ログイン中の人）
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const b = (await req.json()) as Record<string, unknown>;
    await updatePassword(typeof b.password === "string" ? b.password : "");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
