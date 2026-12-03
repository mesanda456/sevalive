export type LanguageCode = "en" | "si" | "ta";

export interface LocalizedText {
  en: string;
  si: string;
  ta: string;
}

export interface RequiredDocument {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  mandatory: boolean;
  commonMistake: string;
}

export interface OfficeStep {
  stepNumber: number;
  counter: string;
  action: LocalizedText;
  estimatedMinutes: number;
}

export interface FormFieldSpec {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
  pii?: boolean;
}

export interface PublicService {
  id: string;
  code: string;
  department: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  feeLkr: string;
  processingTime: LocalizedText;
  officeLocation: string;
  circularRef: string;
  lastUpdated: string;
  keywords: string[];
  requiredDocuments: RequiredDocument[];
  steps: OfficeStep[];
  formFields: FormFieldSpec[];
  isCustomCircular?: boolean;
}

export interface IntakeAgentResponse {
  mode: "live-gemini" | "demo";
  modelUsed: string;
  detectedLanguage: string;
  transcript?: string;
  matchedServiceId: string;
  confidence: number;
  assistantReply: string;
  spokenSummary: string;
  clarifyingQuestions: string[];
  nextAction: string;
  privacyNotice: string;
}

export interface VerifiedDocItem {
  requirementId: string;
  requirementName: string;
  status: "verified" | "warning" | "missing";
  detectedDocument: string;
  notes: string;
  confidence: number;
}

export interface DocumentCheckResponse {
  mode: "live-gemini" | "demo";
  modelUsed: string;
  serviceId: string;
  readinessScore: number; // 0-100
  tripSavedVerdict: "ready_to_visit" | "missing_items" | "needs_correction";
  summary: string;
  documentChecks: VerifiedDocItem[];
  mismatches: string[];
  extractedFields: Record<string, string>;
  maskedPreviewFields: Record<string, string>;
  piiMaskedCount: number;
}

export interface CircularParseResponse {
  mode: "live-gemini" | "demo";
  modelUsed: string;
  service: PublicService;
  changeSummary: string;
}
