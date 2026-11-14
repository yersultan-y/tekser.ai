"use client";

import React from "react";
import type {
  ContractInputParams,
  CounterOfferOverrides,
  DealComparisonResult,
} from "@/types/domain";

interface WhatIfSimulatorProps {
  baselineParams: ContractInputParams;
  counterOfferOverrides: CounterOfferOverrides;
  comparison: DealComparisonResult;
  onUpdateCounterOffer: (patch: CounterOfferOverrides) => void;
  onApplyRecommended: () => void;
  onResetToBaseline: () => void;
}

const USD_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function fmtUSD(val: number): string {
  return USD_FORMATTER.format(val);
}

export function WhatIfSimulator({
  baselineParams,
  counterOfferOverrides,
  comparison,
  onUpdateCounterOffer,
  onApplyRecommended,
  onResetToBaseline,
}: WhatIfSimulatorProps) {
  const opt = { ...baselineParams, ...counterOfferOverrides };

  return (
    <div className="fold rounded-[20px] border border-[#E3E2E8] bg-white p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 pr-4">
        <div>
          <span className="text-[13px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
            60FPS COUNTER-OFFER SIMULATOR
          </span>
          <h3 className="mt-1 text-[20px] leading-[28px] font-bold tracking-[-0.02em] text-[#111014] sm:text-[24px] sm:leading-[32px]">
            Build a <span className="text-[#6E56FF]">fair</span> counter-offer
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onResetToBaseline}
            className="h-9 rounded-[14px] border border-[#CFCED6] bg-white px-3.5 text-[14px] font-semibold text-[#111014] transition-colors hover:bg-[#F6F6F8]"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onApplyRecommended}
            className="inline-flex h-9 items-center gap-2 rounded-[14px] bg-[#6E56FF] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#5A41F0]"
          >
            <span>Get a fair counter-offer</span>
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
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Semantic Safe / Violet Summary Strip */}
      <div className="mb-6 grid grid-cols-1 gap-3 rounded-[14px] border border-[#D3CBFF] bg-[#F4F2FF] p-4 sm:grid-cols-3">
        <div>
          <span className="text-[12px] font-semibold tracking-[0.04em] text-[#4A33D9] uppercase">
            Recovered Value
          </span>
          <p className="tabular-nums mt-0.5 text-[20px] font-extrabold text-[#067647]">
            +{fmtUSD(comparison.totalRecoveredUSD)}
          </p>
        </div>
        <div>
          <span className="text-[12px] font-semibold tracking-[0.04em] text-[#55545C] uppercase">
            Float / Match Saved
          </span>
          <p className="tabular-nums mt-0.5 text-[15px] font-bold text-[#111014]">
            +{fmtUSD(comparison.floatRecoveredUSD)}
          </p>
        </div>
        <div>
          <span className="text-[12px] font-semibold tracking-[0.04em] text-[#55545C] uppercase">
            Scope &amp; Risk Cut
          </span>
          <p className="tabular-nums mt-0.5 text-[15px] font-bold text-[#111014]">
            +{fmtUSD(comparison.scopeRecoveredUSD + comparison.riskRecoveredUSD)}
          </p>
        </div>
      </div>

      {baselineParams.dealType === "FREELANCE_SOW" && (
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-[14px]">
              <label htmlFor="sim-net-days" className="font-semibold text-[#111014]">
                1. Payment terms (Net days)
              </label>
              <span className="tabular-nums font-bold text-[#5A41F0]">
                Net-{opt.paymentTermsDays} days
                {comparison.floatRecoveredUSD > 0 &&
                  ` (+${fmtUSD(comparison.floatRecoveredUSD)})`}
              </span>
            </div>
            <input
              id="sim-net-days"
              type="range"
              min={0}
              max={90}
              step={5}
              value={opt.paymentTermsDays}
              onChange={(e) =>
                onUpdateCounterOffer({ paymentTermsDays: Number(e.target.value) })
              }
              className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
            />
            <div className="mt-1 flex justify-between text-[12px] font-medium text-[#6B6A73]">
              <span>0 (Upfront)</span>
              <span>Net-15</span>
              <span>Net-30</span>
              <span>Net-60</span>
              <span>Net-90</span>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
              <label htmlFor="sim-rev-cap" className="font-semibold text-[#111014]">
                2. Included revision rounds
              </label>
              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#55545C]">
                  <input
                    type="checkbox"
                    checked={opt.revisionsCap === null}
                    onChange={(e) =>
                      onUpdateCounterOffer({
                        revisionsCap: e.target.checked ? null : 2,
                      })
                    }
                    className="h-4 w-4 rounded-[6px] border-[#CFCED6] accent-[#6E56FF]"
                  />
                  <span>Unlimited</span>
                </label>
                <span className="tabular-nums font-bold text-[#5A41F0]">
                  {opt.revisionsCap === null
                    ? "Unlimited"
                    : `${opt.revisionsCap} round(s)`}
                  {comparison.scopeRecoveredUSD > 0 &&
                    ` (+${fmtUSD(comparison.scopeRecoveredUSD)})`}
                </span>
              </div>
            </div>
            <input
              id="sim-rev-cap"
              type="range"
              min={1}
              max={6}
              step={1}
              disabled={opt.revisionsCap === null}
              value={opt.revisionsCap ?? 6}
              onChange={(e) =>
                onUpdateCounterOffer({ revisionsCap: Number(e.target.value) })
              }
              className="mt-2 w-full cursor-pointer accent-[#6E56FF] disabled:opacity-40"
            />
            <div className="mt-1 flex justify-between text-[12px] font-medium text-[#6B6A73]">
              <span>1 round</span>
              <span>2 rounds (Fair)</span>
              <span>4 rounds</span>
              <span>6 rounds</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[14px]">
              <label htmlFor="sim-kill-fee" className="font-semibold text-[#111014]">
                3. Early cancellation / kill fee
              </label>
              <span className="tabular-nums font-bold text-[#5A41F0]">
                {Math.round(opt.killFeePct * 100)}% kill fee
                {comparison.riskRecoveredUSD > 0 &&
                  ` (+${fmtUSD(comparison.riskRecoveredUSD)})`}
              </span>
            </div>
            <input
              id="sim-kill-fee"
              type="range"
              min={0}
              max={50}
              step={5}
              value={Math.round(opt.killFeePct * 100)}
              onChange={(e) =>
                onUpdateCounterOffer({
                  killFeePct: Number(e.target.value) / 100,
                })
              }
              className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-[14px]">
                <label htmlFor="sim-late-fee" className="font-semibold text-[#111014]">
                  4. Monthly late fee
                </label>
                <span className="tabular-nums font-bold text-[#111014]">
                  {(opt.lateFeeMonthlyPct * 100).toFixed(1)}%/mo
                </span>
              </div>
              <input
                id="sim-late-fee"
                type="range"
                min={0}
                max={2.0}
                step={0.5}
                value={Number((opt.lateFeeMonthlyPct * 100).toFixed(1))}
                onChange={(e) =>
                  onUpdateCounterOffer({
                    lateFeeMonthlyPct: Number(e.target.value) / 100,
                  })
                }
                className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
              />
            </div>

            <div className="flex items-center justify-between rounded-[14px] border border-[#E3E2E8] bg-[#F6F6F8] px-3.5 py-2.5">
              <div>
                <p className="text-[14px] font-semibold text-[#111014]">
                  5. IP transfer lock
                </p>
                <p className="text-[12px] font-medium text-[#6B6A73]">
                  {opt.ipTransferUponPayment
                    ? "Upon 100% payment"
                    : "Immediate on creation"}
                </p>
              </div>
              <input
                type="checkbox"
                checked={opt.ipTransferUponPayment}
                onChange={(e) =>
                  onUpdateCounterOffer({
                    ipTransferUponPayment: e.target.checked,
                  })
                }
                aria-label="IP Transfer Upon Full Payment"
                className="h-4 w-4 cursor-pointer rounded-[6px] border-[#CFCED6] accent-[#6E56FF]"
              />
            </div>
          </div>
        </div>
      )}

      {baselineParams.dealType === "JOB_OFFER" && (
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-[14px]">
              <label htmlFor="sim-401k-match" className="font-semibold text-[#111014]">
                1. Employer 401(k) match
              </label>
              <span className="tabular-nums font-bold text-[#5A41F0]">
                {(opt.match401kPct * 100).toFixed(1)}% match
              </span>
            </div>
            <input
              id="sim-401k-match"
              type="range"
              min={0}
              max={6.0}
              step={0.5}
              value={Number((opt.match401kPct * 100).toFixed(1))}
              onChange={(e) =>
                onUpdateCounterOffer({
                  match401kPct: Number(e.target.value) / 100,
                })
              }
              className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[14px]">
              <label htmlFor="sim-rsu-cliff" className="font-semibold text-[#111014]">
                2. RSU equity vesting cliff
              </label>
              <span className="tabular-nums font-bold text-[#5A41F0]">
                {opt.rsuCliffMonths} months
              </span>
            </div>
            <input
              id="sim-rsu-cliff"
              type="range"
              min={0}
              max={24}
              step={3}
              value={opt.rsuCliffMonths}
              onChange={(e) =>
                onUpdateCounterOffer({ rsuCliffMonths: Number(e.target.value) })
              }
              className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[14px]">
              <label
                htmlFor="sim-clawback-months"
                className="font-semibold text-[#111014]"
              >
                3. Signing-bonus clawback window
              </label>
              <span className="tabular-nums font-bold text-[#5A41F0]">
                {opt.clawbackMonths} mos (
                {opt.isClawbackProrated ? "Prorated" : "100% gross cliff"})
              </span>
            </div>
            <input
              id="sim-clawback-months"
              type="range"
              min={0}
              max={36}
              step={6}
              value={opt.clawbackMonths}
              onChange={(e) =>
                onUpdateCounterOffer({ clawbackMonths: Number(e.target.value) })
              }
              className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-[14px]">
                <label htmlFor="sim-noncompete" className="font-semibold text-[#111014]">
                  4. Non-compete duration
                </label>
                <span className="tabular-nums font-bold text-[#111014]">
                  {opt.nonCompeteMonths} mos
                </span>
              </div>
              <input
                id="sim-noncompete"
                type="range"
                min={0}
                max={24}
                step={3}
                value={opt.nonCompeteMonths}
                onChange={(e) =>
                  onUpdateCounterOffer({
                    nonCompeteMonths: Number(e.target.value),
                  })
                }
                className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
              />
            </div>

            <div className="flex items-center justify-between rounded-[14px] border border-[#E3E2E8] bg-[#F6F6F8] px-3.5 py-2.5">
              <div>
                <p className="text-[14px] font-semibold text-[#111014]">
                  5. Monthly prorated clawback
                </p>
                <p className="text-[12px] font-medium text-[#6B6A73]">
                  Removes 22% gross tax trap
                </p>
              </div>
              <input
                type="checkbox"
                checked={opt.isClawbackProrated}
                onChange={(e) =>
                  onUpdateCounterOffer({
                    isClawbackProrated: e.target.checked,
                  })
                }
                aria-label="Monthly Prorated Clawback"
                className="h-4 w-4 cursor-pointer rounded-[6px] border-[#CFCED6] accent-[#6E56FF]"
              />
            </div>
          </div>
        </div>
      )}

      {baselineParams.dealType === "APARTMENT_LEASE" && (
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-[14px]">
              <label htmlFor="sim-lease-deposit" className="font-semibold text-[#111014]">
                1. Upfront security deposit
              </label>
              <span className="tabular-nums font-bold text-[#5A41F0]">
                {fmtUSD(opt.securityDepositUSD)}
                {comparison.upfrontCashFreedUSD > 0 &&
                  ` (+${fmtUSD(comparison.upfrontCashFreedUSD)} freed)`}
              </span>
            </div>
            <input
              id="sim-lease-deposit"
              type="range"
              min={0}
              max={Math.max(6000, baselineParams.monthlyRentUSD * 2)}
              step={250}
              value={opt.securityDepositUSD}
              onChange={(e) =>
                onUpdateCounterOffer({
                  securityDepositUSD: Number(e.target.value),
                })
              }
              className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[14px]">
              <label htmlFor="sim-junk-fees" className="font-semibold text-[#111014]">
                2. Mandatory monthly add-on fees
              </label>
              <span className="tabular-nums font-bold text-[#5A41F0]">
                {fmtUSD(opt.junkFeesMonthlyUSD)}/mo (
                {fmtUSD(opt.junkFeesMonthlyUSD * 12)}/yr)
              </span>
            </div>
            <input
              id="sim-junk-fees"
              type="range"
              min={0}
              max={300}
              step={5}
              value={opt.junkFeesMonthlyUSD}
              onChange={(e) =>
                onUpdateCounterOffer({
                  junkFeesMonthlyUSD: Number(e.target.value),
                })
              }
              className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-[14px]">
                <label htmlFor="sim-lease-notice" className="font-semibold text-[#111014]">
                  3. Auto-renewal notice period
                </label>
                <span className="tabular-nums font-bold text-[#111014]">
                  {opt.autoRenewalNoticeDays} days
                </span>
              </div>
              <input
                id="sim-lease-notice"
                type="range"
                min={15}
                max={90}
                step={15}
                value={opt.autoRenewalNoticeDays}
                onChange={(e) =>
                  onUpdateCounterOffer({
                    autoRenewalNoticeDays: Number(e.target.value),
                  })
                }
                className="mt-2 w-full cursor-pointer accent-[#6E56FF]"
              />
            </div>

            <div className="flex items-center justify-between rounded-[14px] border border-[#E3E2E8] bg-[#F6F6F8] px-3.5 py-2.5">
              <div>
                <p className="text-[14px] font-semibold text-[#111014]">
                  4. Move-out photo checklist
                </p>
                <p className="text-[12px] font-medium text-[#6B6A73]">
                  Cuts withholding risk 18% → 12%
                </p>
              </div>
              <input
                type="checkbox"
                checked={opt.moveOutChecklistProtected}
                onChange={(e) =>
                  onUpdateCounterOffer({
                    moveOutChecklistProtected: e.target.checked,
                  })
                }
                aria-label="Move-Out Checklist Protected"
                className="h-4 w-4 cursor-pointer rounded-[6px] border-[#CFCED6] accent-[#6E56FF]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}