import { NextResponse } from "next/server";
import { signOut } from "@/lib/auth";
import { assertSameOrigin, errorResponse } from "@/lib/api-helpers";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await signOut();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
