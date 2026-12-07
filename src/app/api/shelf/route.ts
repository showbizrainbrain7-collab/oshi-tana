import { NextResponse } from "next/server";
import { getMyShelf, updateProfile } from "@/lib/store";
import { parseProfile } from "@/lib/validate";
import { errorResponse, requireUser } from "@/lib/api-helpers";

// 編集画面用：ログイン中の本人の棚（購入価格メモを含む）を返す
export async function GET(req: Request) {
  try {
    const { user, db } = await requireUser(req);
    const shelf = await getMyShelf(db, user.id);
    if (!shelf) return NextResponse.json({ error: "棚が見つかりません" }, { status: 404 });
    return NextResponse.json(shelf, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: Request) {
  try {
    const { user, db } = await requireUser(req);
    const shelf = await updateProfile(db, user.id, parseProfile(await req.json()));
    return NextResponse.json(shelf);
  } catch (e) {
    return errorResponse(e);
  }
}
