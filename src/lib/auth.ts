// ログイン（Supabase Auth 版）。
// パスワードの保存・ログイン状態の管理・確認メール・再設定メールは Supabase に任せる。
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SessionUser } from "./types";
import { InputError } from "./validate";
import { createPublicClient, createUserClient } from "./supabase/server";
import { removeAllImages } from "./store";

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateCredentials(email: string, password: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    throw new InputError("メールアドレスの形が正しくありません");
  }
  validatePassword(password);
}

export function validatePassword(password: string) {
  if (password.length < 8) throw new InputError("パスワードは8文字以上にしてください");
  if (password.length > 72) throw new InputError("パスワードは72文字以内にしてください");
}

function siteUrl() {
  return process.env.SITE_URL ?? "http://localhost:8250";
}

/** ログイン中のユーザーと、その人として DB を触るクライアント */
export async function getSession(): Promise<{ user: SessionUser | null; db: SupabaseClient }> {
  const db = await createUserClient();
  // getUser() は Supabase のサーバーに問い合わせて本物か確かめる（Cookie の中身をそのまま信じない）
  const { data } = await db.auth.getUser();
  const u = data.user;
  return { user: u ? { id: u.id, email: u.email ?? "" } : null, db };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  return (await getSession()).user;
}

/**
 * 新規登録。棚は DB のトリガーが同時に作る。
 * @returns needsConfirmation = 確認メールのリンクを押すまでログインできない
 */
export async function signUp(email: string, password: string, username: string) {
  // 先にユーザー名の空きを確かめる（トリガーでも確かめるが、分かりやすいエラーを出すため）
  const { data: taken, error: rpcError } = await createPublicClient().rpc("username_taken", { uname: username });
  if (rpcError) throw new Error(rpcError.message);
  if (taken) throw new InputError("このユーザー名はすでに使われています");

  const db = await createUserClient();
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: { data: { username }, emailRedirectTo: `${siteUrl()}/auth/confirm?next=/editor` },
  });
  if (error) {
    if (error.code === "weak_password") throw new InputError("このパスワードは使えません。もっと推測されにくいものにしてください");
    if (error.code === "over_email_send_rate_limit") throw new InputError("メールの送信回数が上限に達しました。しばらくしてからお試しください");
    if (error.code === "user_already_exists") throw new InputError("このメールアドレスはすでに登録されています");
    // ユーザー名が直前に取られた場合など、トリガーで失敗したとき
    if (error.message?.includes("Database error")) throw new InputError("このユーザー名はすでに使われています");
    throw new Error(`signUp failed: ${error.code} ${error.message}`);
  }
  // 確認メールが必要な設定では、すでに登録済みのメールでもエラーにせず同じ応答にする（登録の有無を漏らさない）
  return { needsConfirmation: !data.session };
}

export async function signIn(email: string, password: string): Promise<boolean> {
  const db = await createUserClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (!error) return true;
  if (error.code === "email_not_confirmed") {
    throw new InputError("メールアドレスの確認がまだです。届いたメールのリンクを押してください");
  }
  return false;
}

export async function signOut() {
  const db = await createUserClient();
  await db.auth.signOut({ scope: "local" });
}

/** パスワード再設定メールを送る（登録の有無に関わらず同じ応答にする） */
export async function requestPasswordReset(email: string) {
  const db = await createUserClient();
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reset-password`,
  });
  if (error && error.code === "over_email_send_rate_limit") {
    throw new InputError("メールの送信回数が上限に達しました。しばらくしてからお試しください");
  }
  if (error) console.error("resetPasswordForEmail", error.code, error.message);
}

/** メールのリンク（token_hash）を確かめてログイン状態にする */
export async function verifyEmailLink(tokenHash: string, type: "email" | "recovery" | "signup") {
  const db = await createUserClient();
  const { error } = await db.auth.verifyOtp({ token_hash: tokenHash, type });
  return !error;
}

/** ログイン中の本人のパスワードを変える（再設定リンクから来たときも使う） */
export async function updatePassword(password: string) {
  validatePassword(password);
  const { user, db } = await getSession();
  if (!user) throw new InputError("リンクの有効期限が切れています。もう一度再設定メールを送ってください");
  const { error } = await db.auth.updateUser({ password });
  if (error?.code === "same_password") throw new InputError("今と同じパスワードは使えません");
  if (error?.code === "weak_password") throw new InputError("このパスワードは使えません。もっと推測されにくいものにしてください");
  if (error) throw new Error(`updateUser failed: ${error.code} ${error.message}`);
}

/** 退会：画像 → アカウント（棚・アイテム・価格メモは DB が連鎖して消す）の順に消す */
export async function deleteMyAccount() {
  const { user, db } = await getSession();
  if (!user) throw new InputError("ログインしてください");
  await removeAllImages(db, user.id);
  const { error } = await db.rpc("delete_my_account");
  if (error) throw new Error(`delete_my_account failed: ${error.message}`);
  await db.auth.signOut({ scope: "local" });
}

// ---------- 総当たり対策（Supabase 側の制限に加えて、アプリでも回数を数える） ----------

const attempts = new Map<string, number[]>();
/** 同じ相手からの試行が多すぎれば true（15分に10回まで） */
export function tooManyAttempts(key: string) {
  const now = Date.now();
  const list = (attempts.get(key) ?? []).filter((t) => now - t < 15 * 60_000);
  list.push(now);
  attempts.set(key, list);
  return list.length > 10;
}

// ログインは「失敗した回数」だけを数える（正しくログインした人を締め出さないため）
const failures = new Map<string, number[]>();
const recent = (key: string) => (failures.get(key) ?? []).filter((t) => Date.now() - t < 15 * 60_000);
/** 15分以内に10回失敗していれば true */
export function loginLocked(key: string) {
  return recent(key).length >= 10;
}
export function recordLoginFailure(key: string) {
  failures.set(key, [...recent(key), Date.now()]);
}
export function clearLoginFailures(key: string) {
  failures.delete(key);
}
