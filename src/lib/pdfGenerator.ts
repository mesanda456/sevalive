import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { PublicService, VerifiedDocItem } from "@/types/sevalive";

interface GeneratePdfInput {
  service: PublicService;
  formValues: Record<string, string>;
  documentChecks?: VerifiedDocItem[];
}

function sanitizeAscii(text: string): string {
  // Standard PDF Helvetica supports WinAnsi; strip non-WinAnsi glyphs cleanly so pdf-lib never throws
  return (text || "")
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function generateOfficialFormPdf(input: GeneratePdfInput): Promise<Uint8Array> {
  const { service, formValues, documentChecks = [] } = input;
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const blue = rgb(0.1, 0.45, 0.91);
  const dark = rgb(0.08, 0.12, 0.2);
  const muted = rgb(0.38, 0.44, 0.53);
  const lightBg = rgb(0.95, 0.97, 1);
  const border = rgb(0.84, 0.88, 0.94);
  const green = rgb(0.08, 0.5, 0.24);
  const amber = rgb(0.76, 0.41, 0.04);
  const red = rgb(0.75, 0.14, 0.14);

  // Header Banner
  page.drawRectangle({
    x: 36,
    y: height - 110,
    width: width - 72,
    height: 74,
    color: blue,
  });

  page.drawText("DEMOCRATIC SOCIALIST REPUBLIC OF SRI LANKA  |  SEVALIVE PRE-FILLED PACKET", {
    x: 50,
    y: height - 56,
    size: 8.5,
    font: fontBold,
    color: rgb(0.82, 0.91, 1),
  });

  page.drawText(sanitizeAscii(`${service.title.en} (${service.code})`), {
    x: 50,
    y: height - 76,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(sanitizeAscii(`${service.department.en}  •  Ref: ${service.circularRef}`), {
    x: 50,
    y: height - 94,
    size: 8.8,
    font: fontRegular,
    color: rgb(0.92, 0.95, 1),
  });

  let y = height - 134;

  // Quick Metadata Box
  page.drawRectangle({
    x: 36,
    y: y - 44,
    width: width - 72,
    height: 44,
    color: lightBg,
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText(sanitizeAscii(`Official Fee: ${service.feeLkr}`), {
    x: 48,
    y: y - 18,
    size: 9,
    font: fontBold,
    color: dark,
  });
  page.drawText(sanitizeAscii(`Office: ${service.officeLocation}`), {
    x: 48,
    y: y - 34,
    size: 8.5,
    font: fontRegular,
    color: muted,
  });

  y -= 66;

  // Section 1: Pre-Filled Application Fields
  page.drawText("1. PRE-FILLED APPLICATION DETAILS (REVIEW & SIGN AT COUNTER)", {
    x: 36,
    y,
    size: 10.5,
    font: fontBold,
    color: blue,
  });
  y -= 8;
  page.drawLine({
    start: { x: 36, y },
    end: { x: width - 36, y },
    thickness: 1,
    color: border,
  });
  y -= 18;

  for (const field of service.formFields) {
    if (y < 230) break;
    const val = sanitizeAscii(formValues[field.key] || "_______________________________");
    page.drawText(sanitizeAscii(`${field.label}${field.required ? " *" : ""}`), {
      x: 42,
      y,
      size: 8.8,
      font: fontBold,
      color: muted,
    });
    page.drawText(val.slice(0, 62), {
      x: 250,
      y,
      size: 9.5,
      font: fontRegular,
      color: dark,
    });
    page.drawLine({
      start: { x: 42, y: y - 6 },
      end: { x: width - 42, y: y - 6 },
      thickness: 0.5,
      color: rgb(0.92, 0.94, 0.96),
    });
    y -= 22;
  }

  y -= 10;

  // Section 2: Pre-Check Document Checklist
  page.drawText("2. DOCUMENT READINESS CHECKLIST (BRING ORIGINALS TO OFFICE)", {
    x: 36,
    y,
    size: 10.5,
    font: fontBold,
    color: blue,
  });
  y -= 8;
  page.drawLine({
    start: { x: 36, y },
    end: { x: width - 36, y },
    thickness: 1,
    color: border,
  });
  y -= 18;

  for (const req of service.requiredDocuments) {
    if (y < 140) break;
    const match = documentChecks.find((c) => c.requirementId === req.id);
    const status = match?.status || "pending";
    const statusLabel =
      status === "verified"
        ? "[VERIFIED]"
        : status === "warning"
          ? "[CHECK]"
          : status === "missing"
            ? "[MISSING]"
            : "[ ]";
    const statusColor =
      status === "verified" ? green : status === "warning" ? amber : status === "missing" ? red : muted;

    page.drawText(statusLabel, {
      x: 42,
      y,
      size: 8.5,
      font: fontBold,
      color: statusColor,
    });
    page.drawText(sanitizeAscii(req.name.en).slice(0, 74), {
      x: 112,
      y,
      size: 9,
      font: fontBold,
      color: dark,
    });
    y -= 13;
    const noteLine = sanitizeAscii(match?.notes || req.description.en).slice(0, 92);
    page.drawText(noteLine, {
      x: 112,
      y,
      size: 8,
      font: fontRegular,
      color: muted,
    });
    y -= 18;
  }

  y -= 8;

  // Section 3: Office Counter Steps
  if (y > 110) {
    page.drawText("3. OFFICE COUNTER ROUTE", {
      x: 36,
      y,
      size: 10.5,
      font: fontBold,
      color: blue,
    });
    y -= 16;

    for (const step of service.steps) {
      if (y < 75) break;
      const line = sanitizeAscii(
        `Step ${step.stepNumber} (${step.counter} ~${step.estimatedMinutes}m): ${step.action.en}`
      );
      page.drawText(line.slice(0, 96), {
        x: 42,
        y,
        size: 8.5,
        font: fontRegular,
        color: dark,
      });
      y -= 15;
    }
  }

  // Signature & Privacy Footer
  page.drawLine({
    start: { x: 36, y: 66 },
    end: { x: 220, y: 66 },
    thickness: 0.8,
    color: dark,
  });
  page.drawText("Applicant Signature", { x: 36, y: 54, size: 8, font: fontRegular, color: muted });

  page.drawLine({
    start: { x: 360, y: 66 },
    end: { x: width - 36, y: 66 },
    thickness: 0.8,
    color: dark,
  });
  page.drawText("Date", { x: 360, y: 54, size: 8, font: fontRegular, color: muted });

  page.drawText(
    "Generated by SevaLive (Google AI Hackathon Prototype)  •  Privacy-by-Design: Zero personal data stored on servers.",
    {
      x: 36,
      y: 28,
      size: 7.5,
      font: fontRegular,
      color: muted,
    }
  );

  return pdfDoc.save();
}
