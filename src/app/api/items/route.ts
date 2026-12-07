import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createItem, getMyShelf, removeImage } from "@/lib/store";
import { InputError, parseItem } from "@/lib/validate";
import { errorResponse, parseDataField, requireUser, saveImageFromForm } from "@/lib/api-helpers";

export async function POST(req: Request) {
  let imagePath: string | null = null;
  let db: SupabaseClient | null = null;
  try {
    const session = await requireUser(req);
    db = session.db;
    const form = await req.formData();
    const shelf = await getMyShelf(db, session.user.id);
    if (!shelf) throw new InputError("棚が見つかりません");
    // 新規追加なので、ロック判定は「いま保存されている数」で行う（DB のトリガーでも同じ判定をする）
    const input = parseItem(parseDataField(form), shelf.items.length);
    imagePath = await saveImageFromForm(form, db, session.user.id);
    const id = await createItem(db, session.user.id, shelf, input, imagePath);
    return NextResponse.json({ id }, { status: 201 });
  } catch (e) {
    if (db && imagePath) await removeImage(db, imagePath); // 保存に失敗したら画像も消す
    return errorResponse(e);
  }
}
