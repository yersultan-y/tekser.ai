"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import presetsJson from "@/data/presets.json";
import { compareBaselineVsCounterOffer } from "@/lib/quant/engine";
import { MANDATORY_REGULATORY_DISCLAIMER } from "@/lib/quant/scriptGenerator";
import {
  US_MACRO_CONSTANTS_2026,
  US_STATE_OPTIONS,
  getStateRule,
} from "@/lib/quant/usStateRules";
import type {
  ActiveDealLedgerItem,
  ContractInputParams,
  CounterOfferOverrides,
  PresetsDataset,
  USPersonaPreset,
  USStateCode,
} from "@/types/domain";
import { ActiveDealLedger } from "./ActiveDealLedger";
import { IntroSplashAnimation } from "./IntroSplashAnimation";
import { MarqueeTicker } from "./MarqueeTicker";
import { ProPaywallPreview } from "./ProPaywallPreview";
import { ReviewsCarousel } from "./ReviewsCarousel";

const dataset = presetsJson as PresetsDataset;
export const STORAGE_KEY_WORKSPACE = "tekser_workspace_state_v1";
export const STORAGE_KEY_LEDGER = "tekser_active_ledger_v1";
export const SESSION_KEY_RETURN_SKIP = "tekser_skip_intro_once_v1";

export type SpecialistLevel = "Junior" | "Middle" | "Senior";

export interface StoredWorkspaceState {
  activePresetId: string | null;
  baselineParams: ContractInputParams;
  counterOfferOverrides: CounterOfferOverrides;
  rawText: string;
  specialistRole?: string;
  specialistStack?: string;
  specialistLevel?: SpecialistLevel;
  autoRunAnalyze?: boolean;
}

const SECTION_IDS = [
  { id: "hero", label: "Overview" },
  { id: "upload", label: "Check Offer" },
  { id: "deals", label: "Deals Tracker" },
  { id: "reviews", label: "Reviews" },
  { id: "pricing", label: "Pricing" },
  { id: "contact", label: "Contact" },
] as const;

const ROLES = [
  "Software / Backend Engineer",
  "Frontend / Full-Stack Engineer",
  "Product / UX Designer",
  "DevOps / Cloud Architect",
  "Data Scientist / AI Engineer",
  "Product Manager / Analyst",
] as const;

const STACKS = [
  "TypeScript · React · Node.js",
  "Python · Go · Kubernetes",
  "Java · Kotlin · AWS",
  "Figma · Design Systems · Web",
  "SQL · PyTorch · Snowflake",
] as const;

export function TekserLockup({ variant }: { variant: "on-white" | "on-ink" }) {
  const shieldFill = variant === "on-white" ? "#111014" : "#FFFFFF";
  const checkStroke = variant === "on-white" ? "#FFFFFF" : "#111014";
  const wordmarkColor = variant === "on-white" ? "text-[#111014]" : "text-white";

  return (
    <div
      className="inline-flex items-center gap-2.5 select-none"
      aria-label="tekser ai"
    >
      <svg
        className="h-7 w-7 shrink-0 sm:h-8 sm:w-8"
        viewBox="0 0 40 44"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 3C3.79086 3 2 4.79086 2 7V21.5C2 31.4 10.1 38.6 18.6 41.6C19.5 41.9 20.5 41.9 21.4 41.6C29.9 38.6 38 31.4 38 21.5V15L26 3H6Z"
          fill={shieldFill}
        />
        <path
          d="M26 3L38 15H29C27.3431 15 26 13.6569 26 12V3Z"
          fill="#6E56FF"
        />
        <path
          d="M13.5 22.5L18 27L27 17.5"
          stroke={checkStroke}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`text-[22px] leading-none font-extrabold tracking-[-0.04em] sm:text-[25px] ${wordmarkColor}`}
      >
        tekser<span className="ml-0.5 text-[#6E56FF]">ai</span>
      </span>
    </div>
  );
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

