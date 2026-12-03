import { Type } from "@google/genai";
import { getGeminiClient, getGeminiModel } from "@/lib/geminiClient";
import { maskExtractedFields } from "@/lib/privacy";
import { DocumentCheckResponse, LanguageCode, PublicService, VerifiedDocItem } from "@/types/sevalive";

export interface UploadedImageDoc {
  name: string;
  base64: string;
  mimeType: string;
}

interface DocumentCheckInput {
  service: PublicService;
  images: UploadedImageDoc[];
  language: LanguageCode;
  demoScenario?: "complete" | "missing_mismatch";
  forceDemo?: boolean;
}

function runDemoDocumentCheck(input: DocumentCheckInput): DocumentCheckResponse {
  const { service, images, demoScenario } = input;
  const isMissingScenario =
    demoScenario === "missing_mismatch" ||
    (demoScenario !== "complete" && images.length < service.requiredDocuments.filter((d) => d.mandatory).length);

  const checks: VerifiedDocItem[] = service.requiredDocuments.map((req, idx) => {
    if (idx === 0) {
      return {
        requirementId: req.id,
        requirementName: req.name[input.language],
        status: "verified",
        detectedDocument: images[0]?.name || "Sri Lankan National Identity Card (NIC)",
        notes: "Clear, legible image. Identity details extracted successfully with high confidence.",
        confidence: 0.97,
      };
    }
    if (idx === 1) {
      if (isMissingScenario && images.length < 2) {
        return {
          requirementId: req.id,
          requirementName: req.name[input.language],
          status: "missing",
          detectedDocument: "Not provided",
          notes: `Missing mandatory item! Common mistake caught before your trip: ${req.commonMistake}`,
          confidence: 0.99,
        };
      }
      return {
        requirementId: req.id,
        requirementName: req.name[input.language],
        status: isMissingScenario ? "warning" : "verified",
        detectedDocument: images[1]?.name || req.name.en,
        notes: isMissingScenario
          ? `Detected document, but check carefully: ${req.commonMistake}`
          : "Verified against official circular requirements. Seal and key fields legible.",
        confidence: isMissingScenario ? 0.84 : 0.94,
      };
    }
    return {
      requirementId: req.id,
      requirementName: req.name[input.language],
      status: req.mandatory ? (isMissingScenario ? "missing" : "verified") : "warning",
      detectedDocument: images[idx]?.name || (req.mandatory ? "Not provided" : "Optional — bring if applicable"),
      notes: req.mandatory
        ? isMissingScenario
          ? `Missing mandatory document. Please obtain this before visiting the office: ${req.commonMistake}`
          : "Verified and ready."
        : `Optional document: ${req.description[input.language]}`,
      confidence: 0.91,
    };
  });

  // Realistic Sri Lankan sample extracted fields per service
  const sampleFieldsByService: Record<string, Record<string, string>> = {
    "birth-certificate-copy": {
      fullName: "Kavindu Sandaruwan Perera",
      dateOfBirth: "2018-05-14",
      birthDistrict: "Colombo / Maharagama DS Division",
      registrationNumber: "4512 / 2018",
      applicantName: "Nimal Bandara Perera",
      applicantNic: "198812345678",
      copiesRequested: "2",
      contactPhone: "077-4528190",
    },
    "nic-replacement": {
      fullName: "Saman Kumara Silva",
      previousNic: "912345678V",
      dateOfBirth: "1991-08-22",
      permanentAddress: "No. 42, Temple Road, Peradeniya, Kandy",
      gnDivision: "245A - Gangawata Korale",
      reason: "Lost NIC (Police extract attached)",
      icaoReceiptNo: "ICAO-2025-8821",
      contactPhone: "071-9876543",
    },
    "passport-application": {
      surname: "Fernando",
      otherNames: "Dilshan Bandara",
      nicNumber: "199512345678",
      dateOfBirth: "1995-03-19",
      permanentAddress: "No. 15, Galle Road, Panadura",
      serviceType: "One-Day Service",
      profession: "Software Engineer",
      contactPhone: "077-5551234",
    },
    "gn-residence-cert": {
      fullName: "Amaya Dilrukshi Jayasinghe",
      nicNumber: "200156789012",
      currentAddress: "No. 88, Peradeniya Road, Kandy",
      yearsAtAddress: "6 years",
      purpose: "University Bursary Application",
      addressedTo: "Senior Assistant Registrar, University of Peradeniya",
    },
  };

  const extractedFields: Record<string, string> = {};
  const defaults = sampleFieldsByService[service.id] || {};
  for (const f of service.formFields) {
    extractedFields[f.key] = defaults[f.key] || f.placeholder.replace(/^e\.g\.,\s*/i, "");
  }

  const { maskedFields, totalMasked } = maskExtractedFields(extractedFields);
  const missingCount = checks.filter((c) => c.status === "missing").length;
  const warningCount = checks.filter((c) => c.status === "warning").length;

  const readinessScore = Math.max(25, 100 - missingCount * 30 - warningCount * 10);
  const verdict =
    missingCount > 0 ? "missing_items" : warningCount > 0 && isMissingScenario ? "needs_correction" : "ready_to_visit";

  const mismatches = isMissingScenario
    ? [
        `Potential trip-blocker caught: ${
          service.requiredDocuments[1]?.commonMistake ||
          "Verify exact surname spelling matches across your NIC and Birth Certificate."
        }`,
      ]
    : [];

  return {
    mode: "demo",
    modelUsed: "Demo Vision Simulator (Add GEMINI_API_KEY for Gemini 2.5 Flash Vision)",
    serviceId: service.id,
    readinessScore,
    tripSavedVerdict: verdict,
    summary:
      verdict === "ready_to_visit"
        ? `All mandatory documents for ${service.code} look ready! Your fields have been auto-filled into Step 3 so you can download and print your form.`
        : `Hold on — SevaLive caught ${missingCount} missing item(s) before you leave home. Review the highlighted items below to avoid a wasted trip to the office.`,
    documentChecks: checks,
    mismatches,
    extractedFields,
    maskedPreviewFields: maskedFields,
    piiMaskedCount: totalMasked,
  };
}

