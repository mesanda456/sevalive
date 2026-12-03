import { Type } from "@google/genai";
import { getGeminiClient, getGeminiModel } from "@/lib/geminiClient";
import { IntakeAgentResponse, LanguageCode, PublicService } from "@/types/sevalive";

interface IntakeInput {
  queryText?: string;
  audioBase64?: string;
  audioMimeType?: string;
  preferredLanguage: LanguageCode;
  services: PublicService[];
  forceDemo?: boolean;
}

function matchServiceByKeywords(text: string, services: PublicService[]): PublicService {
  const lower = text.toLowerCase();
  let best = services[0];
  let bestScore = -1;

  for (const svc of services) {
    let score = 0;
    for (const kw of svc.keywords) {
      if (lower.includes(kw.toLowerCase())) score += 2;
    }
    if (lower.includes(svc.title.en.toLowerCase())) score += 3;
    if (lower.includes(svc.code.toLowerCase())) score += 3;
    if (score > bestScore) {
      bestScore = score;
      best = svc;
    }
  }
  return best;
}

function detectDemoLanguage(text: string, fallback: LanguageCode): string {
  if (/[\u0D80-\u0DFF]/.test(text)) return "Sinhala (සිංහල)";
  if (/[\u0B80-\u0BFF]/.test(text)) return "Tamil (தமிழ்)";
  if (/(uppanna|daruwa|ganna|mata|sahathike|hadunumpatha|gaman|balapathraya|mona|one)/i.test(text)) {
    return "Singlish (Code-Mixed Sinhala-English)";
  }
  if (/(enakku|pirappu|venum|thevai|sandrithal|edukkanum|enna)/i.test(text)) {
    return "Tanglish (Code-Mixed Tamil-English)";
  }
  if (fallback === "si") return "Sinhala (සිංහල)";
  if (fallback === "ta") return "Tamil (தமிழ்)";
  return "English";
}

function runDemoIntake(input: IntakeInput): IntakeAgentResponse {
  const query =
    input.queryText?.trim() ||
    (input.audioBase64
      ? "Mata mage daruwage uppanna sahathike copy ekak ganna one"
      : "I need a certified copy of a birth certificate");

  const svc = matchServiceByKeywords(query, input.services);
  const detectedLang = detectDemoLanguage(query, input.preferredLanguage);
  const langKey: LanguageCode =
    detectedLang.includes("Sinhala") || detectedLang.includes("Singlish")
      ? "si"
      : detectedLang.includes("Tamil") || detectedLang.includes("Tanglish")
        ? "ta"
        : input.preferredLanguage;

  const mandatoryDocs = svc.requiredDocuments
    .filter((d) => d.mandatory)
    .map((d) => d.name[langKey])
    .join(", ");

  const replies: Record<LanguageCode, { reply: string; spoken: string; questions: string[] }> = {
    en: {
      reply: `I matched your request to **${svc.title.en} (${svc.code})** handled by the ${svc.department.en}.\n\n**Required documents:** ${mandatoryDocs}.\n**Official Fee:** ${svc.feeLkr}.\n**Processing Time:** ${svc.processingTime.en}.\n\nUse Step 2 below to hold your documents up to the camera (or upload photos) so I can verify everything is complete and auto-fill ${svc.code} before you leave home.`,
      spoken: `I found ${svc.title.en}, form ${svc.code}. The fee is ${svc.feeLkr}. Before going to the office, please show me your documents in Step 2 so I can check nothing is missing.`,
      questions: [
        `Are you applying for yourself or on behalf of a family member?`,
        `Do you already have all mandatory documents ready to pre-check with the camera?`,
      ],
    },
    si: {
      reply: `ඔබගේ අවශ්‍යතාවය **${svc.title.si} (${svc.code})** සේවාවට ගැළපේ (${svc.department.si}).\n\n**අවශ්‍ය ප්‍රධාන ලේඛන:** ${mandatoryDocs}.\n**රජයේ ගාස්තුව:** ${svc.feeLkr}.\n**ගතවන කාලය:** ${svc.processingTime.si}.\n\nකාර්යාලයට යාමට පෙර පහත 2 වන පියවරේදී ඔබ සතු ලේඛන කැමරාවට පෙන්වන්න (හෝ ඡායාරූප එක් කරන්න). අඩුපාඩු පරීක්ෂා කර ${svc.code} පෝරමය ස්වයංක්‍රීයව පුරවා දෙන්නම්.`,
      spoken: `ඔබට අවශ්‍ය වන්නේ ${svc.title.si} සේවාවයි. පෝරම අංකය ${svc.code}. නිවසින් පිටවීමට පෙර ඔබේ ලේඛන දෙවන පියවරේදී කැමරාවට පෙන්වා පරීක්ෂා කරගන්න.`,
      questions: [
        "මෙය ඔබ වෙනුවෙන්ද නැතිනම් දරුවෙකු/පවුලේ අයෙකු වෙනුවෙන්ද?",
        "ඔබ සතු ලේඛන දැන් කැමරාවෙන් පෙර-පරීක්ෂා කිරීමට සූදානම්ද?",
      ],
    },
    ta: {
      reply: `உங்கள் கோரிக்கை **${svc.title.ta} (${svc.code})** சேவையுடன் பொருந்துகிறது (${svc.department.ta}).\n\n**தேவையான முக்கிய ஆவணங்கள்:** ${mandatoryDocs}.\n**அரச கட்டணம்:** ${svc.feeLkr}.\n**எடுக்கும் நேரம்:** ${svc.processingTime.ta}.\n\nஅலுவலகத்திற்குச் செல்லும் முன் கீழே உள்ள படி 2-ல் உங்கள் ஆவணங்களை கேமராவில் காட்டுங்கள். குறைபாடுகள் ஏதேனும் இருந்தால் முன்கூட்டியே தெரிவித்து ${svc.code} படிவத்தை நிரப்பித் தருவேன்.`,
      spoken: `உங்கள் கோரிக்கை ${svc.title.ta}, படிவம் ${svc.code}. அலுவலகத்திற்குச் செல்லும் முன் படி இரண்டில் உங்கள் ஆவணங்களை சரிபார்க்கவும்.`,
      questions: [
        "இதை உங்களுக்காகவா அல்லது குடும்ப உறுப்பினருக்காகவா விண்ணப்பிக்கிறீர்கள்?",
        "உங்களிடம் உள்ள ஆவணங்களை இப்போது கேமரா மூலம் சரிபார்க்கத் தயாரா?",
      ],
    },
  };

  const chosen = replies[langKey];

  return {
    mode: "demo",
    modelUsed: "Demo Simulator (Add GEMINI_API_KEY for Gemini 2.5 Flash)",
    detectedLanguage: detectedLang,
    transcript: input.audioBase64 ? query : undefined,
    matchedServiceId: svc.id,
    confidence: 0.96,
    assistantReply: chosen.reply,
    spokenSummary: chosen.spoken,
    clarifyingQuestions: chosen.questions,
    nextAction: `Proceed to Step 2 to pre-check documents for ${svc.code}`,
    privacyNotice: "Ephemeral session — audio and queries are never saved to any database.",
  };
}

