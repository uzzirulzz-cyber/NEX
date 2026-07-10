import { NextResponse } from "next/server";

export async function POST() {
  // Auth is stateless (x-user-id header). Client clears its own state.
  return NextResponse.json({ ok: true });
}
