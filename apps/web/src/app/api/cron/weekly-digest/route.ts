import { NextRequest, NextResponse } from "next/server";

/** Stub: wire to Supabase + Resend in production. */
export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret");
  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    ok: true,
    message: "Weekly digest placeholder — connect Supabase alerts + Resend.",
  });
}
