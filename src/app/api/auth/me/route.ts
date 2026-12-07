import { connection, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getMyShelf } from "@/lib/store";
import { isAdmin } from "@/lib/admin";

// ヘッダーの表示切り替え用：ログイン中なら メールアドレスと棚のユーザー名 を返す
export async function GET() {
  await connection(); // ログイン状態はリクエストごとに違うので、ビルド時に作り置きしない
  const headers = { "Cache-Control": "no-store" };
  try {
    const { user, db } = await getSession();
    if (!user) return NextResponse.json({ user: null }, { headers });
    const [shelf, admin] = await Promise.all([getMyShelf(db, user.id), isAdmin(db)]);
    return NextResponse.json({ user: { email: user.email, username: shelf?.username ?? null, isAdmin: admin } }, { headers });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ user: null }, { headers });
  }
}
