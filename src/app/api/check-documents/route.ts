import { NextRequest, NextResponse } from "next/server";
import { INITIAL_SERVICES } from "@/data/services";
import { runDocumentPrecheckAgent, UploadedImageDoc } from "@/lib/agents/documentAgent";
import { LanguageCode, PublicService } from "@/types/sevalive";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const serviceId = String(body.serviceId || INITIAL_SERVICES[0].id);
    const services: PublicService[] =
      Array.isArray(body.services) && body.services.length > 0 ? body.services : INITIAL_SERVICES;
    const service = services.find((s) => s.id === serviceId) || INITIAL_SERVICES[0];
    const language: LanguageCode = ["en", "si", "ta"].includes(body.language) ? body.language : "en";
    const images: UploadedImageDoc[] = Array.isArray(body.images) ? body.images : [];
    const demoScenario =
      body.demoScenario === "complete" || body.demoScenario === "missing_mismatch"
        ? body.demoScenario
        : undefined;
    const forceDemo = Boolean(body.forceDemo);

    const result = await runDocumentPrecheckAgent({
      service,
      images,
      language,
      demoScenario,
      forceDemo,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[SevaLive Document Check Error]", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json(
      { error: "Unable to inspect documents. Check your GEMINI_API_KEY or use Demo Mode." },
      { status: 500 }
    );
  }
}
