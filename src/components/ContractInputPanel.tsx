"use client";

import React, { useRef, useState } from "react";
import { US_STATE_OPTIONS } from "@/lib/quant/usStateRules";
import type { USStateCode } from "@/types/domain";

interface ContractInputPanelProps {
  rawText: string;
  onRawTextChange: (text: string) => void;
  selectedState: USStateCode;
  onStateChange: (stateCode: USStateCode) => void;
  onAnalyze: () => Promise<void>;
  isAnalyzing: boolean;
  analysisBanner: {
    source: "gemini" | "deterministic-fallback";
    modelUsed: string;
    warning?: string;
  } | null;
  errorMessage: string | null;
}

function redactSensitiveClientData(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL_REDACTED]")
    .replace(
      /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
      "[PHONE_REDACTED]"
    )
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[SSN_REDACTED]")
    .replace(
      /((?:Client|Contractor|Employee|Tenant|Landlord|Recipient|Name)\s*:\s*)([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/g,
      "$1[PARTY_REDACTED]"
    );
}

export function ContractInputPanel({
  rawText,
  onRawTextChange,
  selectedState,
  onStateChange,
  onAnalyze,
  isAnalyzing,
  analysisBanner,
  errorMessage,
}: ContractInputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [redactedFeedback, setRedactedFeedback] = useState(false);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onRawTextChange(reader.result.slice(0, 25000));
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const handleRedactNames = () => {
    onRawTextChange(redactSensitiveClientData(rawText));
    setRedactedFeedback(true);
    setTimeout(() => setRedactedFeedback(false), 2000);
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-700">
              CUSTOM LIVE CONTRACT INPUT
            </span>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">
              Paste Contract Text or Upload File (.TXT / .MD)
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRedactNames}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {redactedFeedback
                ? "✓ Names/PII Redacted"
                : "🛡 Redact Names (Privacy Guard)"}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Upload .TXT / .MD
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv,.text"
              onChange={handleFileUpload}
              className="hidden"
              aria-label="Upload contract text file"
            />
          </div>
        </div>

        <label htmlFor="contract-raw-input" className="sr-only">
          Contract text input
        </label>
        <textarea
          id="contract-raw-input"
          value={rawText}
          onChange={(e) => onRawTextChange(e.target.value.slice(0, 25000))}
          rows={9}
          placeholder="Paste a Freelance Statement of Work, Job Offer Letter, or Residential Apartment Lease here..."
          className="w-full rounded-xl border border-slate-300 bg-slate-50/70 p-3.5 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {rawText.length.toLocaleString("en-US")} / 25,000 characters
          </span>
          <div className="flex items-center gap-2">
            <label
              htmlFor="input-state-override"
              className="font-semibold text-slate-600"
            >
              Governing State:
            </label>
            <select
              id="input-state-override"
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value as USStateCode)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
            >
              {US_STATE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {errorMessage && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {errorMessage}
          </div>
        )}

        {analysisBanner && (
          <div
            className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
              analysisBanner.source === "gemini"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            <span className="font-bold">
              {analysisBanner.source === "gemini"
                ? `Tekser.ai AI Extracted (${analysisBanner.modelUsed}) + Quant Engine:`
                : `Tekser.ai Deterministic Parser (${analysisBanner.modelUsed}):`}
            </span>{" "}
            {analysisBanner.warning ??
              "Commercial terms extracted and evaluated mathematically with zero LLM arithmetic."}
          </div>
        )}
      </div>

      <div className="mt-4">
        <button
          type="button"
          onClick={() => void onAnalyze()}
          disabled={isAnalyzing || rawText.trim().length < 20}
          className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isAnalyzing
            ? "Extracting Terms & Computing Risk Math..."
            : "Quantify My Contract Leakage (<60s)"}
        </button>
      </div>
    </div>
  );
}