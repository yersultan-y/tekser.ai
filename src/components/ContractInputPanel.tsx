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

function extractReadableUploadText(
  rawResult: string,
  fileName: string
): { text: string; binaryNotice: string | null } {
  const isBinaryContainer =
    rawResult.startsWith("%PDF-") || rawResult.startsWith("PK\u0003\u0004");

  if (!isBinaryContainer) {
    return { text: rawResult.slice(0, 25000), binaryNotice: null };
  }

  const readableChunks =
    rawResult.match(/[A-Za-z0-9$%.,;:'"()\-\/\s]{12,}/g) ?? [];
  const cleaned = readableChunks
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 25000);

  if (cleaned.length >= 60) {
    return {
      text: cleaned,
      binaryNotice: `Extracted readable text from ${fileName}. Verify key figures below or paste plain text for compressed PDFs.`,
    };
  }

  return {
    text: "",
    binaryNotice: `${fileName} appears to be a compressed PDF/DOCX file. Please paste the contract text directly or upload a .TXT / .MD file.`,
  };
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
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const { text, binaryNotice } = extractReadableUploadText(
          reader.result,
          file.name
        );
        setUploadNotice(binaryNotice);
        if (text.length > 0) {
          onRawTextChange(text);
        }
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
    <div className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3E2E8] bg-white p-5 sm:p-6">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#F6F6F8] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#55545C]">
              CUSTOM LIVE CONTRACT INPUT
            </span>
            <h2 className="mt-1.5 text-base font-bold text-[#111014]">
              Paste Contract Text or Upload File (.TXT / .MD)
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRedactNames}
              className="rounded-[10px] border border-[#CFCED6] bg-[#F6F6F8] px-2.5 py-1.5 text-xs font-semibold text-[#111014] hover:bg-[#EEEEF2]"
            >
              {redactedFeedback
                ? "✓ Names/PII Redacted"
                : "Redact Names (Privacy Guard)"}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-[10px] border border-[#CFCED6] bg-[#F6F6F8] px-2.5 py-1.5 text-xs font-semibold text-[#111014] hover:bg-[#EEEEF2]"
            >
              Upload .TXT / .MD
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv,.text,.pdf,.docx"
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
          onChange={(e) => {
            setUploadNotice(null);
            onRawTextChange(e.target.value.slice(0, 25000));
          }}
          rows={9}
          placeholder="Paste a Freelance Statement of Work, Job Offer Letter, or Residential Apartment Lease here..."
          className="w-full rounded-[14px] border border-[#CFCED6] bg-[#F6F6F8] p-3.5 font-mono text-xs leading-relaxed text-[#111014] placeholder:text-[#6B6A73] focus:border-[#6E56FF] focus:bg-white focus:outline-none"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6A73]">
          <span>
            {rawText.length.toLocaleString("en-US")} / 25,000 characters
          </span>
          <div className="flex items-center gap-2">
            <label
              htmlFor="input-state-override"
              className="font-semibold text-[#55545C]"
            >
              Governing State:
            </label>
            <select
              id="input-state-override"
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value as USStateCode)}
              className="rounded-[10px] border border-[#CFCED6] bg-white px-2.5 py-1 text-xs font-semibold text-[#111014] focus:border-[#6E56FF] focus:outline-none"
            >
              {US_STATE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {uploadNotice && (
          <div className="mt-3 rounded-[10px] border border-[#B54708]/25 bg-[#FFF6E5] px-3 py-2 text-xs font-medium text-[#B54708]">
            {uploadNotice}
          </div>
        )}

        {errorMessage && (
          <div className="mt-3 rounded-[10px] border border-[#B42318]/25 bg-[#FEF1F0] px-3 py-2 text-xs font-medium text-[#B42318]">
            {errorMessage}
          </div>
        )}

        {analysisBanner && (
          <div
            className={`mt-3 rounded-[10px] border px-3 py-2 text-xs ${
              analysisBanner.source === "gemini"
                ? "border-[#067647]/25 bg-[#ECFDF3] text-[#067647]"
                : "border-[#B54708]/25 bg-[#FFF6E5] text-[#B54708]"
            }`}
          >
            <span className="font-bold">
              {analysisBanner.source === "gemini"
                ? `tekser ai Extracted (${analysisBanner.modelUsed}) + Quant Engine:`
                : `tekser ai Deterministic Parser (${analysisBanner.modelUsed}):`}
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
          className="h-12 w-full rounded-[14px] bg-[#6E56FF] px-4 text-sm font-bold text-white transition-colors hover:bg-[#5A41F0] disabled:cursor-not-allowed disabled:bg-[#CFCED6]"
        >
          {isAnalyzing
            ? "Extracting Terms & Computing Risk Math..."
            : "Quantify My Contract Leakage (<60s)"}
        </button>
      </div>
    </div>
  );
}