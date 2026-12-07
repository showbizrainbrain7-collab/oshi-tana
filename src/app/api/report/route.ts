import { NextResponse } from "next/server";
import { InputError } from "@/lib/validate";
import { saveReport } from "@/lib/store";
import { REPORT_REASONS } from "@/lib/report-reasons";
import { assertSameOrigin, clientKey, errorResponse } from "@/lib/api-helpers";

// 連続送信を防ぐ簡易制限（同じ送信元から10分に5回まで）
const hits = new Map<string, number[]>();
function rateLimited(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(key, list);
  return list.length > 5;
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    if (rateLimited(clientKey(req))) {
      return NextResponse.json({ error: "送信回数が多すぎます。しばらくしてからお試しください" }, { status: 429 });
    }
    const b = (await req.json()) as Record<string, unknown>;
    // ボット対策のおとり欄。人には見えないので、入っていたら受け付けたふりをして捨てる
    if (typeof b.website === "string" && b.website) return NextResponse.json({ ok: true });

    const target = typeof b.target === "string" ? b.target.trim().slice(0, 200) : "";
    const reason = typeof b.reason === "string" ? b.reason : "";
    const detail = typeof b.detail === "string" ? b.detail.trim().slice(0, 2000) : "";
    const email = typeof b.email === "string" ? b.email.trim().slice(0, 200) : "";
    if (!target) throw new InputError("報告する棚のURLまたはユーザー名を入力してください");
    if (!REPORT_REASONS.some((r) => r.id === reason)) throw new InputError("理由を選んでください");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError("メールアドレスの形が正しくありません");

    await saveReport({ target, reason, detail, email: email || null });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
