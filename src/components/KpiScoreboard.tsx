"use client";

import React from "react";
import type { DealComparisonResult } from "@/types/domain";

interface KpiScoreboardProps {
  comparison: DealComparisonResult;
}

const CURRENCY_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function fmtCurrency(amount: number): string {
  return CURRENCY_FORMATTER.format(amount);
}

export function KpiScoreboard({ comparison }: KpiScoreboardProps) {
  const { baseline, counterOffer } = comparison;
  const isLease = baseline.dealType === "APARTMENT_LEASE";

  const scoreBadgeClass =
    baseline.dealHealthScore < 55
      ? "bg-rose-50 text-rose-700 ring-rose-200"
      : baseline.dealHealthScore < 80
        ? "bg-amber-50 text-amber-800 ring-amber-200"
        : "bg-emerald-50 text-emerald-700 ring-emerald-200";

  const optScoreBadgeClass =
    counterOffer.dealHealthScore >= 80
      ? "bg-emerald-100 text-emerald-800"
      : "bg-amber-100 text-amber-800";

  return (
    <section aria-label="Headline Financial KPI Scoreboard">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Deal Health Score */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wide text-slate-500 uppercase">
              Deal Health Score
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${scoreBadgeClass}`}
            >
              {baseline.riskTier}
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="tabular-nums text-3xl font-extrabold text-slate-900">
              {baseline.dealHealthScore}
            </span>
            <span className="text-sm font-semibold text-slate-400">/ 100</span>
            {counterOffer.dealHealthScore !== baseline.dealHealthScore && (
              <span
                className={`tabular-nums rounded-md px-2 py-0.5 text-xs font-bold ${optScoreBadgeClass}`}
              >
                → {counterOffer.dealHealthScore}/100 Optimized
              </span>
            )}
          </div>

          <p className="mt-2 text-xs text-slate-600">
            {baseline.statutoryViolationDetected
              ? "Statutory / IP leverage penalty (-10 pts) active on baseline draft."
              : "Computed dynamically from leakage ratio and state legal guardrails."}
          </p>
        </div>

        {/* Card 2: Headline vs True Risk-Adjusted Value */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-bold tracking-wide text-slate-500 uppercase">
            {isLease
              ? "True Effective Monthly Housing Cost"
              : "Headline vs. True Net Value"}
          </span>

          {isLease ? (
            <>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="tabular-nums text-sm font-semibold text-slate-400 line-through">
                  {fmtCurrency(baseline.headlineUnitRateUSD)}/mo
                </span>
                <span className="tabular-nums text-2xl font-extrabold text-rose-600">
                  {fmtCurrency(baseline.trueMonthlyHousingCostUSD)}/mo
                </span>
              </div>
              <p className="tabular-nums mt-2 text-xs font-semibold text-slate-600">
                Hidden Annual Lease Drag: -
                {fmtCurrency(baseline.totalHiddenLeakageUSD)}/yr
                {comparison.totalRecoveredUSD > 0 && (
                  <span className="ml-1.5 text-emerald-700">
                    (Counter-offer saves +
                    {fmtCurrency(comparison.totalRecoveredUSD)}/yr)
                  </span>
                )}
              </p>
            </>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="tabular-nums text-sm font-semibold text-slate-400 line-through">
                  {fmtCurrency(baseline.headlineValueUSD)}
                </span>
                <span className="tabular-nums text-2xl font-extrabold text-slate-900">
                  {fmtCurrency(baseline.trueRiskAdjustedValueUSD)}
                </span>
              </div>
              <p className="tabular-nums mt-2 text-xs font-semibold text-rose-600">
                -{fmtCurrency(baseline.totalHiddenLeakageUSD)} hidden leakage (-
                {baseline.leakagePctOfHeadline}%)
                {comparison.totalRecoveredUSD > 0 && (
                  <span className="ml-1.5 text-emerald-700">
                    · +{fmtCurrency(comparison.totalRecoveredUSD)} recoverable
                  </span>
                )}
              </p>
            </>
          )}
        </div>

        {/* Card 3: Hourly Rate Collapse / Deposit Freed */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-bold tracking-wide text-slate-500 uppercase">
            {isLease
              ? "Deposit Lockup & Cash Freed"
              : "Effective Hourly Rate Collapse"}
          </span>

          {isLease ? (
            <>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="tabular-nums text-2xl font-extrabold text-slate-900">
                  {fmtCurrency(baseline.sanitizedInput.securityDepositUSD)}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  Upfront Locked
                </span>
              </div>
              <p className="tabular-nums mt-2 text-xs text-slate-600">
                {baseline.illegalExcessDepositUSD > 0 ? (
                  <span className="font-bold text-rose-700">
                    Illegal {baseline.stateCode} Overcharge:{" "}
                    {fmtCurrency(baseline.illegalExcessDepositUSD)}
                  </span>
                ) : (
                  <span>
                    Counter-offer frees{" "}
                    <strong className="text-emerald-700">
                      {fmtCurrency(comparison.upfrontCashFreedUSD)}
                    </strong>{" "}
                    at signing.
                  </span>
                )}
              </p>
            </>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="tabular-nums text-sm font-semibold text-slate-400 line-through">
                  {fmtCurrency(baseline.headlineUnitRateUSD)}/hr
                </span>
                <span className="tabular-nums text-2xl font-extrabold text-rose-600">
                  {fmtCurrency(baseline.trueEffectiveHourlyRateUSD)}/hr
                </span>
              </div>
              <p className="tabular-nums mt-2 text-xs text-slate-600">
                Net Contracted:{" "}
                <strong className="text-slate-900">
                  {fmtCurrency(baseline.netRatePerContractedHourUSD)}/hr
                </strong>
                {baseline.unpaidOverrunHours > 0 && (
                  <span>
                    {" "}
                    (includes +{baseline.unpaidOverrunHours}h unpaid scope)
                  </span>
                )}
              </p>
            </>
          )}
        </div>

        {/* Card 4: Non-Negotiable Markup Shield */}
        <div className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white shadow-sm">
          <span className="text-xs font-bold tracking-wide text-emerald-400 uppercase">
            &ldquo;Template Locked&rdquo; Markup Shield
          </span>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="tabular-nums text-2xl font-extrabold text-white">
              {fmtCurrency(baseline.nonNegotiableMarkupQuoteUSD)}
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {isLease
              ? "Total effective annual housing commitment including hidden fees, deposit float & rollover risk."
              : `Exact gross quote needed (+${fmtCurrency(baseline.totalHiddenLeakageUSD)}) so your net take-home equals ${fmtCurrency(baseline.headlineValueUSD)} if legal refuses text edits.`}
          </p>
        </div>
      </div>
    </section>
  );
}