export async function runDocumentPrecheckAgent(input: DocumentCheckInput): Promise<DocumentCheckResponse> {
  const ai = input.forceDemo ? null : getGeminiClient();
  if (!ai || input.images.length === 0) {
    return runDemoDocumentCheck(input);
  }

  const model = getGeminiModel();
  const reqList = input.service.requiredDocuments
    .map(
      (d) =>
        `- id: "${d.id}" | name: "${d.name.en}" | mandatory: ${d.mandatory} | desc: "${d.description.en}" | commonMistake: "${d.commonMistake}"`
    )
    .join("\n");

  const fieldList = input.service.formFields
    .map((f) => `- key: "${f.key}" | label: "${f.label}" | required: ${f.required}`)
    .join("\n");

  const systemPrompt = `You are SevaLive's Vision Document Pre-Check Agent for Sri Lankan government services.
Service: ${input.service.title.en} (${input.service.code}) — ${input.service.department.en}
Circular Reference: ${input.service.circularRef}

Your tasks:
1. Carefully inspect every citizen document image provided (NIC, birth certificate, utility bill, passport, studio slip, police report, etc.).
2. Evaluate EACH required document below and mark status as "verified", "warning", or "missing".
3. Spot real trip-blockers: blurry text, missing mandatory items, expired dates (>6 months for police reports / studio slips), or name/address mismatches between documents.
4. Extract form field values accurately from the visible documents for the form keys listed below. Never invent PII — leave a key as "" if not visible.
5. Respond in language code "${input.language}" for summary and notes (use clear, reassuring, simple wording).

REQUIRED DOCUMENTS:
${reqList}

FORM FIELDS TO EXTRACT:
${fieldList}`;

  const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];
  for (const img of input.images) {
    parts.push({
      inlineData: {
        data: img.base64,
        mimeType: img.mimeType,
      },
    });
  }
  parts.push({
    text: `Inspect these ${input.images.length} uploaded/captured document image(s) against the checklist for ${input.service.code} and extract all visible form fields.`,
  });

  const response = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          readinessScore: { type: Type.NUMBER },
          tripSavedVerdict: {
            type: Type.STRING,
            enum: ["ready_to_visit", "missing_items", "needs_correction"],
          },
          summary: { type: Type.STRING },
          documentChecks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                requirementId: { type: Type.STRING },
                requirementName: { type: Type.STRING },
                status: { type: Type.STRING, enum: ["verified", "warning", "missing"] },
                detectedDocument: { type: Type.STRING },
                notes: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
              },
              required: ["requirementId", "requirementName", "status", "detectedDocument", "notes", "confidence"],
            },
          },
          mismatches: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          extractedFieldsList: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                value: { type: Type.STRING },
              },
              required: ["key", "value"],
            },
          },
        },
        required: [
          "readinessScore",
          "tripSavedVerdict",
          "summary",
          "documentChecks",
          "mismatches",
          "extractedFieldsList",
        ],
      },
    },
  });

  const parsed = JSON.parse(response.text || "{}");
  const extractedFields: Record<string, string> = {};
  for (const f of input.service.formFields) {
    extractedFields[f.key] = "";
  }
  if (Array.isArray(parsed.extractedFieldsList)) {
    for (const item of parsed.extractedFieldsList) {
      if (item?.key && typeof item.value === "string") {
        extractedFields[item.key] = item.value;
      }
    }
  }

  const { maskedFields, totalMasked } = maskExtractedFields(extractedFields);

  return {
    mode: "live-gemini",
    modelUsed: model,
    serviceId: input.service.id,
    readinessScore: Math.min(100, Math.max(0, Math.round(parsed.readinessScore ?? 75))),
    tripSavedVerdict: parsed.tripSavedVerdict || "missing_items",
    summary: parsed.summary || "Document inspection completed.",
    documentChecks: Array.isArray(parsed.documentChecks) ? parsed.documentChecks : [],
    mismatches: Array.isArray(parsed.mismatches) ? parsed.mismatches : [],
    extractedFields,
    maskedPreviewFields: maskedFields,
    piiMaskedCount: totalMasked,
  };
}
