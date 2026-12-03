import { NextResponse } from "next/server";
import { getGeminiModel, isGeminiConfigured } from "@/lib/geminiClient";

export async function GET() {
  return NextResponse.json({
    geminiConfigured: isGeminiConfigured(),
    model: getGeminiModel(),
    privacyMode: "ephemeral-zero-storage",
  });
}
