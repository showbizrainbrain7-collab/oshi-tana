import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteItem, getMyShelf, removeImage, updateItem } from "@/lib/store";
import { parseItem } from "@/lib/validate";
import { errorResponse, parseDataField, requireUser, saveImageFromForm } from "@/lib/api-helpers";

const notFound = () => NextResponse.json({ error: "アイテムが見つかりません" }, { status: 404 });

export async function PUT(req: Request, ctx: RouteContext<"/api/items/[id]">) {
  let newImage: string | null = null;
  let db: SupabaseClient | null = null;
  try {
    const session = await requireUser(req);
    db = session.db;
    const { id } = await ctx.params;
    const form = await req.formData();
    // 自分の棚の中からだけ探す（他人のアイテムは「見つからない」扱い。DB の RLS でも弾かれる）
    const shelf = await getMyShelf(db, session.user.id);
    const prev = shelf?.items.find((it) => it.id === id);
    if (!shelf || !prev) return notFound();
    const input = parseItem(parseDataField(form), shelf.items.length);
    newImage = await saveImageFromForm(form, db, session.user.id);
    // 新しい画像があれば差し替え、「画像を外す」なら null、どちらでもなければそのまま
    const imagePath = newImage ?? (form.get("removeImage") === "1" ? null : undefined);
    await updateItem(db, session.user.id, prev, input, imagePath);
    return NextResponse.json({ id });
  } catch (e) {
    if (db && newImage) await removeImage(db, newImage);
    return errorResponse(e);
  }
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/items/[id]">) {
  try {
    const { user, db } = await requireUser(req);
    const { id } = await ctx.params;
    const shelf = await getMyShelf(db, user.id);
    const item = shelf?.items.find((it) => it.id === id);
    if (!item) return notFound();
    await deleteItem(db, item);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
