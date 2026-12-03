# SevaLive — Real-Time Multilingual Voice & Camera Public-Service Copilot for Sri Lanka

> **DevFest Sri Lanka — Track 1: Government Digitalisation**
> Save citizens wasted trips to Divisional Secretariats and public offices with Sinhala, Tamil, Singlish, Tanglish, and English voice guidance, live camera document pre-checking, automatic form PDF generation, and zero-code circular updates for public officers.

---

## The Problem
Obtaining everyday public services in Sri Lanka — a **Birth Certificate copy (`Form B-63`)**, **NIC replacement (`Form D.R.P/1/7/8`)**, **Passport (`Form K-35A`)**, or **Grama Niladhari Certificate (`Form DS-4`)** — routinely costs citizens multiple trips and lost workdays because:
- Official procedures and forms are fragmented across circulars and languages.
- Elderly and non-tech-savvy citizens struggle with small English web portals.
- Citizens often discover a missing document, expired police/studio slip, or name mismatch **only after waiting hours in a queue**.

## What SevaLive Does
1. **Multilingual Voice & Text Intake (Gemini Multimodal Audio + Text):** Citizens speak or type naturally in **English, Sinhala (සිංහල), Tamil (தமிழ்), Singlish, or Tanglish**. SevaLive matches the right service, explains required documents & fees simply, and reads the summary aloud.
2. **Live Camera & Photo Document Pre-Checker (Gemini Vision + Structured JSON Outputs):** Before leaving home, citizens snap webcam photos or upload existing documents. SevaLive verifies completeness against the official circular, catches trip-blocking mismatches or missing items, and extracts fields into the official form.
3. **Auto-Filled Printable Form & Office Route PDF:** Downloads a clean, ready-to-print A4 packet with pre-filled application fields, a verified document checklist, and counter-by-counter instructions.
4. **Public Office Adoption Mode (Zero-Code Circular Updater):** Divisional Secretariat officers can paste a new official circular, and Gemini parses it into a live trilingual service rule immediately — no developer deployment needed.
5. **Responsible AI & Privacy-by-Design:** Ephemeral in-memory processing (zero database storage of citizen documents or audio) plus automatic masking of Sri Lankan NIC numbers (old 9+V and new 12-digit), mobile numbers, and passport IDs in logs/previews.

---

## Architecture

```mermaid
flowchart LR
    U["Citizen (Voice / Text / Camera)\nEN • සිංහල • தமிழ்"] --> UI["Next.js Accessible Web UI\n(Senior Mode + Audio Read-Aloud)"]
    O["Public Officer\n(Circular Text)"] --> UI

    UI --> API1["/api/intake\nIntake Agent"]
    UI --> API2["/api/check-documents\nVision Pre-Check Agent"]
    UI --> API3["/api/parse-circular\nCircular Ingestion Agent"]
    UI --> API4["/api/generate-pdf\nPrintable PDF Packet"]

    API1 --> G["Google Gemini API\n(@google/genai • gemini-2.5-flash)\nAudio + Vision + Structured JSON"]
    API2 --> G
    API3 --> G

    API2 --> PII["Privacy Shield\n(SL NIC / Phone / Passport Masking\nZero Server Storage)"]
    API4 --> PDF["A4 Official Form &\nCounter Checklist PDF"]
```

---

## Google AI Products Used
- **Google Gemini API (`@google/genai` — `gemini-2.5-flash`):**
  - Multimodal audio transcription & intent matching across Sinhala, Tamil, Singlish, Tanglish, and English
  - Multimodal vision document verification with strict JSON Schema **Structured Outputs**
  - Trilingual government circular parsing into structured service definitions
- **Google AI Studio:** API key provisioning & prompt iteration
- **Google Antigravity:** Built end-to-end with Google Antigravity (+5 bonus points)
- **Google Cloud Run (Optional Hosting):** Includes production `Dockerfile` with Next.js `standalone` output

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Your Gemini API Key (Optional — Demo Mode Works Out of the Box)
Get a free key from [Google AI Studio](https://aistudio.google.com/apikey) and add it to `.env.local`:
```bash
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```
> Leaving `GEMINI_API_KEY` blank automatically runs **Demo Mode** so you can test the full end-to-end workflow immediately.

### 3. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Optional: Deploy to Google Cloud Run
```bash
gcloud run deploy sevalive \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_key_here
```

---

## Responsible AI & Safeguards
- **Zero Persistence:** Citizen document images, audio recordings, and extracted PII are processed ephemerally and never written to disk or databases.
- **Sri Lankan PII Masking (`src/lib/privacy.ts`):** Regex redaction automatically masks 9-digit+V and 12-digit NIC numbers, `07X` mobile numbers, and passport IDs in telemetry/previews.
- **Human-in-the-Loop Verification:** Citizens always review and edit extracted form fields before printing and signing at the counter; SevaLive clearly cites the official circular reference (`circularRef`).
- **Accessibility:** Includes English/Sinhala/Tamil UI, Large-Text Senior Mode, and spoken audio summaries.
