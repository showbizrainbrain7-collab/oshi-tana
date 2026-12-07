// 運営（管理者）向けの処理。権限チェックは DB 側（is_admin() と RLS）でも必ず行われる。
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { InputError } from "./validate";
import { AuthError, requireUser } from "./api-helpers";
import { REPORT_REASONS } from "./report-reasons";

type Db = SupabaseClient;

export const REPORT_STATUSES = ["open", "resolved", "rejected"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** 管理者でなければ「見つからない」扱いにする（管理画面の存在を知らせない） */
export class NotAdminError extends Error {}

export async function isAdmin(db: Db): Promise<boolean> {
  const { data, error } = await db.rpc("is_admin");
  if (error) return false;
  return data === true;
}

export async function requireAdmin(req: Request) {
  const session = await requireUser(req).catch((e) => {
    if (e instanceof AuthError) throw new NotAdminError();
    throw e;
  });
  if (!(await isAdmin(session.db))) throw new NotAdminError();
  return session;
}

/** 通報の「対象」欄（URL・/name・@name・name）から棚のユーザー名を取り出す */
export function usernameFromTarget(target: string): string | null {
  let t = target.trim();
  try {
    if (/^https?:\/\//i.test(t)) t = new URL(t).pathname;
  } catch {
    return null;
  }
  t = t.replace(/^[/@]+/, "").split(/[/?#\s]/)[0]?.toLowerCase() ?? "";
  return /^[a-z0-9_-]{3,30}$/.test(t) ? t : null;
}

export type AdminReport = {
  id: string;
  target: string;
  reason: string;
  reasonLabel: string;
  detail: string;
  email: string | null;
  status: ReportStatus;
  adminNote: string;
  createdAt: string;
  handledAt: string | null;
  /** 対象の棚（見つかったときだけ） */
  shelf: { username: string; displayName: string; hidden: boolean; hiddenReason: string; itemCount: number } | null;
};

type ReportRow = {
  id: string;
  target: string;
  reason: string;
  detail: string;
  email: string | null;
  status: ReportStatus;
  admin_note: string;
  created_at: string;
  handled_at: string | null;
};

export async function listReports(db: Db, status: ReportStatus | "all"): Promise<AdminReport[]> {
  let q = db
    .from("reports")
    .select("id, target, reason, detail, email, status, admin_note, created_at, handled_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status !== "all") q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw new Error(`reports: ${error.message}`);
  const rows = (data ?? []) as ReportRow[];

  // 対象の棚をまとめて読む（管理者は非公開の棚も読める）
  const names = [...new Set(rows.map((r) => usernameFromTarget(r.target)).filter((n): n is string => !!n))];
  const shelves = new Map<string, AdminReport["shelf"]>();
  if (names.length) {
    const { data: sd, error: se } = await db
      .from("shelves")
      .select("username, display_name, hidden, hidden_reason, items(count)")
      .in("username", names);
    if (se) throw new Error(`shelves: ${se.message}`);
    for (const s of (sd ?? []) as {
      username: string;
      display_name: string;
      hidden: boolean;
      hidden_reason: string;
      items: { count: number }[];
    }[]) {
      shelves.set(s.username, {
        username: s.username,
        displayName: s.display_name,
        hidden: s.hidden,
        hiddenReason: s.hidden_reason,
        itemCount: s.items?.[0]?.count ?? 0,
      });
    }
  }

  return rows.map((r) => {
    const name = usernameFromTarget(r.target);
    return {
      id: r.id,
      target: r.target,
      reason: r.reason,
      reasonLabel: REPORT_REASONS.find((x) => x.id === r.reason)?.label ?? r.reason,
      detail: r.detail,
      email: r.email,
      status: r.status,
      adminNote: r.admin_note,
      createdAt: r.created_at,
      handledAt: r.handled_at,
      shelf: name ? (shelves.get(name) ?? null) : null,
    };
  });
}

export async function updateReport(db: Db, id: string, status: unknown, note: unknown) {
  if (!REPORT_STATUSES.includes(status as ReportStatus)) throw new InputError("対応状況が正しくありません");
  const adminNote = typeof note === "string" ? note.trim().slice(0, 1000) : "";
  const { data, error } = await db
    .from("reports")
    .update({
      status,
      admin_note: adminNote,
      handled_at: status === "open" ? null : new Date().toISOString(),
    })
    .eq("id", id)
    .select("id");
  if (error) throw new Error(`report update: ${error.message}`);
  if (!data?.length) throw new InputError("通報が見つかりません");
}

export async function setShelfHidden(db: Db, username: unknown, hide: unknown, reason: unknown) {
  if (typeof username !== "string" || !/^[a-z0-9_-]{3,30}$/.test(username)) throw new InputError("ユーザー名が正しくありません");
  if (typeof hide !== "boolean") throw new InputError("送信内容が正しくありません");
  const r = typeof reason === "string" ? reason.trim().slice(0, 200) : "";
  if (hide && !r) throw new InputError("非公開にする理由を入力してください（棚の持ち主に表示されます）");
  const { error } = await db.rpc("admin_set_shelf_hidden", { uname: username, hide, reason: r });
  if (error?.code === "P0002") throw new InputError("棚が見つかりません");
  if (error) throw new Error(`hide shelf: ${error.message}`);
}
