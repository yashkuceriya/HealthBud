import {
  buildObservationPayload,
  renderWellnessObservationPdf,
} from "@healthbud/alerting";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const payload = buildObservationPayload({
    recipientName: body.recipientName,
    subjectName: body.subjectName,
    dateRange: body.dateRange,
    summaryLines: body.summaryLines ?? [],
    metricsTable: body.metricsTable ?? [],
    disclaimer: body.disclaimer,
  });
  const buf = await renderWellnessObservationPdf(payload);
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="wellness-observation.pdf"',
    },
  });
}