function buildInitialLedgerFromPresets(): ActiveDealLedgerItem[] {
  return dataset.presets.map((preset) => ({
    id: `ledger-${preset.id}`,
    dealTitle: preset.params.dealTitle,
    dealType: preset.params.dealType,
    stateCode: preset.params.stateCode,
    savedAtISO: "2026-11-01T00:00:00.000Z",
    params: preset.params,
    counterOfferParams: {
      ...preset.params,
      ...preset.recommendedCounterOffer,
    },
    revisionsUsed: preset.initialLedgerSeed.revisionsUsed,
    revisionsAllowed: preset.initialLedgerSeed.revisionsAllowed,
    milestoneInvoiceAmountUSD: preset.initialLedgerSeed.milestoneInvoiceAmountUSD,
    invoiceDaysUntilDue: preset.initialLedgerSeed.invoiceDaysUntilDue,
    leaseNoticeWindowDaysRemaining:
      preset.initialLedgerSeed.leaseNoticeWindowDaysRemaining,
  }));
}

function extractReadableUploadText(
  rawResult: string,
  fileName: string
): { text: string; notice: string | null } {
  const isBinaryContainer =
    rawResult.startsWith("%PDF-") || rawResult.startsWith("PK\u0003\u0004");

  if (!isBinaryContainer) {
    return { text: rawResult.slice(0, 25000), notice: null };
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
      notice: `Extracted readable text segments from ${fileName}. Review text below or paste plain text if compressed.`,
    };
  }

  return {
    text: "",
    notice: `${fileName} is a compressed binary PDF/DOCX. Please paste the contract text below or upload a .TXT / .MD file.`,
  };
}

