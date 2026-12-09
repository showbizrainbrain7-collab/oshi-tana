import { NextResponse } from "next/server";
import { normalizeEmail, signUp, tooManyAttempts, validateCredentials } from "@/lib/auth";
import { InputError, parseUsername } from "@/lib/validate";
import { assertSameOrigin, clientKey, errorResponse } from "@/lib/api-helpers";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    if (tooManyAttempts(`signup:${clientKey(req)}`)) {
      return NextResponse.json({ error: "試行回数が多すぎます。しばらくしてからお試しください" }, { status: 429 });
    }
    const b = (await req.json()) as Record<string, unknown>;
    const email = normalizeEmail(typeof b.email === "string" ? b.email : "");
    const password = typeof b.password === "string" ? b.password : "";
    validateCredentials(email, password);
    const username = parseUsername(b.username);
    if (b.agree !== true) throw new InputError("利用規約とプライバシーポリシーへの同意が必要です");

    const { needsConfirmation } = await signUp(email, password, username);
    return NextResponse.json({ ok: true, needsConfirmation }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
