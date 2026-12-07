import { NextResponse } from "next/server";
import { deleteMyAccount } from "@/lib/auth";
import { InputError } from "@/lib/validate";
import { errorResponse, requireUser } from "@/lib/api-helpers";

// 退会：棚・アイテム・画像・アカウントをすべて消す（元に戻せない）
export async function DELETE(req: Request) {
  try {
    await requireUser(req); // ログイン確認と、他サイトからの送信の拒否
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    // 誤操作防止：画面で「退会する」と入力してもらう
    if (b.confirm !== "退会する") throw new InputError("確認のため「退会する」と入力してください");
    await deleteMyAccount();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
