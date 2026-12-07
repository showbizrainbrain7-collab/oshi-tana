import { NextResponse } from "next/server";
import { NotAdminError, requireAdmin, setShelfHidden } from "@/lib/admin";
import { errorResponse } from "@/lib/api-helpers";

// 棚を非公開にする／公開に戻す
export async function PATCH(req: Request) {
  try {
    const { db } = await requireAdmin(req);
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    await setShelfHidden(db, b.username, b.hidden, b.reason);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof NotAdminError) return NextResponse.json({ error: "見つかりません" }, { status: 404 });
    return errorResponse(e);
  }
}
