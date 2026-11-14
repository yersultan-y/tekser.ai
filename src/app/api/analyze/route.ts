import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import {
  calculateDealMetrics,
  sanitizeContractParams,
} from "@/lib/quant/engine";
import { parseContractDeterministicFallback } from "@/lib/quant/fallbackParser";
import { US_MACRO_CONSTANTS_2026, getStateRule } from "@/lib/quant/usStateRules";
import type {
  AnalyzeApiResponse,
  ContractInputParams,
  CounterOfferOverrides,
  DealType,
  ExtractedRedFlag,
  USStateCode,
} from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AI_TIMEOUT_MS = 3500;
const PRIMARY_EXTRACTION_MODEL = "gemini-3.8-flash";
const SECONDARY_EXTRACTION_MODEL = "gemini-4-hydrogen";
const TRIAGE_DECISION_MODEL = "gemini-decision-1";

const DEAL_TYPE_VALUES = [
  "FREELANCE_SOW",
  "JOB_OFFER",
  "APARTMENT_LEASE",
] as const;

const STATE_CODE_VALUES = [
  "CA",
  "TX",
  "NY",
  "FL",
  "IL",
  "WA",
  "MA",
  "OTHER",
] as const;

const AnalyzeRequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(20, "Please paste at least 20 characters of contract text to analyze.")
    .max(30000, "Contract text exceeds the 30,000-character request limit."),
  stateOverride: z.enum(STATE_CODE_VALUES).optional(),
  capitalCostAPR: z.number().min(0).max(0.5).optional(),
  include1099TaxDrag: z.boolean().optional(),
});

const ExtractedRedFlagZodSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(1).max(160),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM"]),
  originalClauseQuote: z.string().min(1).max(600),
  plainEnglishWhyItHurts: z.string().min(1).max(500),
});

const GeminiExtractionZodSchema = z.object({
  dealType: z.enum(DEAL_TYPE_VALUES),
  dealTitle: z.string().min(1).max(160),
  stateCode: z.enum(STATE_CODE_VALUES),
  headlineAmountUSD: z.number().finite().nonnegative(),
  monthlyRentUSD: z.number().finite().nonnegative().optional().default(0),
  estimatedHours: z.number().finite().nonnegative(),
  paymentTermsDays: z.number().finite().nonnegative(),
  revisionsCap: z.number().int().nullable().optional().default(null),
  killFeePct: z.number().finite().nonnegative(),
  lateFeeMonthlyPct: z.number().finite().nonnegative(),
  ipTransferUponPayment: z.boolean(),
  clawbackAmountUSD: z.number().finite().nonnegative().optional().default(0),
  clawbackMonths: z.number().int().nonnegative().optional().default(0),
  isClawbackProrated: z.boolean().optional().default(true),
  rsuYear1ValueUSD: z.number().finite().nonnegative().optional().default(0),
  rsuCliffMonths: z.number().int().nonnegative().optional().default(0),
  match401kPct: z.number().finite().nonnegative().optional().default(0),
  nonCompeteMonths: z.number().int().nonnegative().optional().default(0),
  securityDepositUSD: z.number().finite().nonnegative().optional().default(0),
  junkFeesMonthlyUSD: z.number().finite().nonnegative().optional().default(0),
  autoRenewalNoticeDays: z.number().int().nonnegative().optional().default(30),
  extractedRedFlags: z.array(ExtractedRedFlagZodSchema).max(12),
});

const GeminiTriageZodSchema = z.object({
  dealType: z.enum(DEAL_TYPE_VALUES),
  stateCode: z.enum(STATE_CODE_VALUES),
  hasUnilateralTrap: z.boolean(),
  requiresStatutoryCheck: z.boolean(),
});

