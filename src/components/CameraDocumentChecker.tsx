"use client";

import React, { useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Upload,
  ShieldCheck,
  Sparkles,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { DocumentCheckResponse, LanguageCode, PublicService } from "@/types/sevalive";

export interface StagedImage {
  id: string;
  name: string;
  dataUrl: string;
  base64: string;
  mimeType: string;
}

interface Props {
  service: PublicService;
  services: PublicService[];
  language: LanguageCode;
  forceDemo: boolean;
  geminiConfigured: boolean;
  copy: {
    cameraStart: string;
    cameraSnap: string;
    uploadBtn: string;
    runPrecheckBtn: string;
  };
  onCheckComplete: (result: DocumentCheckResponse) => void;
  checkResult: DocumentCheckResponse | null;
}

export default function CameraDocumentChecker({
  service,
  services,
  language,
  forceDemo,
  geminiConfigured,
  copy,
  onCheckComplete,
  checkResult,
}: Props) {
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [showMaskedPii, setShowMaskedPii] = useState(true);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError("Camera access was denied or unavailable. You can upload document photos instead.");
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const captureFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 1280;
    canvas.height = videoRef.current.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    const base64 = dataUrl.split(",")[1];
    setStagedImages((prev) => [
      ...prev,
      {
        id: `cam-${Date.now()}`,
        name: `Camera Capture #${prev.length + 1}.jpg`,
        dataUrl,
        base64,
        mimeType: "image/jpeg",
      },
    ]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || "");
        const base64 = dataUrl.split(",")[1] || "";
        setStagedImages((prev) => [
          ...prev,
          {
            id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            dataUrl,
            base64,
            mimeType: file.type || "image/jpeg",
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeImage = (id: string) => {
    setStagedImages((prev) => prev.filter((i) => i.id !== id));
  };

  const runCheck = async (demoScenario?: "complete" | "missing_mismatch") => {
    setChecking(true);
    try {
      const res = await fetch("/api/check-documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          services,
          language,
          demoScenario,
          forceDemo: forceDemo || !geminiConfigured || Boolean(demoScenario),
          images: stagedImages.map((img) => ({
            name: img.name,
            base64: img.base64,
            mimeType: img.mimeType,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onCheckComplete(data);
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Official Required Documents Checklist */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-800">
            Required Documents for {service.code} ({service.circularRef})
          </h4>
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
            {service.requiredDocuments.filter((d) => d.mandatory).length} Mandatory
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {service.requiredDocuments.map((doc) => (
            <div
              key={doc.id}
              className="rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-900">{doc.name[language]}</p>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${
                    doc.mandatory
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {doc.mandatory ? "Mandatory" : "Optional"}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{doc.description[language]}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Camera & Upload Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {!cameraActive ? (
          <button
            type="button"
            onClick={startCamera}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600 transition"
          >
            <Camera className="h-4 w-4" />
            {copy.cameraStart}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={captureFrame}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              <Camera className="h-4 w-4" />
              {copy.cameraSnap}
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              Close Camera
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-100 transition"
        >
          <Upload className="h-4 w-4" />
          {copy.uploadBtn}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileUpload}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => runCheck()}
          disabled={checking}
          className="ml-auto inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-slate-800 disabled:opacity-50 transition"
        >
          <Sparkles className="h-4 w-4 text-amber-300" />
          {checking ? "Inspecting with Gemini Vision..." : copy.runPrecheckBtn}
        </button>
      </div>

      {/* Quick Demo Simulation Triggers */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-blue-200 bg-blue-50/60 px-3 py-2 text-xs text-blue-900">
        <span className="font-semibold">Instant Pre-Check Simulations (Great for Testing / Demo):</span>
        <button
          type="button"
          disabled={checking}
          onClick={() => runCheck("missing_mismatch")}
          className="rounded-md bg-amber-100 px-2.5 py-1 font-semibold text-amber-900 border border-amber-300 hover:bg-amber-200 transition"
        >
          Simulate Missing Doc / Trip Blocker
        </button>
        <button
          type="button"
          disabled={checking}
          onClick={() => runCheck("complete")}
          className="rounded-md bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-900 border border-emerald-300 hover:bg-emerald-200 transition"
        >
          Simulate All Docs Verified + Auto-Fill
        </button>
      </div>

      {cameraError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {cameraError}
        </div>
      )}

      {/* Live Webcam Preview */}
      {cameraActive && (
        <div className="overflow-hidden rounded-xl border-2 border-brand-500 bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="max-h-72 w-full object-contain"
          />
          <div className="flex items-center justify-between bg-slate-900 px-4 py-2 text-xs text-slate-200">
            <span>Hold your NIC, Birth Certificate, or utility bill steady inside the frame</span>
            <span className="flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Ephemeral — Never saved
            </span>
          </div>
        </div>
      )}

      {/* Staged Thumbnails */}
      {stagedImages.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stagedImages.map((img) => (
            <div
              key={img.id}
              className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.dataUrl} alt={img.name} className="h-28 w-full object-cover" />
              <div className="flex items-center justify-between px-2 py-1.5">
                <span className="truncate text-xs font-medium text-slate-700">{img.name}</span>
                <button
                  type="button"
                  onClick={() => removeImage(img.id)}
                  className="text-slate-400 hover:text-rose-600"
                  title="Remove image"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Vision Pre-Check Results */}
      {checkResult && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-14 w-14 flex-col items-center justify-center rounded-full border-4 font-extrabold ${
                  checkResult.readinessScore >= 85
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : checkResult.readinessScore >= 60
                      ? "border-amber-500 bg-amber-50 text-amber-800"
                      : "border-rose-500 bg-rose-50 text-rose-700"
                }`}
              >
                <span className="text-base leading-none">{checkResult.readinessScore}%</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      checkResult.tripSavedVerdict === "ready_to_visit"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {checkResult.tripSavedVerdict === "ready_to_visit"
                      ? "READY TO VISIT OFFICE"
                      : "WASTED TRIP PREVENTED — ITEMS TO FIX"}
                  </span>
                  <span className="text-xs text-slate-400">{checkResult.modelUsed}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{checkResult.summary}</p>
              </div>
            </div>
          </div>

          {checkResult.mismatches.length > 0 && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                Potential Office Rejection Risks Caught:
              </p>
              <ul className="mt-1 list-disc pl-5 text-xs space-y-1">
                {checkResult.mismatches.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Individual Requirement Checks */}
          <div className="space-y-2">
            {checkResult.documentChecks.map((item) => (
              <div
                key={item.requirementId}
                className={`flex items-start gap-3 rounded-lg border p-3 ${
                  item.status === "verified"
                    ? "border-emerald-200 bg-emerald-50/40"
                    : item.status === "warning"
                      ? "border-amber-200 bg-amber-50/50"
                      : "border-rose-200 bg-rose-50/50"
                }`}
              >
                {item.status === "verified" ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : item.status === "warning" ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                )}
                <div className="flex-1 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{item.requirementName}</span>
                    <span className="text-xs font-semibold uppercase text-slate-500">
                      {item.status} • {Math.round(item.confidence * 100)}% conf.
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    <strong>Detected:</strong> {item.detectedDocument}
                  </p>
                  <p className="text-xs text-slate-700 mt-1">{item.notes}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Privacy-by-Design PII Masking Proof */}
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Responsible AI Privacy Shield: {checkResult.piiMaskedCount} Sri Lankan PII field(s) automatically masked for logs
              </div>
              <button
                type="button"
                onClick={() => setShowMaskedPii((v) => !v)}
                className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-xs font-semibold text-emerald-800 border border-emerald-300 hover:bg-emerald-100"
              >
                {showMaskedPii ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {showMaskedPii ? "Show Unmasked Form Values" : "Show Masked Privacy Log"}
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              {Object.entries(
                showMaskedPii ? checkResult.maskedPreviewFields : checkResult.extractedFields
              ).map(([k, v]) => (
                <div key={k} className="rounded bg-white px-2.5 py-1.5 border border-emerald-100">
                  <span className="block text-[10px] uppercase text-slate-400">{k}</span>
                  <span className="font-mono font-semibold text-slate-800">{v || "—"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
