import { NextRequest, NextResponse } from "next/server";
import { runCircularIngestionAgent } from "@/lib/agents/circularAgent";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const circularText = typeof body.circularText === "string" ? body.circularText.trim() : "";
    if (circularText.length < 20) {
      return NextResponse.json(
        { error: "Please paste at least a short government circular paragraph (20+ characters)." },
        { status: 400 }
      );
    }

    const result = await runCircularIngestionAgent({
      circularText,
      forceDemo: Boolean(body.forceDemo),
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[SevaLive Circular Parse Error]", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json(
      { error: "Failed to parse circular text. Check your GEMINI_API_KEY or try Demo Mode." },
      { status: 500 }
    );
  }
}
