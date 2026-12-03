"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Send,
  Volume2,
  ShieldCheck,
  FileDown,
  Building2,
  UserCheck,
  Clock,
  MapPin,
  Banknote,
  Sparkles,
  Type as TypeIcon,
  CheckCircle2,
  Cpu,
} from "lucide-react";
import { INITIAL_SERVICES } from "@/data/services";
import { QUICK_PROMPTS, UI_COPY } from "@/data/i18n";
import {
  DocumentCheckResponse,
  IntakeAgentResponse,
  LanguageCode,
  PublicService,
} from "@/types/sevalive";
import CameraDocumentChecker from "@/components/CameraDocumentChecker";
import PublicOfficePanel from "@/components/PublicOfficePanel";

export default function SevaLiveApp() {
  const [services, setServices] = useState<PublicService[]>(INITIAL_SERVICES);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(INITIAL_SERVICES[0].id);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [activeTab, setActiveTab] = useState<"citizen" | "office">("citizen");
  const [seniorMode, setSeniorMode] = useState(false);

  // Server Gemini availability + Demo toggle
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [forceDemo, setForceDemo] = useState(false);

  // Step 1: Intake (Voice + Text)
  const [queryText, setQueryText] = useState("");
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeResult, setIntakeResult] = useState<IntakeAgentResponse | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Step 2: Document Pre-Check
  const [docCheckResult, setDocCheckResult] = useState<DocumentCheckResponse | null>(null);

  // Step 3: Auto-Filled Form
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const selectedService =
    services.find((s) => s.id === selectedServiceId) || services[0];
  const copy = UI_COPY[language];

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => {
        setGeminiConfigured(Boolean(d.geminiConfigured));
        if (d.model) setGeminiModel(d.model);
      })
      .catch(() => {});
  }, []);

  const selectService = (id: string) => {
    setSelectedServiceId(id);
    setDocCheckResult(null);
    setFormValues({});
  };

  const handleIntakeSubmit = async (
    overrideText?: string,
    audioPayload?: { base64: string; mimeType: string }
  ) => {
    const textToSend = overrideText !== undefined ? overrideText : queryText;
    if (!textToSend.trim() && !audioPayload) return;

    setIntakeLoading(true);
    setMicError(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          queryText: textToSend,
          audioBase64: audioPayload?.base64,
          audioMimeType: audioPayload?.mimeType,
          preferredLanguage: language,
          services,
          forceDemo: forceDemo || !geminiConfigured,
        }),
      });
      const data: IntakeAgentResponse = await res.json();
      if (res.ok) {
        setIntakeResult(data);
        if (data.matchedServiceId && data.matchedServiceId !== selectedServiceId) {
          setSelectedServiceId(data.matchedServiceId);
          setDocCheckResult(null);
          setFormValues({});
        }
      }
    } finally {
      setIntakeLoading(false);
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = String(reader.result || "");
          const base64 = dataUrl.split(",")[1] || "";
          handleIntakeSubmit("", { base64, mimeType });
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError("Microphone permission denied or unavailable. Type your request or click a sample prompt below.");
    }
  };

  const speakSummary = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === "si" ? "si-LK" : language === "ta" ? "ta-IN" : "en-US";
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const handleDocumentCheckComplete = (res: DocumentCheckResponse) => {
    setDocCheckResult(res);
    setFormValues((prev) => ({
      ...prev,
      ...res.extractedFields,
    }));
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const res = await fetch("/api/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service: selectedService,
          formValues,
          documentChecks: docCheckResult?.documentChecks || [],
        }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SevaLive_${selectedService.code.replace(/[^A-Za-z0-9-_]/g, "_")}_Packet.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCircularPublished = (newService: PublicService) => {
    setServices((prev) => [newService, ...prev]);
    setSelectedServiceId(newService.id);
    setDocCheckResult(null);
    setFormValues({});
  };

  const isLiveMode = geminiConfigured && !forceDemo;

  return (
    <div className={`min-h-screen bg-slate-50 pb-16 ${seniorMode ? "senior-mode" : ""}`}>
      {/* Sri Lanka Accent Top Strip */}
      <div className="h-1.5 w-full bg-gradient-to-r from-lanka-maroon via-lanka-gold to-lanka-teal" />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white font-black shadow-sm">
              SL
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                  SevaLive
                </h1>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-brand-600 border border-blue-200">
                  DevFest Sri Lanka • Track 1
                </span>
              </div>
              <p className="text-xs text-slate-500">{copy.appTagline}</p>
            </div>
          </div>

          {/* Right Controls: Language, Senior Mode, Privacy */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Language Switcher */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
              {(
                [
                  { code: "en", label: "EN" },
                  { code: "si", label: "සිංහල" },
                  { code: "ta", label: "தமிழ்" },
                ] as const
              ).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    language === item.code
                      ? "bg-white text-brand-600 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Senior / Large Text Toggle */}
            <button
              type="button"
              onClick={() => setSeniorMode((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                seniorMode
                  ? "border-brand-500 bg-brand-50 text-brand-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
              title="Increase text size for elderly or non-tech-savvy users"
            >
              <TypeIcon className="h-3.5 w-3.5" />
              {copy.seniorMode}
            </button>

            {/* Privacy Shield */}
            <span className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              {copy.privacyBadge}
            </span>
          </div>
        </div>

        {/* Mode Banner + Navigation Tabs */}
        <div className="border-t border-slate-100 bg-slate-50/80">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("citizen")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  activeTab === "citizen"
                    ? "bg-brand-500 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                {copy.citizenTab}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("office")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  activeTab === "office"
                    ? "bg-lanka-teal text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                {copy.officeTab}
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${
                  isLiveMode
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                <Cpu className="h-3 w-3" />
                {isLiveMode ? `${copy.liveBanner} (${geminiModel})` : copy.demoBanner}
              </span>
              {geminiConfigured && (
                <button
                  type="button"
                  onClick={() => setForceDemo((v) => !v)}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  {forceDemo ? "Switch to Live Gemini" : "Use Demo Mode"}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 space-y-6">
        {activeTab === "office" ? (
          <PublicOfficePanel
            heading={copy.officeHeading}
            subtitle={copy.officeSub}
            buttonLabel={copy.ingestBtn}
            forceDemo={forceDemo}
            geminiConfigured={geminiConfigured}
            onServicePublished={(svc) => {
              handleCircularPublished(svc);
            }}
          />
        ) : (
          <>
            {/* Service Selector Pills */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Available Sri Lankan Public Services ({services.length})
                </p>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {services.map((svc) => {
                  const active = svc.id === selectedService.id;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => selectService(svc.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        active
                          ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-200 shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-700">
                          {svc.code}
                        </span>
                        {svc.isCustomCircular && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            NEW CIRCULAR
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-slate-900 line-clamp-2">
                        {svc.title[language]}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-1">
                        {svc.department[language]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* STEP 1: Multilingual Voice & Text Intake */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">{copy.step1Title}</h2>
                <span className="text-xs font-medium text-slate-500">
                  Supports English • සිංහල • தமிழ் • Singlish • Tanglish
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm transition ${
                    isRecording
                      ? "animate-pulse bg-rose-600 hover:bg-rose-700"
                      : "bg-brand-500 hover:bg-brand-600"
                  }`}
                >
                  {isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {isRecording ? copy.recordStop : copy.recordStart}
                </button>

                <div className="flex flex-1 gap-2">
                  <input
                    type="text"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleIntakeSubmit();
                    }}
                    placeholder={copy.askPlaceholder}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200"
                  />
                  <button
                    type="button"
                    disabled={intakeLoading || !queryText.trim()}
                    onClick={() => handleIntakeSubmit()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-40 transition"
                  >
                    <Send className="h-4 w-4" />
                    {intakeLoading ? "..." : copy.sendBtn}
                  </button>
                </div>
              </div>

              {/* 1-Click Sample Multilingual Prompts */}
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => {
                      setQueryText(qp.text);
                      handleIntakeSubmit(qp.text);
                    }}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 transition"
                  >
                    {qp.label}
                  </button>
                ))}
              </div>

              {micError && (
                <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                  {micError}
                </p>
              )}

              {/* Intake Agent Response */}
              {intakeResult && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-0.5 font-bold text-white">
                        <Sparkles className="h-3 w-3" /> SevaLive Guide
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-slate-700 border border-blue-200">
                        Detected: {intakeResult.detectedLanguage}
                      </span>
                      <span className="text-slate-500">{intakeResult.modelUsed}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakSummary(intakeResult.spokenSummary)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-700 border border-blue-200 hover:bg-blue-100 transition"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      {copy.speakBtn}
                    </button>
                  </div>

                  {intakeResult.transcript && (
                    <p className="rounded-lg bg-white/80 px-3 py-2 text-xs italic text-slate-600 border border-blue-100">
                      <strong>Voice Transcript:</strong> &ldquo;{intakeResult.transcript}&rdquo;
                    </p>
                  )}

                  <div className="whitespace-pre-line text-sm text-slate-800 leading-relaxed">
                    {intakeResult.assistantReply.replace(/\*\*/g, "")}
                  </div>
                </div>
              )}

              {/* Selected Service Quick Facts Bar */}
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-3">
                <div className="flex items-start gap-2">
                  <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <span className="block font-bold text-slate-900">Official Fee</span>
                    <span className="text-slate-600">{selectedService.feeLkr}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <div>
                    <span className="block font-bold text-slate-900">Processing Time</span>
                    <span className="text-slate-600">{selectedService.processingTime[language]}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lanka-maroon" />
                  <div>
                    <span className="block font-bold text-slate-900">Where to Visit</span>
                    <span className="text-slate-600">{selectedService.officeLocation}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* STEP 2: Camera / Photo Document Pre-Check */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">{copy.step2Title}</h2>
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified against {selectedService.circularRef}
                </span>
              </div>

              <CameraDocumentChecker
                service={selectedService}
                services={services}
                language={language}
                forceDemo={forceDemo}
                geminiConfigured={geminiConfigured}
                copy={{
                  cameraStart: copy.cameraStart,
                  cameraSnap: copy.cameraSnap,
                  uploadBtn: copy.uploadBtn,
                  runPrecheckBtn: copy.runPrecheckBtn,
                }}
                onCheckComplete={handleDocumentCheckComplete}
                checkResult={docCheckResult}
              />
            </section>

            {/* STEP 3: Auto-Filled Form + Office Route + Printable PDF */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">{copy.step3Title}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review or edit the extracted fields for <strong>{selectedService.code}</strong>, then download your printable packet.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-50 transition"
                >
                  <FileDown className="h-4 w-4" />
                  {downloadingPdf ? "Generating PDF..." : copy.downloadPdfBtn}
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {selectedService.formFields.map((field) => (
                  <div key={field.key}>
                    <label className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>
                        {field.label}
                        {field.required && <span className="text-rose-600"> *</span>}
                      </span>
                      {field.pii && (
                        <span className="text-[10px] font-semibold text-emerald-700">
                          Local-only PII
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      value={formValues[field.key] || ""}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200"
                    />
                  </div>
                ))}
              </div>

              {/* Office Counter Route */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Your Office Counter Checklist ({selectedService.code})
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  {selectedService.steps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Step {step.stepNumber}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">
                          ~{step.estimatedMinutes} min
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-slate-900">{step.counter}</p>
                      <p className="mt-1 text-xs text-slate-600">{step.action[language]}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
