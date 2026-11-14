"use client";

import React, { useMemo, useState } from "react";
import { generateActionArtifacts } from "@/lib/quant/scriptGenerator";
import type { DealComparisonResult } from "@/types/domain";

interface ActionArtifactsPanelProps {
  comparison: DealComparisonResult;
  onCopyShareLink: () => Promise<boolean>;
}

export function ActionArtifactsPanel({
  comparison,
  onCopyShareLink,
}: ActionArtifactsPanelProps) {
  const [activeTab, setActiveTab] = useState<"email" | "redlines">("email");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const artifacts = useMemo(
    () => generateActionArtifacts(comparison),
    [comparison]
  );

  const activeContent =
    activeTab === "email"
      ? artifacts.calmCounterOfferEmail
      : artifacts.redlineClausesText;

  const handleCopyContent = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCopyLink = async () => {
    const ok = await onCopyShareLink();
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  const handleDownloadReport = () => {
    const blob = new Blob([artifacts.fullAuditReportText], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tekser-ai-deal-audit-${comparison.baseline.stateCode.toLowerCase()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-[20px] border border-[#E3E2E8] bg-white p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[13px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
            READY-TO-SEND NEGOTIATION SCRIPTS
          </span>
          <h3 className="mt-1 text-[20px] leading-[28px] font-bold tracking-[-0.02em] text-[#111014] sm:text-[24px] sm:leading-[32px]">
            Send a <span className="text-[#6E56FF]">fair</span> counter-offer
          </h3>
        </div>

        <div className="flex rounded-[14px] bg-[#F6F6F8] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("email")}
            className={`rounded-[10px] px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${
              activeTab === "email"
                ? "bg-white text-[#111014] shadow-xs"
                : "text-[#6B6A73] hover:text-[#111014]"
            }`}
          >
            Counter-offer email
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("redlines")}
            className={`rounded-[10px] px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${
              activeTab === "redlines"
                ? "bg-white text-[#111014] shadow-xs"
                : "text-[#6B6A73] hover:text-[#111014]"
            }`}
          >
            Clause redlines
          </button>
        </div>
      </div>

      {/* Violet-50 Suggested Counter Panel per §6 */}
      <pre className="max-h-72 overflow-y-auto rounded-[14px] border border-[#D3CBFF] bg-[#F4F2FF] p-4 font-mono text-[13px] leading-[21px] whitespace-pre-wrap text-[#111014]">
        {activeContent}
      </pre>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleCopyContent()}
          className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-[#6E56FF] px-5 text-[16px] font-semibold text-white transition-colors hover:bg-[#5A41F0]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {copiedEmail ? (
              <path d="M20 6 9 17l-5-5" />
            ) : (
              <>
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </>
            )}
          </svg>
          <span>
            {copiedEmail
              ? "Copied to clipboard"
              : activeTab === "email"
                ? "Copy counter-offer email"
                : "Copy protective redlines"}
          </span>
        </button>

        <button
          type="button"
          onClick={handleDownloadReport}
          className="inline-flex h-12 items-center gap-2 rounded-[14px] border border-[#CFCED6] bg-white px-5 text-[16px] font-semibold text-[#111014] transition-colors hover:bg-[#F6F6F8]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" x2="12" y1="15" y2="3" />
          </svg>
          <span>Download audit (.TXT)</span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-transparent px-4 text-[15px] font-semibold text-[#5A41F0] transition-colors hover:bg-[#E9E5FF]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
          <span>{copiedLink ? "Share link copied" : "Share deal link"}</span>
        </button>
      </div>
    </div>
  );
}