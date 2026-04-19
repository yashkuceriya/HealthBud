import { renderToBuffer } from "@react-pdf/renderer";
import React from "react";
import { WellnessObservationDocument, type ObservationPdfProps } from "./WellnessObservationPdf.js";

const DEFAULT_DISCLAIMER =
  "This document summarizes wellness observations from self-tracked signals. It is not medical advice and does not replace care from a qualified professional.";

export function buildObservationPayload(
  partial: Partial<ObservationPdfProps>,
): ObservationPdfProps {
  return {
    recipientName: partial.recipientName ?? "Care team",
    subjectName: partial.subjectName ?? "Participant",
    dateRange: partial.dateRange ?? "",
    summaryLines: partial.summaryLines ?? [],
    metricsTable: partial.metricsTable ?? [],
    disclaimer: partial.disclaimer ?? DEFAULT_DISCLAIMER,
  };
}

/** Render PDF to buffer for email attachment or signed URL upload. */
export async function renderWellnessObservationPdf(
  props: ObservationPdfProps,
): Promise<Buffer> {
  const doc = (
    <WellnessObservationDocument {...buildObservationPayload(props)} />
  );
  return renderToBuffer(doc);
}

export type SendEmailOptions = {
  resendApiKey: string;
  from: string;
  to: string;
  subject: string;
  textBody: string;
  pdfBuffer?: Buffer;
  filename?: string;
};

/** Send via Resend REST API (no SDK required). */
export async function sendWellnessObservationEmail(
  opts: SendEmailOptions,
): Promise<{ id?: string }> {
  const { resendApiKey, from, to, subject, textBody, pdfBuffer, filename } =
    opts;
  const body: Record<string, unknown> = {
    from,
    to: [to],
    subject,
    text: textBody,
  };
  if (pdfBuffer) {
    body.attachments = [
      {
        filename: filename ?? "wellness-observation.pdf",
        content: pdfBuffer.toString("base64"),
      },
    ];
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Resend error ${res.status}: ${err}`);
  }
  return res.json() as Promise<{ id?: string }>;
}