const CONTRACT_EXTRACTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    dealType: {
      type: Type.STRING,
      enum: [...DEAL_TYPE_VALUES],
      description: "Classification of the consumer agreement.",
    },
    dealTitle: {
      type: Type.STRING,
      description: "Concise title of the agreement.",
    },
    stateCode: {
      type: Type.STRING,
      enum: [...STATE_CODE_VALUES],
      description: "Governing US state jurisdiction detected in the text.",
    },
    headlineAmountUSD: {
      type: Type.NUMBER,
      description:
        "Total project fee (SOW), annual base salary (Job Offer), or 12x monthly rent (Lease) in USD.",
    },
    monthlyRentUSD: {
      type: Type.NUMBER,
      description: "Monthly base rent in USD if APARTMENT_LEASE, else 0.",
    },
    estimatedHours: {
      type: Type.NUMBER,
      description:
        "Estimated hours (default 100 for SOW, 2080 for Job Offer, 12 for Lease).",
    },
    paymentTermsDays: {
      type: Type.NUMBER,
      description: "Net payment maturity days (e.g., 60, 30, 15).",
    },
    revisionsCap: {
      type: Type.INTEGER,
      nullable: true,
      description: "Maximum included revision rounds, or null if unlimited.",
    },
    killFeePct: {
      type: Type.NUMBER,
      description: "Kill fee as decimal (e.g., 0.25 for 25%, 0 for none).",
    },
    lateFeeMonthlyPct: {
      type: Type.NUMBER,
      description: "Monthly late interest rate as decimal (e.g., 0.015).",
    },
    ipTransferUponPayment: {
      type: Type.BOOLEAN,
      description:
        "True ONLY if IP transfer is explicitly conditioned on full payment.",
    },
    clawbackAmountUSD: {
      type: Type.NUMBER,
      description: "Signing bonus subject to clawback in USD (0 if none).",
    },
    clawbackMonths: {
      type: Type.INTEGER,
      description: "Clawback duration in months (0 if none).",
    },
    isClawbackProrated: {
      type: Type.BOOLEAN,
      description: "True if signing bonus repayment prorates monthly.",
    },
    rsuYear1ValueUSD: {
      type: Type.NUMBER,
      description: "Year-1 unvested RSU value in USD (0 if none).",
    },
    rsuCliffMonths: {
      type: Type.INTEGER,
      description: "RSU vesting cliff in months (0 if none).",
    },
    match401kPct: {
      type: Type.NUMBER,
      description: "Employer 401(k) match as decimal (e.g., 0.02).",
    },
    nonCompeteMonths: {
      type: Type.INTEGER,
      description: "Post-employment non-compete duration in months (0 if none).",
    },
    securityDepositUSD: {
      type: Type.NUMBER,
      description: "Security deposit demanded in USD (0 if not a lease).",
    },
    junkFeesMonthlyUSD: {
      type: Type.NUMBER,
      description: "Sum of mandatory monthly non-rent fees in USD.",
    },
    autoRenewalNoticeDays: {
      type: Type.INTEGER,
      description: "Days advance notice required to stop lease rollover.",
    },
    extractedRedFlags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ["CRITICAL", "HIGH", "MEDIUM"],
          },
          originalClauseQuote: { type: Type.STRING },
          plainEnglishWhyItHurts: { type: Type.STRING },
        },
        required: [
          "id",
          "title",
          "severity",
          "originalClauseQuote",
          "plainEnglishWhyItHurts",
        ],
      },
    },
  },
  required: [
    "dealType",
    "dealTitle",
    "stateCode",
    "headlineAmountUSD",
    "estimatedHours",
    "paymentTermsDays",
    "killFeePct",
    "lateFeeMonthlyPct",
    "ipTransferUponPayment",
    "extractedRedFlags",
  ],
};

const CONTRACT_TRIAGE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    dealType: {
      type: Type.STRING,
      enum: [...DEAL_TYPE_VALUES],
    },
    stateCode: {
      type: Type.STRING,
      enum: [...STATE_CODE_VALUES],
    },
    hasUnilateralTrap: { type: Type.BOOLEAN },
    requiresStatutoryCheck: { type: Type.BOOLEAN },
  },
  required: [
    "dealType",
    "stateCode",
    "hasUnilateralTrap",
    "requiresStatutoryCheck",
  ],
};

function resolveExtractionModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  if (
    configured === PRIMARY_EXTRACTION_MODEL ||
    configured === SECONDARY_EXTRACTION_MODEL
  ) {
    return configured;
  }
  return PRIMARY_EXTRACTION_MODEL;
}

function normalizeDecimalRate(value: number, maxDecimal: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (value > maxDecimal && value <= 100) {
    return value / 100;
  }
  return Math.min(maxDecimal, value);
}

