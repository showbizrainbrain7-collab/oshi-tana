import { NextResponse } from "next/server";
import { NotAdminError, requireAdmin, updateReport } from "@/lib/admin";
import { errorResponse } from "@/lib/api-helpers";

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/reports/[id]">) {
  try {
    const { db } = await requireAdmin(req);
    const { id } = await ctx.params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "見つかりません" }, { status: 404 });
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    await updateReport(db, id, b.status, b.note);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof NotAdminError) return NextResponse.json({ error: "見つかりません" }, { status: 404 });
    return errorResponse(e);
  }
}
