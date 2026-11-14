"use client";

import React from "react";
import { US_MACRO_CONSTANTS_2026, US_STATE_OPTIONS } from "@/lib/quant/usStateRules";
import type {
  ContractInputParams,
  DealType,
  USStateCode,
} from "@/types/domain";

interface MicroDiagnosticBarProps {
  params: ContractInputParams;
  onUpdateParams: (patch: Partial<ContractInputParams>) => void;
}

const DEAL_TYPES: Array<{ id: DealType; label: string }> = [
  { id: "FREELANCE_SOW", label: "Freelance SOW" },
  { id: "JOB_OFFER", label: "W-2 Job Offer" },
  { id: "APARTMENT_LEASE", label: "Apartment Lease" },
];

export function MicroDiagnosticBar({
  params,
  onUpdateParams,
}: MicroDiagnosticBarProps) {
  const isCreditMode =
    Math.abs(
      params.capitalCostAPR - US_MACRO_CONSTANTS_2026.REVOLVING_CREDIT_APR_DEFAULT
    ) < 0.005;
  const isHysaMode =
    Math.abs(
      params.capitalCostAPR - US_MACRO_CONSTANTS_2026.HYSA_OPPORTUNITY_APR_DEFAULT
    ) < 0.005;

  const handleDealTypeSwitch = (nextType: DealType) => {
    if (nextType === params.dealType) return;
    if (nextType === "JOB_OFFER") {
      onUpdateParams({
        dealType: nextType,
        estimatedHours: US_MACRO_CONSTANTS_2026.W2_STANDARD_ANNUAL_HOURS,
        headlineAmountUSD:
          params.headlineAmountUSD < 30000 ? 145000 : params.headlineAmountUSD,
      });
    } else if (nextType === "APARTMENT_LEASE") {
      const rent =
        params.monthlyRentUSD > 0
          ? params.monthlyRentUSD
          : Math.max(1200, Math.round(params.headlineAmountUSD / 12));
      onUpdateParams({
        dealType: nextType,
        monthlyRentUSD: rent,
        headlineAmountUSD: rent * 12,
        estimatedHours: 12,
        securityDepositUSD:
          params.securityDepositUSD > 0 ? params.securityDepositUSD : rent * 2,
      });
    } else {
      onUpdateParams({
        dealType: nextType,
        estimatedHours:
          params.estimatedHours === 2080 || params.estimatedHours === 12
            ? 100
            : params.estimatedHours,
        headlineAmountUSD:
          params.headlineAmountUSD > 50000 && params.dealType === "JOB_OFFER"
            ? 8500
            : params.headlineAmountUSD,
      });
    }
  };

  return (
    <section
      aria-label="3-Step Micro-Diagnostic Bar"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
            SCREEN 2 · 3-STEP MICRO-DIAGNOSTIC (0ms CLIENT RE-COMPUTATION)
          </span>
          <h2 className="text-base font-bold text-slate-900">
            Verify Extracted Variables &amp; US State Statutory Jurisdiction
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          Active Deal: {params.dealTitle}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Step 1: Deal Type & US State */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-xs font-bold tracking-wide text-slate-700 uppercase">
            Step 1 · Deal Type &amp; Governing State
          </p>

          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-200/70 p-1">
            {DEAL_TYPES.map((dt) => (
              <button
                key={dt.id}
                type="button"
                onClick={() => handleDealTypeSwitch(dt.id)}
                className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition ${
                  params.dealType === dt.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {dt.label}
              </button>
            ))}
          </div>

          <div className="mt-3">
            <label
              htmlFor="diagnostic-state-select"
              className="block text-xs font-semibold text-slate-600"
            >
              US State Statutory Ruleset
            </label>
            <select
              id="diagnostic-state-select"
              value={params.stateCode}
              onChange={(e) =>
                onUpdateParams({ stateCode: e.target.value as USStateCode })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
            >
              {US_STATE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 2: Headline Value & Time / Deposit */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-xs font-bold tracking-wide text-slate-700 uppercase">
            Step 2 · Headline Value &amp; Baseline Units
          </p>

          <div className="mt-2.5 grid grid-cols-2 gap-3">
            {params.dealType === "APARTMENT_LEASE" ? (
              <>
                <div>
                  <label
                    htmlFor="diagnostic-monthly-rent"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Monthly Base Rent ($)
                  </label>
                  <input
                    id="diagnostic-monthly-rent"
                    type="number"
                    min={100}
                    max={100000}
                    step={50}
                    value={params.monthlyRentUSD}
                    onChange={(e) => {
                      const rent = Number(e.target.value) || 0;
                      onUpdateParams({
                        monthlyRentUSD: rent,
                        headlineAmountUSD: rent * 12,
                      });
                    }}
                    className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="diagnostic-deposit"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Security Deposit ($)
                  </label>
                  <input
                    id="diagnostic-deposit"
                    type="number"
                    min={0}
                    max={250000}
                    step={100}
                    value={params.securityDepositUSD}
                    onChange={(e) =>
                      onUpdateParams({
                        securityDepositUSD: Number(e.target.value) || 0,
                      })
                    }
                    className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="diagnostic-headline-usd"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    {params.dealType === "JOB_OFFER"
                      ? "Annual Base Salary ($)"
                      : "Contract Fee ($)"}
                  </label>
                  <input
                    id="diagnostic-headline-usd"
                    type="number"
                    min={100}
                    max={5000000}
                    step={100}
                    value={params.headlineAmountUSD}
                    onChange={(e) =>
                      onUpdateParams({
                        headlineAmountUSD: Number(e.target.value) || 100,
                      })
                    }
                    className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="diagnostic-hours"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    {params.dealType === "JOB_OFFER"
                      ? "Annual Hours"
                      : "Est. Hours"}
                  </label>
                  <input
                    id="diagnostic-hours"
                    type="number"
                    min={1}
                    max={10000}
                    step={5}
                    value={params.estimatedHours}
                    onChange={(e) =>
                      onUpdateParams({
                        estimatedHours: Number(e.target.value) || 1,
                      })
                    }
                    className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Step 3: Working-Capital Mode & 1099 Tax Parity */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold tracking-wide text-slate-700 uppercase">
              Step 3 · Cost of Capital &amp; Tax Parity
            </p>
            <span className="tabular-nums text-xs font-bold text-slate-900">
              {(params.capitalCostAPR * 100).toFixed(2)}% APR
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateParams({
                  capitalCostAPR:
                    US_MACRO_CONSTANTS_2026.REVOLVING_CREDIT_APR_DEFAULT,
                })
              }
              className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                isCreditMode
                  ? "border-amber-400 bg-amber-50 text-amber-900"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              Credit Float (22.36%)
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateParams({
                  capitalCostAPR:
                    US_MACRO_CONSTANTS_2026.HYSA_OPPORTUNITY_APR_DEFAULT,
                })
              }
              className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                isHysaMode
                  ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              HYSA Cash (4.50%)
            </button>
          </div>

          <div className="mt-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={params.include1099TaxDrag}
                onChange={(e) =>
                  onUpdateParams({ include1099TaxDrag: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Include 2026 1099 SE Tax Drag (+7.65% to $184.5K)</span>
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}