function buildRecommendedCounterOffer(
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
  const legalMonthCap = stateRule.maxDepositMonths ?? 1;
  const targetDeposit = Math.min(
    params.securityDepositUSD,
    params.monthlyRentUSD * Math.min(1, legalMonthCap)
  );

  return {
    securityDepositUSD: targetDeposit,
    junkFeesMonthlyUSD: Math.min(params.junkFeesMonthlyUSD, 25),
    autoRenewalNoticeDays: Math.min(params.autoRenewalNoticeDays, 30),
    moveOutChecklistProtected: true,
  };
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

async function runGeminiExtraction(
  apiKey: string,
  rawText: string,
  stateOverride?: USStateCode
): Promise<{
  modelUsed: string;
  dealType: DealType;
  dealTitle: string;
  stateCode: USStateCode;
  headlineAmountUSD: number;
  monthlyRentUSD: number;
  estimatedHours: number;
  paymentTermsDays: number;
  revisionsCap: number | null;
  killFeePct: number;
  lateFeeMonthlyPct: number;
  ipTransferUponPayment: boolean;
  clawbackAmountUSD: number;
  clawbackMonths: number;
  isClawbackProrated: boolean;
  rsuYear1ValueUSD: number;
  rsuCliffMonths: number;
  match401kPct: number;
  nonCompeteMonths: number;
  securityDepositUSD: number;
  junkFeesMonthlyUSD: number;
  autoRenewalNoticeDays: number;
  extractedRedFlags: ExtractedRedFlag[];
}> {
  const ai = new GoogleGenAI({ apiKey });
  const extractionModel = resolveExtractionModel();

  const systemPrompt =
    "You are Tekser.ai's contract parameter extractor. Extract commercial deal variables and exact clause quotes strictly matching the JSON schema. Do NOT calculate financial projections, savings, or hourly rate reductions—only extract raw contractual inputs and concise red-flag clause quotes.";

  const userPrompt = [
    stateOverride
      ? `User selected governing US state hint: ${stateOverride}. Use this stateCode unless the contract clearly specifies a different US jurisdiction.`
      : "Detect governing US state code from contract text (CA, TX, NY, FL, IL, WA, MA, or OTHER).",
    "",
    "CONTRACT TEXT:",
    rawText,
  ].join("\n");

  const triageCall = ai.models.generateContent({
    model: TRIAGE_DECISION_MODEL,
    contents: `Classify agreement type, US state code, and trap flags:\n\n${rawText.slice(0, 6000)}`,
    config: {
      temperature: 0,
      maxOutputTokens: 160,
      responseMimeType: "application/json",
      responseSchema: CONTRACT_TRIAGE_SCHEMA,
    },
  });

  const extractionCall = ai.models.generateContent({
    model: extractionModel,
    contents: userPrompt,
    config: {
      temperature: 0.1,
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseSchema: CONTRACT_EXTRACTION_SCHEMA,
    },
  });

  const [triageSettled, extractionSettled] = await withTimeout(
    Promise.allSettled([triageCall, extractionCall]),
    AI_TIMEOUT_MS,
    "Gemini extraction"
  );

  if (extractionSettled.status !== "fulfilled") {
    throw extractionSettled.reason instanceof Error
      ? extractionSettled.reason
      : new Error("Primary extraction call failed");
  }

  const rawJsonText = extractionSettled.value.text;
  if (!rawJsonText || rawJsonText.trim().length === 0) {
    throw new Error("Gemini returned an empty extraction payload");
  }

  const parsedJson: unknown = JSON.parse(rawJsonText);
  const validated = GeminiExtractionZodSchema.parse(parsedJson);

  let resolvedDealType: DealType = validated.dealType;
  let resolvedStateCode: USStateCode = validated.stateCode;

  if (
    triageSettled.status === "fulfilled" &&
    typeof triageSettled.value.text === "string"
  ) {
    try {
      const triageParsed = GeminiTriageZodSchema.safeParse(
        JSON.parse(triageSettled.value.text)
      );
      if (triageParsed.success && resolvedStateCode === "OTHER") {
        resolvedStateCode = triageParsed.data.stateCode;
      }
      if (triageParsed.success && !resolvedDealType) {
        resolvedDealType = triageParsed.data.dealType;
      }
    } catch {
      // Non-fatal: primary extraction schema already validated
    }
  }

  if (stateOverride) {
    resolvedStateCode = stateOverride;
  }

  return {
    modelUsed: extractionModel,
    ...validated,
    dealType: resolvedDealType,
    stateCode: resolvedStateCode,
    killFeePct: normalizeDecimalRate(validated.killFeePct, 1.0),
    lateFeeMonthlyPct: normalizeDecimalRate(validated.lateFeeMonthlyPct, 0.1),
    match401kPct: normalizeDecimalRate(validated.match401kPct, 0.25),
  };
}

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "tekser.ai",
    engine: "deterministic-quant-v1",
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    primaryModel: resolveExtractionModel(),
    triageModel: TRIAGE_DECISION_MODEL,
  });
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const bodyCheck = AnalyzeRequestSchema.safeParse(rawBody);
  if (!bodyCheck.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: bodyCheck.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const { rawText, stateOverride, capitalCostAPR, include1099TaxDrag } =
    bodyCheck.data;

  const resolvedCapitalAPR =
    capitalCostAPR ?? US_MACRO_CONSTANTS_2026.REVOLVING_CREDIT_APR_DEFAULT;
  const resolved1099TaxDrag = include1099TaxDrag ?? false;
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (apiKey) {
    try {
      const aiResult = await runGeminiExtraction(
        apiKey,
        rawText,
        stateOverride
      );

      const candidateParams: ContractInputParams = sanitizeContractParams({
        dealType: aiResult.dealType,
        dealTitle: aiResult.dealTitle,
        stateCode: aiResult.stateCode,
        headlineAmountUSD: aiResult.headlineAmountUSD,
        monthlyRentUSD: aiResult.monthlyRentUSD,
        estimatedHours: aiResult.estimatedHours,
        capitalCostAPR: resolvedCapitalAPR,
        include1099TaxDrag: resolved1099TaxDrag,
        paymentTermsDays: aiResult.paymentTermsDays,
        revisionsCap: aiResult.revisionsCap,
        killFeePct: aiResult.killFeePct,
        lateFeeMonthlyPct: aiResult.lateFeeMonthlyPct,
        ipTransferUponPayment: aiResult.ipTransferUponPayment,
        clawbackAmountUSD: aiResult.clawbackAmountUSD,
        clawbackMonths: aiResult.clawbackMonths,
        isClawbackProrated: aiResult.isClawbackProrated,
        rsuYear1ValueUSD: aiResult.rsuYear1ValueUSD,
        rsuCliffMonths: aiResult.rsuCliffMonths,
        match401kPct: aiResult.match401kPct,
        nonCompeteMonths: aiResult.nonCompeteMonths,
        securityDepositUSD: aiResult.securityDepositUSD,
        junkFeesMonthlyUSD: aiResult.junkFeesMonthlyUSD,
        autoRenewalNoticeDays: aiResult.autoRenewalNoticeDays,
        moveOutChecklistProtected: false,
      });

      const baselineMetrics = calculateDealMetrics(candidateParams);
      const recommendedCounterOffer =
        buildRecommendedCounterOffer(candidateParams);

      const payload: AnalyzeApiResponse = {
        source: "gemini",
        modelUsed: aiResult.modelUsed,
        extractedParams: baselineMetrics.sanitizedInput,
        extractedRedFlags: aiResult.extractedRedFlags,
        baselineMetrics,
        recommendedCounterOffer,
      };

      return NextResponse.json(payload, { status: 200 });
    } catch (error) {
      const fallbackResult = parseContractDeterministicFallback(
        rawText,
        stateOverride
      );
      const candidateParams = sanitizeContractParams({
        ...fallbackResult,
        capitalCostAPR: resolvedCapitalAPR,
        include1099TaxDrag: resolved1099TaxDrag,
      });

      const baselineMetrics = calculateDealMetrics(candidateParams);
      const recommendedCounterOffer =
        buildRecommendedCounterOffer(candidateParams);

      const payload: AnalyzeApiResponse = {
        source: "deterministic-fallback",
        modelUsed: "local-heuristic-v1",
        extractedParams: baselineMetrics.sanitizedInput,
        extractedRedFlags: fallbackResult.extractedRedFlags,
        baselineMetrics,
        recommendedCounterOffer,
        warning:
          error instanceof Error
            ? `Live AI parser fell back to deterministic extraction (${error.message}). All financial math remains 100% exact.`
            : "Live AI parser fell back to deterministic extraction. All financial math remains 100% exact.",
      };

      return NextResponse.json(payload, { status: 200 });
    }
  }

  const fallbackResult = parseContractDeterministicFallback(
    rawText,
    stateOverride
  );
  const candidateParams = sanitizeContractParams({
    ...fallbackResult,
    capitalCostAPR: resolvedCapitalAPR,
    include1099TaxDrag: resolved1099TaxDrag,
  });

  const baselineMetrics = calculateDealMetrics(candidateParams);
  const recommendedCounterOffer =
    buildRecommendedCounterOffer(candidateParams);

  const payload: AnalyzeApiResponse = {
    source: "deterministic-fallback",
    modelUsed: "local-heuristic-v1",
    extractedParams: baselineMetrics.sanitizedInput,
    extractedRedFlags: fallbackResult.extractedRedFlags,
    baselineMetrics,
    recommendedCounterOffer,
    warning:
      "GEMINI_API_KEY is not set in server environment; executed instant deterministic regex extraction with full quant engine accuracy.",
  };

  return NextResponse.json(payload, { status: 200 });
}