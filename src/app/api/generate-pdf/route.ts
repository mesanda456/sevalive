import { NextRequest, NextResponse } from "next/server";
import { INITIAL_SERVICES } from "@/data/services";
import { generateOfficialFormPdf } from "@/lib/pdfGenerator";
import { PublicService, VerifiedDocItem } from "@/types/sevalive";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const service: PublicService =
      body.service && body.service.id ? body.service : INITIAL_SERVICES[0];
    const formValues: Record<string, string> =
      body.formValues && typeof body.formValues === "object" ? body.formValues : {};
    const documentChecks: VerifiedDocItem[] = Array.isArray(body.documentChecks)
      ? body.documentChecks
      : [];

    const pdfBytes = await generateOfficialFormPdf({
      service,
      formValues,
      documentChecks,
    });

    const filename = `SevaLive_${service.code.replace(/[^A-Za-z0-9-_]/g, "_")}_Packet.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[SevaLive PDF Error]", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json({ error: "Failed to generate PDF packet." }, { status: 500 });
  }
}
