import { renderWellnessObservationPdf, sendWellnessObservationEmail } from "@healthbud/alerting";
import { NextRequest, NextResponse } from "next/server";

/** Email wellness observation PDF via Resend (optional RESEND_API_KEY). */
export async function POST(req: NextRequest) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM ?? "HealthBud <onboarding@resend.dev>";
  if (!key) {
    return NextResponse.json(
      { error: "RESEND_API_KEY not configured" },
      { status: 501 },
    );
  }
  const body = await req.json();
  const pdfBuffer = await renderWellnessObservationPdf({
    recipientName: body.recipientName ?? "Care team",
    subjectName: body.subjectName ?? "Participant",
    dateRange: body.dateRange ?? "",
    summaryLines: body.summaryLines ?? [],
    metricsTable: body.metricsTable ?? [],
    disclaimer: body.disclaimer,
  });
  const r = await sendWellnessObservationEmail({
    resendApiKey: key,
    from,
    to: body.to,
    subject: body.subject ?? "Wellness observation summary",
    textBody:
      body.textBody ??
      "Please find a wellness observation summary attached. This is informational and not medical advice.",
    pdfBuffer,
  });
  return NextResponse.json(r);
}
