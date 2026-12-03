import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SevaLive — Sri Lanka Multilingual Voice & Camera Public-Service Copilot",
  description:
    "Pre-check documents, avoid wasted trips to Divisional Secretariats, and auto-fill Sri Lankan government forms in Sinhala, Tamil, Singlish, Tanglish, and English with Google Gemini AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
