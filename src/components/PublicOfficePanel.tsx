"use client";

import React, { useState } from "react";
import { Building2, FileText, CheckCircle2, Sparkles } from "lucide-react";
import { PublicService } from "@/types/sevalive";

const SAMPLE_CIRCULAR = `MINISTRY OF SOCIAL EMPOWERMENT — NATIONAL SECRETARIAT FOR ELDERS
Circular Ref: MSW/ES/2025/09 — Senior Citizen Identity Card (Age 60+)

Effective immediately, all Divisional Secretariats shall issue the Senior Citizen Identity Card free of charge (Rs. 0) to Sri Lankan citizens aged 60 years and above.

Required Documents:
1. Original National Identity Card (NIC) confirming age 60+ (Mandatory).
2. Two recent color passport-size photographs (Mandatory).
3. Grama Niladhari residence verification signature on Form NSE-01 (Mandatory).

Procedure:
- Step 1 (Grama Niladhari Office, ~10 mins): Verify applicant residence and sign Form NSE-01.
- Step 2 (Social Services Counter, Divisional Secretariat, ~15 mins): Submit signed form, NIC, and 2 photos to receive the laminated Senior Citizen ID card on the same day.
Benefits include priority queues at public offices and banks, plus concessionary public transport fares.`;

interface Props {
  heading: string;
  subtitle: string;
  buttonLabel: string;
  forceDemo: boolean;
  geminiConfigured: boolean;
  onServicePublished: (svc: PublicService) => void;
}

export default function PublicOfficePanel({
  heading,
  subtitle,
  buttonLabel,
  forceDemo,
  geminiConfigured,
  onServicePublished,
}: Props) {
  const [circularText, setCircularText] = useState(SAMPLE_CIRCULAR);
  const [loading, setLoading] = useState(false);
  const [publishedMsg, setPublishedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePublish = async () => {
    setLoading(true);
    setError(null);
    setPublishedMsg(null);
    try {
      const res = await fetch("/api/parse-circular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          circularText,
          forceDemo: forceDemo || !geminiConfigured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not parse circular.");
      } else {
        onServicePublished(data.service);
        setPublishedMsg(`${data.changeSummary} (${data.modelUsed})`);
      }
    } catch {
      setError("Network error while parsing circular.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-lanka-teal/10 p-3 text-lanka-teal">
          <Building2 className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">{heading}</h2>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" /> Official Circular / Gazette Text
          </label>
          <button
            type="button"
            onClick={() => setCircularText(SAMPLE_CIRCULAR)}
            className="text-xs font-semibold text-brand-600 hover:underline"
          >
            Load Sample Senior Citizen Circular
          </button>
        </div>
        <textarea
          rows={10}
          value={circularText}
          onChange={(e) => setCircularText(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 font-mono text-xs text-slate-800 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200"
          placeholder="Paste a Divisional Secretariat or Ministry circular here..."
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Published services immediately appear in the <strong>Citizen Assistant</strong> tab in English, සිංහල, and தமிழ்.
        </p>
        <button
          type="button"
          onClick={handlePublish}
          disabled={loading || circularText.trim().length < 20}
          className="inline-flex items-center gap-2 rounded-xl bg-lanka-teal px-5 py-2.5 text-sm font-bold text-white shadow hover:opacity-95 disabled:opacity-50 transition"
        >
          <Sparkles className="h-4 w-4 text-amber-300" />
          {loading ? "Extracting Trilingual Service Rules..." : buttonLabel}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {publishedMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-bold">New Public Service Published Live!</p>
            <p className="mt-0.5 text-xs text-emerald-800">{publishedMsg}</p>
          </div>
        </div>
      )}
    </div>
  );
}
