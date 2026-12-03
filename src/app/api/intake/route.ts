import { NextRequest, NextResponse } from "next/server";
import { INITIAL_SERVICES } from "@/data/services";
import { runIntakeAgent } from "@/lib/agents/intakeAgent";
import { LanguageCode, PublicService } from "@/types/sevalive";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const queryText = typeof body.queryText === "string" ? body.queryText : "";
    const audioBase64 = typeof body.audioBase64 === "string" ? body.audioBase64 : undefined;
    const audioMimeType = typeof body.audioMimeType === "string" ? body.audioMimeType : undefined;
    const preferredLanguage: LanguageCode = ["en", "si", "ta"].includes(body.preferredLanguage)
      ? body.preferredLanguage
      : "en";
    const services: PublicService[] =
      Array.isArray(body.services) && body.services.length > 0 ? body.services : INITIAL_SERVICES;
    const forceDemo = Boolean(body.forceDemo);

    const result = await runIntakeAgent({
      queryText,
      audioBase64,
      audioMimeType,
      preferredLanguage,
      services,
      forceDemo,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[SevaLive Intake Error]", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json(
      { error: "Unable to process intake request. Please check your Gemini API key or switch to Demo Mode." },
      { status: 500 }
    );
  }
}
