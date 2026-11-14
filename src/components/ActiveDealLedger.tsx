"use client";

import React, { useMemo, useState } from "react";
import { generateActionArtifacts } from "@/lib/quant/scriptGenerator";
import { getStateRule } from "@/lib/quant/usStateRules";
import type {
  ActiveDealLedgerItem,
  DealComparisonResult,
} from "@/types/domain";

interface ActiveDealLedgerProps {
  ledgerItems: ActiveDealLedgerItem[];
  activeLedgerId: string;
  currentComparison: DealComparisonResult;
  onSaveCurrentToLedger: () => void;
  onSelectLedgerItem: (item: ActiveDealLedgerItem) => void;
  onDeleteLedgerItem: (id: string) => void;
  onLogRevisionUsed: (id: string) => void;
  onResetRevisionsUsed: (id: string) => void;
  onAdvanceInvoiceDay: (id: string) => void;
}

export function ActiveDealLedger({
  ledgerItems,
  activeLedgerId,
  currentComparison,
  onSaveCurrentToLedger,
  onSelectLedgerItem,
  onDeleteLedgerItem,
  onLogRevisionUsed,
  onResetRevisionsUsed,
  onAdvanceInvoiceDay,
}: ActiveDealLedgerProps) {
  const [previewKind, setPreviewKind] = useState<
    "change-order" | "late-fee" | "deposit-demand" | null
  >(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const selectedItem =
    ledgerItems.find((item) => item.id === activeLedgerId) ?? ledgerItems[0];

  const isSowDeal = selectedItem?.dealType === "FREELANCE_SOW";
  const isLeaseDeal = selectedItem?.dealType === "APARTMENT_LEASE";

  const stateRule = getStateRule(
    selectedItem?.stateCode ?? currentComparison.baseline.stateCode
  );

  const revUsed = selectedItem?.revisionsUsed ?? 1;
  const revAllowed = selectedItem?.revisionsAllowed ?? 2;
  const isOverRevCap = revUsed > revAllowed;
  const daysUntilDue = selectedItem?.invoiceDaysUntilDue ?? 14;
  const isInvoiceOverdue = daysUntilDue < 0;
  const milestoneAmt =
    selectedItem?.milestoneInvoiceAmountUSD ??
    Math.round(currentComparison.baseline.headlineValueUSD / 2);

  const dailyFloatBurn =
    (milestoneAmt *
      currentComparison.baseline.sanitizedInput.capitalCostAPR) /
    365;

  const artifacts = useMemo(
    () =>
      generateActionArtifacts(currentComparison, {
        revisionsUsed: revUsed,
        revisionsAllowed: revAllowed,
        milestoneInvoiceAmountUSD: milestoneAmt,
        daysOverdue: Math.max(1, Math.abs(daysUntilDue)),
      }),
    [currentComparison, revUsed, revAllowed, milestoneAmt, daysUntilDue]
  );

  const excessRevs = Math.max(1, revUsed - revAllowed);
  const changeOrderHours =
    excessRevs *
    Math.max(
      2,
      Math.round(currentComparison.baseline.sanitizedInput.estimatedHours * 0.06)
    );
  const changeOrderDollar =
    changeOrderHours * currentComparison.baseline.headlineUnitRateUSD;

  const previewText =
    previewKind === "change-order"
      ? artifacts.scopeChangeOrderEmail
      : previewKind === "late-fee"
        ? artifacts.lateFeeDemandNotice
        : previewKind === "deposit-demand"
          ? artifacts.statutoryDepositDemandLetter
          : "";

  const handleCopyPreview = async () => {
    if (!previewText) return;
    try {
      await navigator.clipboard.writeText(previewText);
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <section
      aria-label="Active Deal Ledger Retention Widget"
      className="rounded-[20px] border border-[#E3E2E8] bg-white p-6 sm:p-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[13px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
            POST-SIGN RETENTION LEDGER · LOCALSTORAGE SAVED
          </span>
          <h3 className="mt-1 text-[20px] leading-[28px] font-bold tracking-[-0.02em] text-[#111014] sm:text-[24px] sm:leading-[32px]">
            Protect your deal <span className="text-[#6E56FF]">after</span> you
            sign
          </h3>
        </div>

        <button
          type="button"
          onClick={onSaveCurrentToLedger}
          className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-[#111014] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#2A2930]"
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
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>Track current deal in ledger</span>
        </button>
      </div>

      {/* Saved Deals Chips */}
      {ledgerItems.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {ledgerItems.map((item) => {
            const isSelected = selectedItem?.id === item.id;
            return (
              <div
                key={item.id}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  isSelected
                    ? "border-[#D3CBFF] bg-[#F4F2FF] text-[#4A33D9]"
                    : "border-[#E3E2E8] bg-[#F6F6F8] text-[#55545C] hover:bg-[#EEEEF2]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectLedgerItem(item)}
                  className="text-left"
                >
                  {item.dealTitle} ({item.stateCode})
                </button>
                {ledgerItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteLedgerItem(item.id)}
                    aria-label={`Remove ${item.dealTitle}`}
                    className="ml-1 text-[#6B6A73] hover:text-[#B42318]"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {selectedItem && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 1. Scope-Creep Revision Burn Meter (SOW) / Milestone Check (Offer & Lease) */}
          <div
            className={`rounded-[14px] border p-5 transition-colors ${
              isOverRevCap
                ? "border-[#B54708]/30 bg-[#FFF6E5]"
                : "border-[#E3E2E8] bg-[#FBFBFC]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-bold text-[#111014]">
                {isSowDeal
                  ? "1. Revision burn meter"
                  : "1. Deliverable & cliff checkpoints"}
              </span>
              <span
                className={`tabular-nums inline-flex h-7 items-center rounded-full px-3 text-[13px] font-semibold ${
                  isOverRevCap
                    ? "bg-[#FEF1F0] text-[#B42318]"
                    : "bg-[#ECFDF3] text-[#067647]"
                }`}
              >
                {isOverRevCap
                  ? `✕ ${revUsed}/${revAllowed} Over cap`
                  : `✓ ${revUsed}/${revAllowed} Logged`}
              </span>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EEEEF2]">
              <div
                className={`h-full transition-all ${
                  isOverRevCap ? "bg-[#B42318]" : "bg-[#6E56FF]"
                }`}
                style={{
                  width: `${Math.min(100, Math.round((revUsed / Math.max(1, revAllowed)) * 100))}%`,
                }}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onLogRevisionUsed(selectedItem.id)}
                className="h-9 rounded-[10px] bg-[#111014] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#2A2930]"
              >
                {isSowDeal ? "+ Log client revision" : "+ Log milestone check"}
              </button>
              {revUsed > 1 && (
                <button
                  type="button"
                  onClick={() => onResetRevisionsUsed(selectedItem.id)}
                  className="h-9 rounded-[10px] border border-[#CFCED6] bg-white px-3 text-[13px] font-semibold text-[#111014] hover:bg-[#F6F6F8]"
                >
                  Reset
                </button>
              )}
            </div>

            {isSowDeal && isOverRevCap && (
              <button
                type="button"
                onClick={() => setPreviewKind("change-order")}
                className="tabular-nums mt-3 inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-[#6E56FF] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#5A41F0]"
              >
                Generate +$
                {changeOrderDollar.toLocaleString("en-US", {
                  maximumFractionDigits: 0,
                })}{" "}
                change-order invoice
              </button>
            )}
          </div>

          {/* 2. Invoice Float & Overdue Countdown */}
          <div
            className={`rounded-[14px] border p-5 ${
              isInvoiceOverdue
                ? "border-[#B42318]/30 bg-[#FEF1F0]"
                : "border-[#E3E2E8] bg-[#FBFBFC]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-bold text-[#111014]">
                2.{" "}
                {isSowDeal
                  ? "Invoice float countdown"
                  : "Payout / bonus countdown"}
              </span>
              <span
                className={`tabular-nums inline-flex h-7 items-center rounded-full px-3 text-[13px] font-semibold ${
                  isInvoiceOverdue
                    ? "bg-[#FEF1F0] text-[#B42318]"
                    : "bg-[#FFF6E5] text-[#B54708]"
                }`}
              >
                {isInvoiceOverdue
                  ? `✕ ${Math.abs(daysUntilDue)}d Overdue`
                  : `! Due in ${daysUntilDue}d`}
              </span>
            </div>

            <p className="tabular-nums mt-2.5 text-[14px] leading-[22px] text-[#55545C]">
              Tracked payout:{" "}
              <strong className="text-[#111014]">
                ${milestoneAmt.toLocaleString("en-US")}
              </strong>{" "}
              · Daily float:{" "}
              <strong className="text-[#B54708]">
                ${dailyFloatBurn.toFixed(2)}/day
              </strong>{" "}
              at{" "}
              {(
                currentComparison.baseline.sanitizedInput.capitalCostAPR * 100
              ).toFixed(2)}
              % APR
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onAdvanceInvoiceDay(selectedItem.id)}
                className="h-9 rounded-[10px] border border-[#CFCED6] bg-white px-3 text-[13px] font-semibold text-[#111014] hover:bg-[#F6F6F8]"
              >
                Simulate +5 days →
              </button>
              {isSowDeal && (
                <button
                  type="button"
                  onClick={() => setPreviewKind("late-fee")}
                  className="h-9 rounded-[10px] bg-[#6E56FF] px-3 text-[13px] font-semibold text-white hover:bg-[#5A41F0]"
                >
                  1.5% late-fee notice
                </button>
              )}
            </div>
          </div>

          {/* 3. State Statutory Guardrail & Deposit Return Timer */}
          <div className="rounded-[14px] border border-[#E3E2E8] bg-[#FBFBFC] p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-bold text-[#111014]">
                3. {stateRule.stateName} statutory shield
              </span>
              <span className="tabular-nums inline-flex h-7 items-center rounded-full bg-[#E9E5FF] px-3 text-[13px] font-semibold text-[#4A33D9]">
                {isLeaseDeal
                  ? stateRule.depositReturnSummary
                  : stateRule.stateCode}
              </span>
            </div>

            <p className="mt-2.5 text-[14px] leading-[22px] text-[#55545C]">
              {isLeaseDeal ? (
                <>
                  Opt-out notice buffer:{" "}
                  <strong className="tabular-nums text-[#111014]">
                    {selectedItem.leaseNoticeWindowDaysRemaining} days
                  </strong>{" "}
                  · Remedy:{" "}
                  <strong className="text-[#111014]">
                    {stateRule.badFaithDepositMultiplierLabel}
                  </strong>
                </>
              ) : (
                <>
                  Non-compete rule:{" "}
                  <strong className="text-[#111014]">
                    {stateRule.nonCompeteSummary}
                  </strong>{" "}
                  ({stateRule.statutoryCitations.nonCompete})
                </>
              )}
            </p>

            {isLeaseDeal ? (
              <button
                type="button"
                onClick={() => setPreviewKind("deposit-demand")}
                className="mt-4 h-9 w-full rounded-[10px] border border-[#D3CBFF] bg-[#F4F2FF] px-3 text-[13px] font-semibold text-[#4A33D9] transition-colors hover:bg-[#E9E5FF]"
              >
                Preview {stateRule.stateCode} statutory deposit demand
              </button>
            ) : (
              <div className="mt-4 rounded-[10px] border border-[#E3E2E8] bg-white px-3 py-2 text-[12px] font-medium text-[#55545C]">
                Active citation: {stateRule.statutoryCitations.deposit}
              </div>
            )}
          </div>
        </div>
      )}

      {previewKind && (
        <div className="mt-6 rounded-[14px] border border-[#D3CBFF] bg-[#F4F2FF] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold tracking-[0.06em] text-[#4A33D9] uppercase">
              READY-TO-SEND ENFORCEMENT SCRIPT
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyPreview()}
                className="h-9 rounded-[10px] bg-[#6E56FF] px-3.5 text-[13px] font-semibold text-white hover:bg-[#5A41F0]"
              >
                {copiedPreview ? "Copied" : "Copy script"}
              </button>
              <button
                type="button"
                onClick={() => setPreviewKind(null)}
                className="h-9 rounded-[10px] border border-[#CFCED6] bg-white px-3 text-[13px] font-semibold text-[#111014]"
              >
                Close
              </button>
            </div>
          </div>
          <pre className="max-h-52 overflow-y-auto rounded-[10px] border border-[#E3E2E8] bg-white p-4 font-mono text-[13px] leading-[21px] whitespace-pre-wrap text-[#111014]">
            {previewText}
          </pre>
        </div>
      )}
    </section>
  );
}