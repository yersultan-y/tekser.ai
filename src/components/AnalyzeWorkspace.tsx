"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import presetsJson from "@/data/presets.json";
import { compareBaselineVsCounterOffer } from "@/lib/quant/engine";
import { parseContractDeterministicFallback } from "@/lib/quant/fallbackParser";
import { MANDATORY_REGULATORY_DISCLAIMER } from "@/lib/quant/scriptGenerator";
import { US_MACRO_CONSTANTS_2026, getStateRule } from "@/lib/quant/usStateRules";
import type {
  AnalyzeApiResponse,
  ContractInputParams,
  CounterOfferOverrides,
  ExtractedRedFlag,
  PresetsDataset,
  USPersonaPreset,
  USStateCode,
} from "@/types/domain";
import { ActionArtifactsPanel } from "./ActionArtifactsPanel";
import { ContractInputPanel } from "./ContractInputPanel";
import { KpiScoreboard } from "./KpiScoreboard";
import { LeakageChart } from "./LeakageChart";
import { MicroDiagnosticBar } from "./MicroDiagnosticBar";
import { PresetSelector } from "./PresetSelector";
import { StatutoryAlertsAndTraps } from "./StatutoryAlertsAndTraps";
import {
  SESSION_KEY_RETURN_SKIP,
  STORAGE_KEY_WORKSPACE,
  TekserLockup,
  type SpecialistLevel,
  type StoredWorkspaceState,
} from "./TekserWorkspace";
import { WhatIfSimulator } from "./WhatIfSimulator";

const dataset = presetsJson as PresetsDataset;