export async function runIntakeAgent(input: IntakeInput): Promise<IntakeAgentResponse> {
  const ai = input.forceDemo ? null : getGeminiClient();
  if (!ai) {
    return runDemoIntake(input);
  }

  const model = getGeminiModel();
  const catalogContext = input.services
    .map(
      (s) =>
        `ID: ${s.id} | Code: ${s.code} | Title(EN): ${s.title.en} | Title(SI): ${s.title.si} | Title(TA): ${s.title.ta} | Fee: ${s.feeLkr} | Docs: ${s.requiredDocuments
          .map((d) => `${d.name.en}${d.mandatory ? " (Mandatory)" : " (Optional)"}`)
          .join("; ")}`
    )
    .join("\n");

  const systemPrompt = `You are SevaLive's Multilingual Citizen Intake Agent for Sri Lankan public services.
Your job:
1. Understand citizen requests in English, Sinhala, Tamil, Singlish (Romanized Sinhala), or Tanglish (Romanized Tamil) — from either text or audio.
2. Match the request to the closest Sri Lankan public service ID from the catalog below.
3. Reply warmly, clearly, and simply in the SAME language the citizen used (or preferred language: ${input.preferredLanguage}). If the citizen used Singlish, respond in clear natural Sinhala (or easy Sinhala + English terms). If Tanglish, respond in clear Tamil.
4. Explain exact required documents, fees, and office location, and invite them to use Step 2 (Camera Document Pre-Check) so they don't waste a trip.
5. Also generate a short 2-sentence spokenSummary suitable for voice read-aloud for elderly/non-tech-savvy citizens.

OFFICIAL SERVICE CATALOG:
${catalogContext}`;

  const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];

  if (input.audioBase64 && input.audioMimeType) {
    parts.push({
      inlineData: {
        data: input.audioBase64,
        mimeType: input.audioMimeType,
      },
    });
    parts.push({
      text: "Transcribe what the citizen asked in this audio (include it in transcript), detect their language, match the Sri Lankan public service, and answer helpfully.",
    });
  } else {
    parts.push({
      text: `Citizen request: "${input.queryText || ""}"`,
    });
  }

  const response = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedLanguage: { type: Type.STRING },
          transcript: { type: Type.STRING },
          matchedServiceId: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          assistantReply: { type: Type.STRING },
          spokenSummary: { type: Type.STRING },
          clarifyingQuestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          nextAction: { type: Type.STRING },
        },
        required: [
          "detectedLanguage",
          "matchedServiceId",
          "confidence",
          "assistantReply",
          "spokenSummary",
          "clarifyingQuestions",
          "nextAction",
        ],
      },
    },
  });

  const parsed = JSON.parse(response.text || "{}");
  const validService = input.services.find((s) => s.id === parsed.matchedServiceId);

  return {
    mode: "live-gemini",
    modelUsed: model,
    detectedLanguage: parsed.detectedLanguage || input.preferredLanguage,
    transcript: parsed.transcript || undefined,
    matchedServiceId: validService ? validService.id : input.services[0].id,
    confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.9,
    assistantReply: parsed.assistantReply || "Service matched. Please proceed to Step 2.",
    spokenSummary: parsed.spokenSummary || parsed.assistantReply || "",
    clarifyingQuestions: Array.isArray(parsed.clarifyingQuestions) ? parsed.clarifyingQuestions : [],
    nextAction: parsed.nextAction || "Proceed to Step 2 to verify your documents.",
    privacyNotice: "Processed ephemerally via Gemini API — zero citizen audio or text stored.",
  };
}
