import { connection, NextResponse } from "next/server";
import { listReports, NotAdminError, REPORT_STATUSES, requireAdmin, type ReportStatus } from "@/lib/admin";
import { errorResponse } from "@/lib/api-helpers";

export async function GET(req: Request) {
  await connection(); // 通報一覧はビルド時に作り置きしない
  try {
    const { db } = await requireAdmin(req);
    const s = new URL(req.url).searchParams.get("status") ?? "open";
    const status = s === "all" || REPORT_STATUSES.includes(s as ReportStatus) ? (s as ReportStatus | "all") : "open";
    const reports = await listReports(db, status);
    return NextResponse.json({ reports }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof NotAdminError) return NextResponse.json({ error: "見つかりません" }, { status: 404 });
    return errorResponse(e);
  }
}
