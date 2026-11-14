"use client";

import React from "react";
import { getStateRule } from "@/lib/quant/usStateRules";
import type { ExtractedRedFlag, QuantEngineOutput } from "@/types/domain";

interface StatutoryAlertsAndTrapsProps {
  baseline: QuantEngineOutput;
  redFlags: ExtractedRedFlag[];
}

function StatusIcon({ kind }: { kind: "RISK" | "WARN" | "SAFE" }) {
  if (kind === "RISK") {
    return (
      <svg
        className="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </svg>
    );
  }
  if (kind === "WARN") {
    return (
      <svg
        className="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      </svg>
    );
  }
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function StatutoryAlertsAndTraps({
  baseline,
  redFlags,
}: StatutoryAlertsAndTrapsProps) {
  const stateRule = getStateRule(baseline.stateCode);

  return (
    <div className="rounded-[20px] border border-[#E3E2E8] bg-white p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[13px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
            STATE STATUTORY GUARDRAILS &amp; CLAUSE CHECK
          </span>
          <h3 className="mt-1 text-[20px] leading-[28px] font-bold tracking-[-0.02em] text-[#111014] sm:text-[24px] sm:leading-[32px]">
            Clause-by-clause audit in{" "}
            <span className="text-[#6E56FF]">{stateRule.stateName}</span>
          </h3>
        </div>
        <span className="inline-flex h-7 items-center rounded-full bg-[#E9E5FF] px-3 text-[13px] font-semibold text-[#4A33D9]">
          2026 Verified Statutes
        </span>
      </div>

      {/* Deterministic State Statutory Alerts */}
      {baseline.statutoryAlerts.length > 0 && (
        <div className="mb-6 space-y-3">
          {baseline.statutoryAlerts.map((alert) => {
            const isRisk = alert.severity === "CRITICAL";
            const isWarn = alert.severity === "HIGH";

            const rowBg = isRisk
              ? "border-[#B42318]/25 bg-[#FEF1F0]"
              : isWarn
                ? "border-[#B54708]/25 bg-[#FFF6E5]"
                : "border-[#D3CBFF] bg-[#F4F2FF]";

            const badgeStyle = isRisk
              ? "bg-[#FEF1F0] text-[#B42318] border border-[#B42318]/30"
              : isWarn
                ? "bg-[#FFF6E5] text-[#B54708] border border-[#B54708]/30"
                : "bg-[#E9E5FF] text-[#4A33D9]";

            const labelText = isRisk
              ? "✕ Risk"
              : isWarn
                ? "! Review"
                : "✓ Statute";

            return (
              <div
                key={alert.id}
                className={`rounded-[14px] border p-4 ${rowBg}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] ${
                        isRisk
                          ? "bg-white text-[#B42318]"
                          : isWarn
                            ? "bg-white text-[#B54708]"
                            : "bg-white text-[#4A33D9]"
                      }`}
                    >
                      <StatusIcon
                        kind={isRisk ? "RISK" : isWarn ? "WARN" : "SAFE"}
                      />
                    </span>
                    <h4 className="text-[16px] leading-[24px] font-bold text-[#111014]">
                      {alert.title}
                    </h4>
                  </div>

                  <span
                    className={`inline-flex h-7 items-center rounded-full px-3 text-[13px] font-semibold ${badgeStyle}`}
                  >
                    {labelText}
                  </span>
                </div>

                <p className="mt-2 text-[14px] leading-[22px] font-medium text-[#55545C]">
                  {alert.summary}
                </p>
                <p className="mt-1.5 font-mono text-[12px] leading-[18px] font-medium text-[#4A33D9]">
                  Statute: {alert.citation}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Signature Contract-Check Result Rows */}
      <div className="space-y-3">
        {redFlags.length === 0 ? (
          <div className="flex items-center gap-3 rounded-[14px] border border-[#E3E2E8] bg-[#ECFDF3] p-4 text-[#067647]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-white text-[#067647]">
              <StatusIcon kind="SAFE" />
            </span>
            <div>
              <p className="text-[14px] font-bold">✓ Safe — No unfair clauses detected</p>
              <p className="text-[13px] text-[#55545C]">
                Adjust the simulator sliders to test counter-offer scenarios.
              </p>
            </div>
          </div>
        ) : (
          redFlags.map((flag) => {
            const isRisk = flag.severity === "CRITICAL";
            const tileStyle = isRisk
              ? "bg-[#FEF1F0] text-[#B42318]"
              : "bg-[#FFF6E5] text-[#B54708]";
            const badgeStyle = isRisk
              ? "bg-[#FEF1F0] text-[#B42318]"
              : "bg-[#FFF6E5] text-[#B54708]";
            const badgeText = isRisk ? "✕ Risky" : "! Review";

            return (
              <div
                key={flag.id}
                className="rounded-[14px] border border-[#E3E2E8] bg-[#FBFBFC] p-4 transition-colors hover:border-[#CFCED6]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${tileStyle}`}
                    >
                      <StatusIcon kind={isRisk ? "RISK" : "WARN"} />
                    </span>
                    <div>
                      <h4 className="text-[16px] leading-[24px] font-bold tracking-[-0.01em] text-[#111014]">
                        {flag.title}
                      </h4>
                      <p className="mt-1 text-[14px] leading-[22px] font-medium text-[#6B6A73]">
                        {flag.plainEnglishWhyItHurts}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[13px] font-semibold ${badgeStyle}`}
                  >
                    {badgeText}
                  </span>
                </div>

                <div className="mt-3 rounded-[10px] border border-[#D3CBFF] bg-[#F4F2FF] px-3.5 py-2.5">
                  <p className="font-mono text-[12px] leading-[18px] text-[#4A33D9]">
                    {flag.originalClauseQuote}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}