function encodeBase64Url(jsonStr: string): string {
  const bytes = new TextEncoder().encode(jsonStr);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window
    .btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeBase64Url(encoded: string): string {
  const padded = encoded
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(encoded.length + ((4 - (encoded.length % 4)) % 4), "=");
  const binary = window.atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function getDefaultRecommendedOverrides(
  params: ContractInputParams
): CounterOfferOverrides {
  if (params.dealType === "FREELANCE_SOW") {
    return {
      paymentTermsDays: Math.min(params.paymentTermsDays, 15),
      revisionsCap:
        params.revisionsCap === null ? 2 : Math.min(params.revisionsCap, 2),
      killFeePct: Math.max(
        params.killFeePct,
        US_MACRO_CONSTANTS_2026.TARGET_KILL_FEE_PCT
      ),
      lateFeeMonthlyPct: Math.max(params.lateFeeMonthlyPct, 0.015),
      ipTransferUponPayment: true,
    };
  }
  if (params.dealType === "JOB_OFFER") {
    return {
      match401kPct: Math.max(
        params.match401kPct,
        US_MACRO_CONSTANTS_2026.BENCHMARK_401K_MATCH_PCT
      ),
      rsuCliffMonths:
        params.rsuCliffMonths > 0 ? Math.min(params.rsuCliffMonths, 6) : 0,
      clawbackMonths:
        params.clawbackMonths > 0 ? Math.min(params.clawbackMonths, 12) : 0,
      isClawbackProrated: true,
      nonCompeteMonths: 0,
    };
  }
  const stateRule = getStateRule(params.stateCode);
  const legalCap = stateRule.maxDepositMonths ?? 1;
  return {
    securityDepositUSD: Math.min(
      params.securityDepositUSD,
      params.monthlyRentUSD * Math.min(1, legalCap)
    ),
    junkFeesMonthlyUSD: Math.min(params.junkFeesMonthlyUSD, 25),
    autoRenewalNoticeDays: Math.min(params.autoRenewalNoticeDays, 30),
    moveOutChecklistProtected: true,
  };
}

export function AnalyzeWorkspace() {
  const defaultPreset = dataset.presets[0];

  const [activePresetId, setActivePresetId] = useState<string | null>(
    defaultPreset.id
  );
  const [rawText, setRawText] = useState<string>(defaultPreset.rawContractText);
  const [baselineParams, setBaselineParams] = useState<ContractInputParams>(
    defaultPreset.params
  );
  const [recommendedCounter, setRecommendedCounter] =
    useState<CounterOfferOverrides>(defaultPreset.recommendedCounterOffer);
  const [counterOfferOverrides, setCounterOfferOverrides] =
    useState<CounterOfferOverrides>(defaultPreset.recommendedCounterOffer);
  const [redFlags, setRedFlags] = useState<ExtractedRedFlag[]>(
    defaultPreset.extractedRedFlags
  );

  const [specialistRole, setSpecialistRole] = useState<string>(
    "Software / Backend Engineer"
  );
  const [specialistStack, setSpecialistStack] = useState<string>(
    "TypeScript · React · Node.js"
  );
  const [specialistLevel, setSpecialistLevel] =
    useState<SpecialistLevel>("Senior");

  const [showInputDrawer, setShowInputDrawer] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisBanner, setAnalysisBanner] = useState<{
    source: "gemini" | "deterministic-fallback";
    modelUsed: string;
    warning?: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const markSkipIntroOnReturn = useCallback(() => {
    try {
      window.sessionStorage.setItem(SESSION_KEY_RETURN_SKIP, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const runCustomContractAudit = useCallback(
    async (
      textToAnalyze: string,
      stateCode: USStateCode,
      apr: number,
      taxDrag: boolean
    ) => {
      setIsAnalyzing(true);
      setErrorMessage(null);
      try {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rawText: textToAnalyze,
            stateOverride: stateCode,
            capitalCostAPR: apr,
            include1099TaxDrag: taxDrag,
          }),
        });

        const data = (await response.json()) as
          | AnalyzeApiResponse
          | { error?: string };

        if (!response.ok || !("extractedParams" in data)) {
          const errMsg =
            "error" in data && data.error
              ? data.error
              : "Failed to analyze contract text.";
          setErrorMessage(errMsg);
          return;
        }

        setActivePresetId(null);
        setBaselineParams(data.extractedParams);
        setRecommendedCounter(data.recommendedCounterOffer);
        setCounterOfferOverrides(data.recommendedCounterOffer);
        setRedFlags(data.extractedRedFlags);
        setAnalysisBanner({
          source: data.source,
          modelUsed: data.modelUsed,
          warning: data.warning,
        });
      } catch {
        setErrorMessage(
          "Network error reaching /api/analyze. Check connection and try again."
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  // Hydrate from ?deal=... URL param or localStorage
  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const urlDealParam = searchParams.get("deal");
      if (urlDealParam) {
        const decoded = JSON.parse(
          decodeBase64Url(urlDealParam)
        ) as StoredWorkspaceState;
        if (decoded?.baselineParams?.headlineAmountUSD) {
          setActivePresetId(decoded.activePresetId ?? null);
          setBaselineParams(decoded.baselineParams);
          setCounterOfferOverrides(decoded.counterOfferOverrides ?? {});
          setRecommendedCounter(
            getDefaultRecommendedOverrides(decoded.baselineParams)
          );
          if (decoded.rawText) setRawText(decoded.rawText);

          if (decoded.activePresetId) {
            const foundPreset = dataset.presets.find(
              (p) => p.id === decoded.activePresetId
            );
            if (foundPreset) setRedFlags(foundPreset.extractedRedFlags);
          } else if (decoded.rawText) {
            const reparsed = parseContractDeterministicFallback(
              decoded.rawText,
              decoded.baselineParams.stateCode
            );
            setRedFlags(reparsed.extractedRedFlags);
          }
        }
      } else {
        const saved = window.localStorage.getItem(STORAGE_KEY_WORKSPACE);
        if (saved) {
          const parsed = JSON.parse(saved) as StoredWorkspaceState;
          if (parsed?.baselineParams?.headlineAmountUSD) {
            setActivePresetId(parsed.activePresetId ?? null);
            setBaselineParams(parsed.baselineParams);
            setCounterOfferOverrides(parsed.counterOfferOverrides ?? {});
            setRecommendedCounter(
              getDefaultRecommendedOverrides(parsed.baselineParams)
            );
            if (parsed.rawText) setRawText(parsed.rawText);
            if (parsed.specialistRole) setSpecialistRole(parsed.specialistRole);
            if (parsed.specialistStack)
              setSpecialistStack(parsed.specialistStack);
            if (parsed.specialistLevel)
              setSpecialistLevel(parsed.specialistLevel);

            if (parsed.activePresetId) {
              const foundPreset = dataset.presets.find(
                (p) => p.id === parsed.activePresetId
              );
              if (foundPreset) {
                setRedFlags(foundPreset.extractedRedFlags);
              }
            } else if (parsed.rawText) {
              const reparsed = parseContractDeterministicFallback(
                parsed.rawText,
                parsed.baselineParams.stateCode
              );
              setRedFlags(reparsed.extractedRedFlags);
            }

            if (parsed.autoRunAnalyze && parsed.rawText?.trim().length >= 20) {
              void runCustomContractAudit(
                parsed.rawText,
                parsed.baselineParams.stateCode,
                parsed.baselineParams.capitalCostAPR,
                parsed.baselineParams.include1099TaxDrag
              );
            }
          }
        }
      }
    } catch {
      // Safe fallback to default preset
    } finally {
      setHydrated(true);
    }
  }, [runCustomContractAudit]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredWorkspaceState = {
        activePresetId,
        baselineParams,
        counterOfferOverrides,
        rawText: rawText.slice(0, 12000),
        specialistRole,
        specialistStack,
        specialistLevel,
        autoRunAnalyze: false,
      };
      window.localStorage.setItem(
        STORAGE_KEY_WORKSPACE,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage errors
    }
  }, [
    hydrated,
    activePresetId,
    baselineParams,
    counterOfferOverrides,
    rawText,
    specialistRole,
    specialistStack,
    specialistLevel,
  ]);

  const comparison = useMemo(
    () => compareBaselineVsCounterOffer(baselineParams, counterOfferOverrides),
    [baselineParams, counterOfferOverrides]
  );

  const handleSelectPreset = useCallback((preset: USPersonaPreset) => {
    setActivePresetId(preset.id);
    setRawText(preset.rawContractText);
    setBaselineParams(preset.params);
    setRecommendedCounter(preset.recommendedCounterOffer);
    setCounterOfferOverrides(preset.recommendedCounterOffer);
    setRedFlags(preset.extractedRedFlags);
    setAnalysisBanner(null);
    setErrorMessage(null);
  }, []);

  const handleLoadSampleBadOffer = useCallback(() => {
    const badOffer =
      dataset.presets.find((p) => p.id === "job-offer-sf-ca") ??
      dataset.presets[0];
    handleSelectPreset(badOffer);
  }, [handleSelectPreset]);

  const handleUpdateBaselineParams = useCallback(
    (patch: Partial<ContractInputParams>) => {
      setBaselineParams((prev) => {
        const next = { ...prev, ...patch };
        const nextRec = getDefaultRecommendedOverrides(next);
        setRecommendedCounter(nextRec);
        if (patch.dealType && patch.dealType !== prev.dealType) {
          setCounterOfferOverrides(nextRec);
        }
        return next;
      });
    },
    []
  );

  const handleCopyShareLink = useCallback(async (): Promise<boolean> => {
    try {
      const payload: StoredWorkspaceState = {
        activePresetId,
        baselineParams,
        counterOfferOverrides,
        rawText: rawText.slice(0, 2500),
        specialistRole,
        specialistStack,
        specialistLevel,
      };
      const encoded = encodeBase64Url(JSON.stringify(payload));
      const shareUrl = `${window.location.origin}${window.location.pathname}?deal=${encoded}`;
      window.history.replaceState(null, "", `?deal=${encoded}`);
      await navigator.clipboard.writeText(shareUrl);
      return true;
    } catch {
      return false;
    }
  }, [
    activePresetId,
    baselineParams,
    counterOfferOverrides,
    rawText,
    specialistRole,
    specialistStack,
    specialistLevel,
  ]);

  return (
    <div className="min-h-screen bg-[#F6F6F8] text-[#111014]">
      <header className="sticky top-0 z-30 h-[72px] border-b border-[#E3E2E8] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              onClick={markSkipIntroOnReturn}
              aria-label="Back to tekser ai landing page"
            >
              <TekserLockup variant="on-white" />
            </Link>
            <span className="hidden h-5 w-[1px] bg-[#E3E2E8] sm:inline-block" />
            <Link
              href="/"
              onClick={markSkipIntroOnReturn}
              className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[14px] font-semibold text-[#55545C] transition-colors hover:bg-[#F6F6F8] hover:text-[#111014]"
            >
              <span>←</span>
              <span>Back to Landing Page</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadSampleBadOffer}
              className="hidden h-10 items-center rounded-[14px] border border-[#D3CBFF] bg-[#F4F2FF] px-3.5 text-[13px] font-semibold text-[#4A33D9] transition-colors hover:bg-[#E9E5FF] sm:inline-flex"
            >
              Load Sample Bad Offer
            </button>

            <button
              type="button"
              onClick={() => setShowInputDrawer((prev) => !prev)}
              className="inline-flex h-10 items-center gap-2 rounded-[14px] bg-[#111014] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#2A2930]"
            >
              <span>
                {showInputDrawer
                  ? "Hide Contract Input"
                  : "Upload / Paste Another Offer"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 lg:px-10">
        <section className="fold rounded-[28px] border border-[#E3E2E8] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 items-center rounded-full bg-[#E9E5FF] px-3 text-[12px] font-semibold text-[#4A33D9]">
                {specialistLevel} · {specialistRole}
              </span>
              <span className="inline-flex h-7 items-center rounded-full bg-[#F6F6F8] px-3 text-[12px] font-semibold text-[#55545C]">
                {specialistStack}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {dataset.presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                    activePresetId === preset.id
                      ? "bg-[#6E56FF] text-white"
                      : "bg-[#F6F6F8] text-[#55545C] hover:bg-[#EEEEF2] hover:text-[#111014]"
                  }`}
                >
                  {preset.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-[20px] border border-[#E3E2E8] bg-[#FBFBFC] p-5 md:grid-cols-3">
            <div>
              <span className="text-[12px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
                1. ADVERTISED HEADLINE
              </span>
              <p className="tabular-nums mt-1 text-[28px] font-extrabold text-[#111014]">
                $
                {comparison.baseline.headlineValueUSD.toLocaleString("en-US", {
                  maximumFractionDigits: 0,
                })}
              </p>
              <p className="mt-0.5 text-[13px] text-[#6B6A73]">
                {comparison.baseline.sanitizedInput.dealTitle}
              </p>
            </div>

            <div className="border-y border-[#E3E2E8] py-4 md:border-x md:border-y-0 md:px-6 md:py-0">
              <span className="text-[12px] font-semibold tracking-[0.06em] text-[#B42318] uppercase">
                2. HIDDEN CONTRACT LEAKAGE
              </span>
              <p className="tabular-nums mt-1 text-[28px] font-extrabold text-[#B42318]">
                -$
                {comparison.baseline.totalHiddenLeakageUSD.toLocaleString(
                  "en-US",
                  { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                )}
              </p>
              <p className="mt-0.5 text-[13px] text-[#6B6A73]">
                Erodes {comparison.baseline.leakagePctOfHeadline}% of headline
                value in {comparison.baseline.stateCode}
              </p>
            </div>

            <div>
              <span className="text-[12px] font-semibold tracking-[0.06em] text-[#067647] uppercase">
                3. WITH TEKSER AI COUNTER-OFFER
              </span>
              <p className="tabular-nums mt-1 text-[28px] font-extrabold text-[#067647]">
                +$
                {comparison.totalRecoveredUSD.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-[15px] font-bold">saved</span>
              </p>
              <p className="mt-0.5 text-[13px] text-[#6B6A73]">
                True net payout rises to{" "}
                <strong className="text-[#111014]">
                  $
                  {comparison.counterOffer.trueRiskAdjustedValueUSD.toLocaleString(
                    "en-US",
                    { maximumFractionDigits: 0 }
                  )}
                </strong>
              </p>
            </div>
          </div>
        </section>

        {showInputDrawer && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <PresetSelector
                presets={dataset.presets}
                activePresetId={activePresetId}
                onSelectPreset={handleSelectPreset}
              />
            </div>
            <div className="lg:col-span-7">
              <ContractInputPanel
                rawText={rawText}
                onRawTextChange={setRawText}
                selectedState={baselineParams.stateCode}
                onStateChange={(stateCode: USStateCode) =>
                  handleUpdateBaselineParams({ stateCode })
                }
                onAnalyze={() =>
                  runCustomContractAudit(
                    rawText,
                    baselineParams.stateCode,
                    baselineParams.capitalCostAPR,
                    baselineParams.include1099TaxDrag
                  )
                }
                isAnalyzing={isAnalyzing}
                analysisBanner={analysisBanner}
                errorMessage={errorMessage}
              />
            </div>
          </div>
        )}

        <MicroDiagnosticBar
          params={baselineParams}
          onUpdateParams={handleUpdateBaselineParams}
        />

        <KpiScoreboard comparison={comparison} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <LeakageChart comparison={comparison} />
          </div>
          <div className="lg:col-span-5">
            <WhatIfSimulator
              baselineParams={baselineParams}
              counterOfferOverrides={counterOfferOverrides}
              comparison={comparison}
              onUpdateCounterOffer={(patch) =>
                setCounterOfferOverrides((prev) => ({ ...prev, ...patch }))
              }
              onApplyRecommended={() =>
                setCounterOfferOverrides(recommendedCounter)
              }
              onResetToBaseline={() => setCounterOfferOverrides({})}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <StatutoryAlertsAndTraps
              baseline={comparison.baseline}
              redFlags={redFlags}
            />
          </div>
          <div className="lg:col-span-6">
            <ActionArtifactsPanel
              comparison={comparison}
              onCopyShareLink={handleCopyShareLink}
            />
          </div>
        </div>
      </main>

      <footer className="mt-12 border-t border-[#E3E2E8] bg-white py-8">
        <div className="mx-auto max-w-[1280px] px-4 text-[12px] leading-[18px] text-[#6B6A73] sm:px-6 lg:px-10">
          <p>{MANDATORY_REGULATORY_DISCLAIMER}</p>
        </div>
      </footer>
    </div>
  );
}