export function TekserWorkspace() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const defaultPreset = dataset.presets[0];

  const [showIntro, setShowIntro] = useState(true);
  const [activeSection, setActiveSection] = useState<string>("hero");

  const [activePresetId, setActivePresetId] = useState<string | null>(
    defaultPreset.id
  );
  const [rawText, setRawText] = useState<string>(defaultPreset.rawContractText);
  const [baselineParams, setBaselineParams] = useState<ContractInputParams>(
    defaultPreset.params
  );
  const [counterOfferOverrides, setCounterOfferOverrides] =
    useState<CounterOfferOverrides>(defaultPreset.recommendedCounterOffer);

  const [specialistRole, setSpecialistRole] = useState<string>(ROLES[0]);
  const [specialistStack, setSpecialistStack] = useState<string>(STACKS[0]);
  const [specialistLevel, setSpecialistLevel] =
    useState<SpecialistLevel>("Senior");
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const [ledgerItems, setLedgerItems] = useState<ActiveDealLedgerItem[]>(() =>
    buildInitialLedgerFromPresets()
  );
  const [activeLedgerId, setActiveLedgerId] = useState<string>(
    `ledger-${defaultPreset.id}`
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const skipOnce = window.sessionStorage.getItem(SESSION_KEY_RETURN_SKIP);
      if (skipOnce === "1") {
        window.sessionStorage.removeItem(SESSION_KEY_RETURN_SKIP);
        setShowIntro(false);
      }

      const savedWorkspace = window.localStorage.getItem(STORAGE_KEY_WORKSPACE);
      if (savedWorkspace) {
        const parsed = JSON.parse(savedWorkspace) as StoredWorkspaceState;
        if (parsed?.baselineParams?.headlineAmountUSD) {
          setActivePresetId(parsed.activePresetId ?? null);
          setBaselineParams(parsed.baselineParams);
          setCounterOfferOverrides(parsed.counterOfferOverrides ?? {});
          if (parsed.rawText) setRawText(parsed.rawText);
          if (parsed.specialistRole) setSpecialistRole(parsed.specialistRole);
          if (parsed.specialistStack) setSpecialistStack(parsed.specialistStack);
          if (parsed.specialistLevel) setSpecialistLevel(parsed.specialistLevel);
        }
      }

      const savedLedger = window.localStorage.getItem(STORAGE_KEY_LEDGER);
      if (savedLedger) {
        const parsedLedger = JSON.parse(savedLedger) as ActiveDealLedgerItem[];
        if (Array.isArray(parsedLedger) && parsedLedger.length > 0) {
          setLedgerItems(parsedLedger);
          setActiveLedgerId(parsedLedger[0].id);
        }
      }
    } catch {
      // Safe fallback
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 240;
      for (let i = SECTION_IDS.length - 1; i >= 0; i--) {
        const el = document.getElementById(SECTION_IDS[i].id);
        if (el && el.offsetTop <= scrollPosition) {
          setActiveSection(SECTION_IDS[i].id);
          break;
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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
      };
      window.localStorage.setItem(
        STORAGE_KEY_WORKSPACE,
        JSON.stringify(payload)
      );
      window.localStorage.setItem(
        STORAGE_KEY_LEDGER,
        JSON.stringify(ledgerItems)
      );
    } catch {
      // Ignore storage quota errors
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
    ledgerItems,
  ]);

  const comparison = useMemo(
    () => compareBaselineVsCounterOffer(baselineParams, counterOfferOverrides),
    [baselineParams, counterOfferOverrides]
  );

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleSelectPreset = useCallback((preset: USPersonaPreset) => {
    setActivePresetId(preset.id);
    setRawText(preset.rawContractText);
    setBaselineParams(preset.params);
    setCounterOfferOverrides(preset.recommendedCounterOffer);
    setUploadedFileName(null);
    setUploadNotice(null);
    setActiveLedgerId(`ledger-${preset.id}`);
  }, []);

  const handleLoadSampleBadOffer = useCallback(() => {
    const jobOfferPreset =
      dataset.presets.find((p) => p.id === "job-offer-sf-ca") ??
      dataset.presets[0];
    handleSelectPreset(jobOfferPreset);
    const uploadEl = document.getElementById("upload");
    uploadEl?.scrollIntoView({ behavior: "smooth" });
  }, [handleSelectPreset]);

  const handleFileProcess = (file: File) => {
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const { text, notice } = extractReadableUploadText(
          reader.result,
          file.name
        );
        setUploadNotice(notice);
        if (text.length >= 20) {
          setRawText(text);
          setActivePresetId(null);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleProceedToAnalyzePage = useCallback(() => {
    if (rawText.trim().length < 20) {
      setUploadNotice(
        "Please paste at least 20 characters of contract text (or select a preset above) before running Check!."
      );
      const uploadEl = document.getElementById("upload");
      uploadEl?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    try {
      const payload: StoredWorkspaceState = {
        activePresetId,
        baselineParams,
        counterOfferOverrides,
        rawText: rawText.slice(0, 15000),
        specialistRole,
        specialistStack,
        specialistLevel,
        autoRunAnalyze: activePresetId === null,
      };
      window.localStorage.setItem(
        STORAGE_KEY_WORKSPACE,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage quota errors
    }
    router.push("/analyze");
  }, [
    router,
    activePresetId,
    baselineParams,
    counterOfferOverrides,
    rawText,
    specialistRole,
    specialistStack,
    specialistLevel,
  ]);

  const handleSaveCurrentToLedger = useCallback(() => {
    const newItem: ActiveDealLedgerItem = {
      id: `ledger-${Date.now()}`,
      dealTitle: comparison.baseline.sanitizedInput.dealTitle,
      dealType: comparison.baseline.dealType,
      stateCode: comparison.baseline.stateCode,
      savedAtISO: new Date().toISOString(),
      params: comparison.baseline.sanitizedInput,
      counterOfferParams: comparison.counterOffer.sanitizedInput,
      revisionsUsed: 1,
      revisionsAllowed: comparison.counterOffer.sanitizedInput.revisionsCap ?? 2,
      milestoneInvoiceAmountUSD: Math.round(
        comparison.baseline.headlineValueUSD / 2
      ),
      invoiceDaysUntilDue:
        comparison.counterOffer.sanitizedInput.paymentTermsDays || 15,
      leaseNoticeWindowDaysRemaining: 58,
    };
    setLedgerItems((prev) => [newItem, ...prev.slice(0, 9)]);
    setActiveLedgerId(newItem.id);
  }, [comparison]);

  const handleSelectLedgerItem = useCallback((item: ActiveDealLedgerItem) => {
    setActiveLedgerId(item.id);
    setBaselineParams(item.params);
    setCounterOfferOverrides(getDefaultRecommendedOverrides(item.params));
  }, []);

  const handleDeleteLedgerItem = useCallback(
    (id: string) => {
      setLedgerItems((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (activeLedgerId === id && next[0]) {
          setActiveLedgerId(next[0].id);
        }
        return next;
      });
    },
    [activeLedgerId]
  );

  const handleLogRevisionUsed = useCallback((id: string) => {
    setLedgerItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, revisionsUsed: item.revisionsUsed + 1 }
          : item
      )
    );
  }, []);

  const handleResetRevisionsUsed = useCallback((id: string) => {
    setLedgerItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, revisionsUsed: 1 } : item
      )
    );
  }, []);

  const handleAdvanceInvoiceDay = useCallback((id: string) => {
    setLedgerItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, invoiceDaysUntilDue: item.invoiceDaysUntilDue - 5 }
          : item
      )
    );
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white text-[#111014]">
      {showIntro && <IntroSplashAnimation onComplete={handleIntroComplete} />}

      {/* Minimalist Nameless Right-Side Dot Scroll Navigation */}
      <aside
        aria-label="Section Scroll Navigation"
        className="fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex"
      >
        {SECTION_IDS.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              aria-label={`Scroll to ${sec.label}`}
              className={`rounded-full transition-all duration-200 ${
                isActive
                  ? "h-6 w-2.5 bg-[#6E56FF]"
                  : "h-2.5 w-2.5 bg-[#CFCED6] hover:bg-[#6B6A73]"
              }`}
            />
          );
        })}
      </aside>

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 h-[72px] border-b border-[#E3E2E8] bg-white/85 backdrop-blur-md">
        <nav
          aria-label="Primary Navigation"
          className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-6 sm:px-10"
        >
          <div
            id="tekser-navbar-logo-anchor"
            className={`transition-opacity duration-150 ${
              showIntro ? "opacity-0" : "opacity-100"
            }`}
          >
            <a href="#hero" aria-label="tekser ai home">
              <TekserLockup variant="on-white" />
            </a>
          </div>

          <div className="hidden items-center gap-1 md:flex">
            {SECTION_IDS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`rounded-[10px] px-3.5 py-2 text-[15px] font-medium transition-colors ${
                  activeSection === sec.id
                    ? "bg-[#F4F2FF] font-semibold text-[#5A41F0]"
                    : "text-[#55545C] hover:bg-[#F6F6F8] hover:text-[#111014]"
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => scrollToSection("upload")}
              className="hidden h-10 items-center rounded-[14px] px-3.5 text-[14px] font-semibold text-[#111014] transition-colors hover:bg-[#F6F6F8] sm:inline-flex"
            >
              Upload contract
            </button>
            <button
              type="button"
              onClick={handleProceedToAnalyzePage}
              className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-[#111014] px-4.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#2A2930]"
            >
              <span>Check my offer</span>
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
        </nav>
      </header>

      <div
        className={`transition-all duration-500 ${
          showIntro ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        {/* SECTION 1: Hero */}
        <section
          id="hero"
          className="relative overflow-hidden bg-white pt-12 pb-16 sm:pt-20 sm:pb-24"
        >
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-6 sm:px-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex h-7 items-center rounded-full bg-[#E9E5FF] px-3.5 text-[13px] font-semibold tracking-[0.04em] text-[#4A33D9]">
                AI CONTRACT &amp; OFFER SHIELD · ZERO LOGIN
              </span>

              <h1 className="mt-5 text-[42px] leading-[46px] font-extrabold tracking-[-0.045em] text-[#111014] sm:text-[64px] sm:leading-[68px]">
                Check every offer <span className="text-[#6E56FF]">before</span>{" "}
                you sign.
              </h1>

              <p className="mt-5 max-w-[580px] text-[18px] leading-[29px] font-normal text-[#6B6A73] sm:text-[20px] sm:leading-[32px]">
                A calm, sharp friend who reads the fine print for you. Spot
                unfair IP traps, Net-60 float drag, and signing-bonus
                clawbacks—and generate a fair counter-offer in 60 seconds.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection("upload")}
                  className="inline-flex h-14 items-center gap-2.5 rounded-[14px] bg-[#6E56FF] px-6 text-[17px] font-semibold text-white transition-all hover:bg-[#5A41F0]"
                >
                  <span>Check my offer</span>
                  <svg
                    className="h-5 w-5"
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

                <button
                  type="button"
                  onClick={handleLoadSampleBadOffer}
                  className="inline-flex h-14 items-center gap-2 rounded-[14px] border border-[#CFCED6] bg-white px-6 text-[17px] font-semibold text-[#111014] transition-colors hover:bg-[#F6F6F8]"
                >
                  <span>Load sample bad offer</span>
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-4 text-[13px] font-medium text-[#6B6A73]">
                <span>✓ 100% Deterministic US Math</span>
                <span>·</span>
                <span>✓ 2026 State Statutes (CA, TX, NY, FL, WA, IL, MA)</span>
                <span>·</span>
                <span>✓ No signup wall</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                style={{ boxShadow: "0 24px 64px -16px rgba(17,16,20,.18)" }}
                className="fold rounded-[28px] border border-[#E3E2E8] bg-white p-6 sm:p-8"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#E3E2E8] pb-4 pr-4">
                  <div>
                    <span className="text-[12px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
                      LIVE CONTRACT CHECK PREVIEW
                    </span>
                    <h3 className="mt-0.5 text-[18px] font-bold text-[#111014]">
                      {comparison.baseline.sanitizedInput.dealTitle}
                    </h3>
                  </div>
                  <span className="tabular-nums inline-flex h-7 items-center rounded-full bg-[#FEF1F0] px-3 text-[13px] font-semibold text-[#B42318]">
                    ✕ Score {comparison.baseline.dealHealthScore}/100
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#E3E2E8] bg-[#FBFBFC] p-3.5">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FEF1F0] text-[13px] font-bold text-[#B42318]">
                        ✕
                      </span>
                      <div>
                        <p className="text-[14px] font-bold text-[#111014]">
                          Uncapped / Cliff Exposure
                        </p>
                        <p className="text-[12px] text-[#6B6A73]">
                          Erodes -$
                          {comparison.baseline.scopeOverrunCostUSD.toLocaleString(
                            "en-US",
                            { maximumFractionDigits: 0 }
                          )}{" "}
                          in unpaid scope/cliff risk
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#FEF1F0] px-2.5 py-0.5 text-[12px] font-semibold text-[#B42318]">
                      Risky
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#E3E2E8] bg-[#FBFBFC] p-3.5">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FFF6E5] text-[13px] font-bold text-[#B54708]">
                        !
                      </span>
                      <div>
                        <p className="text-[14px] font-bold text-[#111014]">
                          Working-Capital / Benefit Drag
                        </p>
                        <p className="text-[12px] text-[#6B6A73]">
                          Costs -$
                          {comparison.baseline.floatCostUSD.toLocaleString(
                            "en-US",
                            { maximumFractionDigits: 0 }
                          )}{" "}
                          at 22.36% APR benchmark
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#FFF6E5] px-2.5 py-0.5 text-[12px] font-semibold text-[#B54708]">
                      Review
                    </span>
                  </div>

                  <div className="rounded-[14px] border border-[#D3CBFF] bg-[#F4F2FF] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold tracking-[0.04em] text-[#4A33D9] uppercase">
                        SUGGESTED COUNTER-OFFER
                      </span>
                      <span className="tabular-nums rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[12px] font-semibold text-[#067647]">
                        ✓ +$
                        {comparison.totalRecoveredUSD.toLocaleString("en-US", {
                          maximumFractionDigits: 0,
                        })}{" "}
                        Recovered
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-[20px] font-medium text-[#111014]">
                      True net value jumps from{" "}
                      <strong className="line-through opacity-60">
                        $
                        {comparison.baseline.trueRiskAdjustedValueUSD.toLocaleString(
                          "en-US",
                          { maximumFractionDigits: 0 }
                        )}
                      </strong>{" "}
                      to{" "}
                      <strong className="text-[#067647]">
                        $
                        {comparison.counterOffer.trueRiskAdjustedValueUSD.toLocaleString(
                          "en-US",
                          { maximumFractionDigits: 0 }
                        )}
                      </strong>{" "}
                      with ready-to-send redlines.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleProceedToAnalyzePage}
                  className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[#111014] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#2A2930]"
                >
                  <span>Open full visual analytics</span>
                  <span>→</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* FULL-BLEED BLACK MARQUEE TICKER */}
        <MarqueeTicker />

        {/* SECTION 2: Contract Upload & Quick-Check Box */}
        <section
          id="upload"
          aria-label="Upload Contract or Offer for Analysis"
          className="bg-[#F6F6F8] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[13px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
                  STEP 1 · UPLOAD OR PASTE YOUR AGREEMENT
                </span>
                <h2 className="mt-2 text-[30px] leading-[36px] font-extrabold tracking-[-0.03em] text-[#111014] sm:text-[40px] sm:leading-[46px]">
                  Drop your contract and click{" "}
                  <span className="text-[#6E56FF]">Check!</span>
                </h2>
              </div>

              <button
                type="button"
                onClick={handleLoadSampleBadOffer}
                className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-[#D3CBFF] bg-[#F4F2FF] px-4 text-[14px] font-semibold text-[#4A33D9] transition-colors hover:bg-[#E9E5FF]"
              >
                <span>Load Sample Bad Offer ($145K SF Tech Offer)</span>
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {dataset.presets.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`rounded-[14px] border p-4 text-left transition-all ${
                      isSelected
                        ? "border-[#6E56FF] bg-[#F4F2FF] ring-2 ring-[#E9E5FF]"
                        : "border-[#E3E2E8] bg-white hover:border-[#CFCED6]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold tracking-wider text-[#55545C] uppercase">
                        {preset.badge}
                      </span>
                      {isSelected && (
                        <span className="rounded-full bg-[#6E56FF] px-2 py-0.5 text-[11px] font-semibold text-white">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[15px] font-bold text-[#111014]">
                      {preset.personaTitle}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-[28px] border border-[#E3E2E8] bg-white p-6 shadow-xs sm:p-8">
              <div className="grid grid-cols-1 gap-4 border-b border-[#E3E2E8] pb-6 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="landing-role-select"
                    className="block text-[13px] font-semibold text-[#111014]"
                  >
                    Specialist Role
                  </label>
                  <select
                    id="landing-role-select"
                    value={specialistRole}
                    onChange={(e) => setSpecialistRole(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-[10px] border border-[#CFCED6] bg-white px-3 text-[14px] font-medium text-[#111014] focus:border-[#6E56FF] focus:outline-none"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="landing-stack-select"
                    className="block text-[13px] font-semibold text-[#111014]"
                  >
                    Primary Stack
                  </label>
                  <select
                    id="landing-stack-select"
                    value={specialistStack}
                    onChange={(e) => setSpecialistStack(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-[10px] border border-[#CFCED6] bg-white px-3 text-[14px] font-medium text-[#111014] focus:border-[#6E56FF] focus:outline-none"
                  >
                    {STACKS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-[13px] font-semibold text-[#111014]">
                    Seniority Level
                  </span>
                  <div className="mt-1.5 grid h-11 grid-cols-3 gap-1 rounded-[10px] bg-[#F6F6F8] p-1">
                    {(["Junior", "Middle", "Senior"] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSpecialistLevel(lvl)}
                        className={`rounded-[8px] text-[13px] font-semibold transition-colors ${
                          specialistLevel === lvl
                            ? "bg-[#111014] text-white"
                            : "text-[#55545C] hover:text-[#111014]"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="landing-state-select"
                    className="block text-[13px] font-semibold text-[#111014]"
                  >
                    US State Jurisdiction
                  </label>
                  <select
                    id="landing-state-select"
                    value={baselineParams.stateCode}
                    onChange={(e) =>
                      setBaselineParams((prev) => ({
                        ...prev,
                        stateCode: e.target.value as USStateCode,
                      }))
                    }
                    className="mt-1.5 h-11 w-full rounded-[10px] border border-[#CFCED6] bg-white px-3 text-[14px] font-medium text-[#111014] focus:border-[#6E56FF] focus:outline-none"
                  >
                    {US_STATE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(true);
                  }}
                  onDragLeave={() => setIsDraggingOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileProcess(file);
                  }}
                  className={`flex flex-col items-center justify-center rounded-[28px] border-2 border-dashed p-6 text-center transition-colors lg:col-span-5 ${
                    isDraggingOver
                      ? "border-[#6E56FF] bg-[#F4F2FF]"
                      : "border-[#CFCED6] bg-[#FBFBFC]"
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F4F2FF] text-[#6E56FF]">
                    <svg
                      className="h-6 w-6"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <path d="m9 15 2 2 4-4" />
                    </svg>
                  </div>

                  <p className="mt-3 text-[16px] font-bold text-[#111014]">
                    {uploadedFileName
                      ? `Loaded: ${uploadedFileName}`
                      : "Drop your contract or offer (.TXT, .MD, .PDF)"}
                  </p>
                  <p className="mt-1 text-[13px] text-[#6B6A73]">
                    Or browse from your computer — processed with zero login
                  </p>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 h-10 rounded-[14px] border border-[#CFCED6] bg-white px-4 text-[14px] font-semibold text-[#111014] transition-colors hover:bg-[#F6F6F8]"
                  >
                    Browse files
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.pdf,.docx,.doc"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileProcess(file);
                      e.target.value = "";
                    }}
                    className="hidden"
                    aria-label="Upload contract file"
                  />
                </div>

                <div className="flex flex-col justify-between lg:col-span-7">
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="landing-contract-textarea"
                        className="text-[14px] font-semibold text-[#111014]"
                      >
                        Contract / Offer Text Preview
                      </label>
                      <span className="text-[12px] font-medium text-[#6B6A73]">
                        {rawText.length.toLocaleString("en-US")} chars
                      </span>
                    </div>

                    <textarea
                      id="landing-contract-textarea"
                      rows={6}
                      value={rawText}
                      onChange={(e) => {
                        setUploadNotice(null);
                        setRawText(e.target.value.slice(0, 25000));
                        setActivePresetId(null);
                      }}
                      placeholder="Paste your job offer, freelance SOW, or apartment lease clauses here..."
                      className="mt-2 w-full rounded-[14px] border border-[#CFCED6] bg-[#F6F6F8] p-4 font-mono text-[13px] leading-[21px] text-[#111014] focus:border-[#6E56FF] focus:bg-white focus:outline-none"
                    />

                    {uploadNotice && (
                      <div className="mt-2.5 rounded-[10px] border border-[#B54708]/25 bg-[#FFF6E5] px-3 py-2 text-[12px] font-medium text-[#B54708]">
                        {uploadNotice}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#E3E2E8] pt-4">
                    <p className="text-[13px] font-medium text-[#6B6A73]">
                      Opens full visual breakdown &amp; 60fps counter-offer
                      simulator on <code className="text-[#4A33D9]">/analyze</code>
                    </p>

                    <button
                      type="button"
                      onClick={handleProceedToAnalyzePage}
                      className="ml-auto inline-flex h-14 items-center gap-3 rounded-[14px] bg-[#6E56FF] px-8 text-[17px] font-bold text-white shadow-sm transition-all hover:bg-[#5A41F0]"
                    >
                      <span>Check!</span>
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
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
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Active Deals Tracking Ledger */}
        <section id="deals" className="bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
            <ActiveDealLedger
              ledgerItems={ledgerItems}
              activeLedgerId={activeLedgerId}
              currentComparison={comparison}
              onSaveCurrentToLedger={handleSaveCurrentToLedger}
              onSelectLedgerItem={handleSelectLedgerItem}
              onDeleteLedgerItem={handleDeleteLedgerItem}
              onLogRevisionUsed={handleLogRevisionUsed}
              onResetRevisionsUsed={handleResetRevisionsUsed}
              onAdvanceInvoiceDay={handleAdvanceInvoiceDay}
            />
          </div>
        </section>

        {/* SECTION 4: Right-to-Left Reviews Carousel */}
        <ReviewsCarousel />

        {/* SECTION 5: B2C Pricing & ROI Preview */}
        <section id="pricing" className="bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
            <ProPaywallPreview comparison={comparison} />
          </div>
        </section>

        {/* SECTION 6: Ink Footer (#111014) */}
        <footer id="contact" className="bg-[#111014] text-white">
          <div className="mx-auto max-w-[1200px] px-6 py-16 sm:px-10">
            <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-12 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <TekserLockup variant="on-ink" />
                <p className="mt-4 max-w-sm text-[14px] leading-[22px] text-[#CFCED6]">
                  A calm, sharp friend who reads the fine print for you. Verify
                  job offers, freelance SOWs, and residential leases before you
                  sign.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    setShowIntro(true);
                  }}
                  className="mt-4 text-[12px] font-semibold text-[#B3A6FF] underline-offset-4 hover:underline"
                >
                  Replay 3.2s intro animation
                </button>
              </div>

              <div className="lg:col-span-3">
                <p className="text-[13px] font-semibold tracking-[0.06em] text-[#B3A6FF] uppercase">
                  NAVIGATION
                </p>
                <ul className="mt-3 space-y-2.5 text-[14px] text-[#CFCED6]">
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection("upload")}
                      className="hover:text-white"
                    >
                      Contract &amp; Offer Check
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleProceedToAnalyzePage}
                      className="hover:text-white"
                    >
                      Visual Analytics (/analyze)
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection("deals")}
                      className="hover:text-white"
                    >
                      Active Deals Tracker
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection("reviews")}
                      className="hover:text-white"
                    >
                      Customer Reviews
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection("pricing")}
                      className="hover:text-white"
                    >
                      Pricing &amp; Plans
                    </button>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-5">
                <p className="text-[13px] font-semibold tracking-[0.06em] text-[#B3A6FF] uppercase">
                  CONTACT US · AY COMPANY TEAM
                </p>
                <p className="mt-2 text-[14px] leading-[22px] text-[#CFCED6]">
                  Reach out directly to our founders via Email or LinkedIn:
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-[16px] border border-white/15 bg-white/5 p-4">
                    <p className="text-[14px] font-bold text-white">
                      Yersultan Yerkebulanuly
                    </p>
                    <p className="text-[12px] text-[#B3A6FF]">
                      Co-Founder &amp; Full-Stack Lead
                    </p>

                    <div className="mt-3 space-y-2 text-[13px]">
                      <a
                        href="mailto:yersultan.yerkebulanuly@gmail.com"
                        className="flex items-center gap-2 text-[#CFCED6] transition-colors hover:text-white"
                      >
                        <svg
                          className="h-4 w-4 shrink-0 text-[#B3A6FF]"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect width="20" height="16" x="2" y="4" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                        <span className="truncate">
                          yersultan.yerkebulanuly@gmail.com
                        </span>
                      </a>

                      <a
                        href="https://www.linkedin.com/in/yersultan-yerkebulanuly-ab23b9360/"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 font-semibold text-white transition-colors hover:text-[#B3A6FF]"
                      >
                        <svg
                          className="h-4 w-4 shrink-0 text-[#B3A6FF]"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                          <rect width="4" height="12" x="2" y="9" />
                          <circle cx="4" cy="4" r="2" />
                        </svg>
                        <span>LinkedIn Profile →</span>
                      </a>
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-white/15 bg-white/5 p-4">
                    <p className="text-[14px] font-bold text-white">
                      Amir Bushumbayev
                    </p>
                    <p className="text-[12px] text-[#B3A6FF]">
                      Co-Founder &amp; Quant Architect
                    </p>

                    <div className="mt-3 space-y-2 text-[13px]">
                      <a
                        href="mailto:bushumbaevamir@gmail.com"
                        className="flex items-center gap-2 text-[#CFCED6] transition-colors hover:text-white"
                      >
                        <svg
                          className="h-4 w-4 shrink-0 text-[#B3A6FF]"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect width="20" height="16" x="2" y="4" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                        <span className="truncate">
                          bushumbaevamir@gmail.com
                        </span>
                      </a>

                      <a
                        href="https://www.linkedin.com/in/bushumbayev1203/"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 font-semibold text-white transition-colors hover:text-[#B3A6FF]"
                      >
                        <svg
                          className="h-4 w-4 shrink-0 text-[#B3A6FF]"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                          <rect width="4" height="12" x="2" y="9" />
                          <circle cx="4" cy="4" r="2" />
                        </svg>
                        <span>LinkedIn Profile →</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3 text-[12px] leading-[18px] text-[#CFCED6]">
              <p>
                [DISCLAIMER: tekser ai provides AI-assisted analysis and is not
                a substitute for advice from a licensed lawyer.]
              </p>
              <p className="opacity-80">{MANDATORY_REGULATORY_DISCLAIMER}</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-[#CFCED6]">
              <span>© 2026 AY Company · tekser ai. All rights reserved.</span>
              <div className="flex items-center gap-3 font-semibold">
                <span className="text-white">EN</span>
                <span className="opacity-50">/</span>
                <span className="opacity-70">RU</span>
                <span className="opacity-50">/</span>
                <span className="opacity-70">KZ</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export { TekserWorkspace as DealShieldWorkspace };