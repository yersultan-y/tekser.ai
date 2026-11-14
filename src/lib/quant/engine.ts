import type {
  ContractInputParams,
  CounterOfferOverrides,
  DealComparisonResult,
  QuantEngineOutput,
  StatutoryAlert,
} from "@/types/domain";
import { US_MACRO_CONSTANTS_2026, getStateRule } from "./usStateRules";

/**
 * Clamps a numeric input safely into [min, max], converting NaN or Infinity to min.
 */
export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/**
 * Rounds a number strictly to 2 decimal places (cents precision) avoiding binary float drift.
 */
export function round2(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Deterministic convex scope-creep overrun ratio alpha_overrun(k) as a function of revision cap k.
 * Uncapped (null) models 3.5 excess unpaid rounds * 8% hours/round = 28.0% overrun.
 */
export function getScopeOverrunFactor(revisionsCap: number | null): number {
  if (revisionsCap === null) {
    return 0.28;
  }
  const roundedCap = Math.max(0, Math.round(revisionsCap));
  if (roundedCap <= 1) return 0.0;
  if (roundedCap === 2) return 0.068;
  if (roundedCap === 3) return 0.12;
  if (roundedCap === 4) return 0.18;
  return 0.23;
}

/**
 * Normalizes and clamps all input parameters to mathematically safe bounds
 * before any calculation runs (prevents division-by-zero, NaN, or Infinity).
 */
export function sanitizeContractParams(
  raw: ContractInputParams
): ContractInputParams {
  const isLease = raw.dealType === "APARTMENT_LEASE";

  const sanitizedMonthlyRent = isLease
    ? clampNumber(
        raw.monthlyRentUSD > 0
          ? raw.monthlyRentUSD
          : raw.headlineAmountUSD / 12,
        100,
        100000
      )
    : 0;

  const sanitizedHeadline = isLease
    ? round2(sanitizedMonthlyRent * 12)
    : clampNumber(raw.headlineAmountUSD, 100, 10_000_000);

  const defaultHours =
    raw.dealType === "JOB_OFFER"
      ? US_MACRO_CONSTANTS_2026.W2_STANDARD_ANNUAL_HOURS
      : isLease
        ? 12
        : 100;

  const rawHours =
    Number.isFinite(raw.estimatedHours) && raw.estimatedHours > 0
      ? raw.estimatedHours
      : defaultHours;

  const sanitizedRevisionsCap =
    raw.revisionsCap === null || !Number.isFinite(raw.revisionsCap)
      ? null
      : Math.round(clampNumber(raw.revisionsCap, 0, 20));

  return {
    dealType: raw.dealType,
    dealTitle: raw.dealTitle?.trim() || "Untitled Consumer Agreement",
    stateCode: raw.stateCode,
    headlineAmountUSD: sanitizedHeadline,
    monthlyRentUSD: round2(sanitizedMonthlyRent),
    estimatedHours: isLease ? 12 : clampNumber(rawHours, 1, 10000),
    capitalCostAPR: clampNumber(raw.capitalCostAPR, 0, 0.5),
    include1099TaxDrag: Boolean(raw.include1099TaxDrag),

    // FREELANCE_SOW fields
    paymentTermsDays: Math.round(clampNumber(raw.paymentTermsDays, 0, 180)),
    revisionsCap: sanitizedRevisionsCap,
    killFeePct: clampNumber(raw.killFeePct, 0, 1.0),
    lateFeeMonthlyPct: clampNumber(raw.lateFeeMonthlyPct, 0, 0.1),
    ipTransferUponPayment: Boolean(raw.ipTransferUponPayment),

    // JOB_OFFER fields
    clawbackAmountUSD: clampNumber(raw.clawbackAmountUSD, 0, 1_000_000),
    clawbackMonths: Math.round(clampNumber(raw.clawbackMonths, 0, 60)),
    isClawbackProrated: Boolean(raw.isClawbackProrated),
    rsuYear1ValueUSD: clampNumber(raw.rsuYear1ValueUSD, 0, 5_000_000),
    rsuCliffMonths: Math.round(clampNumber(raw.rsuCliffMonths, 0, 48)),
    match401kPct: clampNumber(raw.match401kPct, 0, 0.25),
    nonCompeteMonths: Math.round(clampNumber(raw.nonCompeteMonths, 0, 48)),

    // APARTMENT_LEASE fields
    securityDepositUSD: clampNumber(raw.securityDepositUSD, 0, 250_000),
    junkFeesMonthlyUSD: clampNumber(raw.junkFeesMonthlyUSD, 0, 5000),
    autoRenewalNoticeDays: Math.round(
      clampNumber(raw.autoRenewalNoticeDays, 0, 180)
    ),
    moveOutChecklistProtected: Boolean(raw.moveOutChecklistProtected),
  };
}

/**
 * Computes optional 2026 incremental 1099 Self-Employment FICA tax parity drag (C_tax).
 * Applies 7.65% employer-half FICA up to the $184,500 OASDI wage cap and 1.45% above.
 */
export function calculate1099TaxParityDrag(
  headlineValueUSD: number,
  include1099TaxDrag: boolean
): number {
  if (!include1099TaxDrag) {
    return 0;
  }
  const V0 = clampNumber(headlineValueUSD, 0, 10_000_000);
  const cap = US_MACRO_CONSTANTS_2026.OASDI_WAGE_CAP_2026;
  const belowCap = Math.min(V0, cap);
  const aboveCap = Math.max(0, V0 - cap);
  return round2(
    belowCap * US_MACRO_CONSTANTS_2026.SE_TAX_INCREMENTAL_RATE_BELOW_CAP +
      aboveCap * US_MACRO_CONSTANTS_2026.SE_TAX_INCREMENTAL_RATE_ABOVE_CAP
  );
}

/**
 * Evaluates all deterministic financial leakage equations and 2026 US state statutory guardrails
 * for Freelance SOWs, W-2 Job Offers, and Residential Apartment Leases.
 *
 * Pure function: zero side effects, zero LLM calls, <1ms execution time.
 */
export function calculateDealMetrics(
  rawParams: ContractInputParams
): QuantEngineOutput {
  const input = sanitizeContractParams(rawParams);
  const stateRule = getStateRule(input.stateCode);
  const V0 = input.headlineAmountUSD;
  const H_est = input.estimatedHours;
  const r_cap = input.capitalCostAPR;
  const statutoryAlerts: StatutoryAlert[] = [];

  let floatCostUSD = 0;
  let scopeOverrunCostUSD = 0;
  let riskExposureCostUSD = 0;
  let effectiveDelayDays = 0;
  let unpaidOverrunHours = 0;
  let clawbackRiskUSD = 0;
  let nonCompeteDragUSD = 0;
  let isNonCompeteStatutorilyVoid = false;
  let illegalExcessDepositUSD = 0;
  let maxLegalDepositUSD: number | null = null;
  let statutoryViolationDetected = false;

  if (input.dealType === "FREELANCE_SOW") {
    const headlineRate = V0 / H_est;

    // Equation 1A: Working-Capital Float & Delinquency Cost (C_float)
    const hasEnforcedLateFee = input.lateFeeMonthlyPct >= 0.01;
    const pLate = hasEnforcedLateFee
      ? US_MACRO_CONSTANTS_2026.PROB_LATE_WITH_PENALTY
      : US_MACRO_CONSTANTS_2026.PROB_LATE_WITHOUT_PENALTY;
    const overdueDays = hasEnforcedLateFee
      ? US_MACRO_CONSTANTS_2026.OVERDUE_DAYS_WITH_PENALTY
      : US_MACRO_CONSTANTS_2026.OVERDUE_DAYS_WITHOUT_PENALTY;

    effectiveDelayDays = round2(input.paymentTermsDays + pLate * overdueDays);
    floatCostUSD = round2(V0 * r_cap * (effectiveDelayDays / 365));

    // Equation 1B: Expected Scope-Creep Overrun Cost (C_scope)
    const overrunAlpha = getScopeOverrunFactor(input.revisionsCap);
    unpaidOverrunHours = round2(overrunAlpha * H_est);
    scopeOverrunCostUSD = round2(unpaidOverrunHours * headlineRate);

    // Equation 1C: Kill-Fee Cancellation Exposure (C_risk)
    const killGap = Math.max(
      0,
      US_MACRO_CONSTANTS_2026.TARGET_KILL_FEE_PCT - input.killFeePct
    );
    riskExposureCostUSD = round2(
      US_MACRO_CONSTANTS_2026.PROB_PROJECT_CANCELLATION * killGap * V0
    );

    if (!input.ipTransferUponPayment) {
      statutoryViolationDetected = true;
      statutoryAlerts.push({
        id: "sow-unprotected-ip-transfer",
        severity: "HIGH",
        title: "Unconditional Immediate IP Transfer Before Payment",
        citation: "Commercial Best-Practice Leverage Guardrail",
        summary:
          "IP transfers immediately upon creation rather than upon full payment receipt, eliminating final-milestone collection leverage.",
        illegalExcessUSD: 0,
        isNonCompeteVoid: false,
      });
    }
  } else if (input.dealType === "JOB_OFFER") {
    // Vertical 2.1: Benefits & 401(k) Match Gap vs. 4.0% Benchmark (C_float bucket)
    const matchGap = Math.max(
      0,
      US_MACRO_CONSTANTS_2026.BENCHMARK_401K_MATCH_PCT - input.match401kPct
    );
    floatCostUSD = round2(matchGap * V0);

    // Vertical 2.2: Unvested RSU Cliff Exposure (C_scope bucket)
    scopeOverrunCostUSD = round2(
      input.rsuYear1ValueUSD *
        US_MACRO_CONSTANTS_2026.RSU_CLIFF_RISK_ANNUAL_RATE *
        (input.rsuCliffMonths / 12)
    );

    // Vertical 2.3a: Signing-Bonus Clawback Expected Loss
    const clawbackProb =
      US_MACRO_CONSTANTS_2026.CLAWBACK_RISK_24M_BASE_RATE *
      (input.clawbackMonths / 24);
    const phiCliff = input.isClawbackProrated
      ? US_MACRO_CONSTANTS_2026.CLAWBACK_PRORATED_MULTIPLIER
      : 1.0;
    const tauTax = input.isClawbackProrated
      ? 1.0
      : US_MACRO_CONSTANTS_2026.CLAWBACK_GROSS_TAX_TRAP_MULTIPLIER;

    clawbackRiskUSD = round2(
      input.clawbackAmountUSD * clawbackProb * phiCliff * tauTax
    );

    // Vertical 2.3b: State Non-Compete Enforceability Check (usStateRules.ts)
    if (input.nonCompeteMonths > 0) {
      if (stateRule.nonCompeteStatus === "VOID_ALL") {
        isNonCompeteStatutorilyVoid = true;
        nonCompeteDragUSD = 0;
        statutoryViolationDetected = true;
        statutoryAlerts.push({
          id: "job-noncompete-void-ca",
          severity: "CRITICAL",
          title: `STATUTORILY VOID NON-COMPETE IN ${stateRule.stateName.toUpperCase()}`,
          citation: stateRule.statutoryCitations.nonCompete,
          summary: `Under ${stateRule.statutoryCitations.nonCompete}, post-employment non-compete clauses are 100% void and unenforceable. Demand immediate deletion without trading away salary leverage.`,
          illegalExcessUSD: 0,
          isNonCompeteVoid: true,
        });
      } else if (
        stateRule.nonCompeteStatus === "WAGE_THRESHOLD_RESTRICTED" &&
        stateRule.nonCompeteWageThresholdUSD !== null &&
        V0 < stateRule.nonCompeteWageThresholdUSD
      ) {
        isNonCompeteStatutorilyVoid = true;
        nonCompeteDragUSD = 0;
        statutoryViolationDetected = true;
        statutoryAlerts.push({
          id: `job-noncompete-void-threshold-${stateRule.stateCode.toLowerCase()}`,
          severity: "CRITICAL",
          title: `NON-COMPETE VOID BELOW ${stateRule.stateCode} STATUTORY WAGE THRESHOLD`,
          citation: stateRule.statutoryCitations.nonCompete,
          summary: `Base salary ($${V0.toLocaleString("en-US")}) is below ${stateRule.stateName}'s $${stateRule.nonCompeteWageThresholdUSD.toLocaleString("en-US")} statutory threshold under ${stateRule.statutoryCitations.nonCompete}. Clause is unenforceable.`,
          illegalExcessUSD: 0,
          isNonCompeteVoid: true,
        });
      } else if (
        stateRule.nonCompeteStatus === "GARDEN_LEAVE_CAP_12M" &&
        stateRule.nonCompeteMaxMonths !== null
      ) {
        const cappedMonths = Math.min(
          input.nonCompeteMonths,
          stateRule.nonCompeteMaxMonths
        );
        nonCompeteDragUSD = round2(
          V0 * (cappedMonths / 12) * stateRule.nonCompeteLockoutRate
        );
        if (input.nonCompeteMonths > stateRule.nonCompeteMaxMonths) {
          statutoryViolationDetected = true;
          statutoryAlerts.push({
            id: "job-noncompete-ma-cap",
            severity: "HIGH",
            title: "NON-COMPETE EXCEEDS 12-MONTH MA STATUTORY CAP",
            citation: stateRule.statutoryCitations.nonCompete,
            summary: `${input.nonCompeteMonths}-month restriction violates Massachusetts' 12-month maximum & garden leave requirement (${stateRule.statutoryCitations.nonCompete}).`,
            illegalExcessUSD: 0,
            isNonCompeteVoid: false,
          });
        } else {
          statutoryAlerts.push({
            id: "job-noncompete-ma-garden-leave",
            severity: "INFO",
            title: "Massachusetts Garden Leave Mandate Applies",
            citation: stateRule.statutoryCitations.nonCompete,
            summary: `Under ${stateRule.statutoryCitations.nonCompete}, non-compete enforcement requires 50% garden leave pay or mutually agreed consideration.`,
            illegalExcessUSD: 0,
            isNonCompeteVoid: false,
          });
        }
      } else {
        nonCompeteDragUSD = round2(
          V0 * (input.nonCompeteMonths / 12) * stateRule.nonCompeteLockoutRate
        );
        statutoryAlerts.push({
          id: `job-noncompete-enforceable-${stateRule.stateCode.toLowerCase()}`,
          severity: "HIGH",
          title: `Enforceable ${input.nonCompeteMonths}-Month Non-Compete Career Lockout`,
          citation: stateRule.statutoryCitations.nonCompete,
          summary: `In ${stateRule.stateName}, non-compete covenants are enforceable (${stateRule.nonCompeteSummary}), creating $${nonCompeteDragUSD.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} in expected career mobility discount.`,
          illegalExcessUSD: 0,
          isNonCompeteVoid: false,
        });
      }
    }

    riskExposureCostUSD = round2(clawbackRiskUSD + nonCompeteDragUSD);
  } else {
    // Vertical 3: APARTMENT_LEASE
    const monthlyRent = input.monthlyRentUSD;

    // Statutory Deposit Cap Check (CA, NY, MA = 1 month; OTHER = 2 months; FL/TX/IL/WA = null)
    if (stateRule.maxDepositMonths !== null) {
      maxLegalDepositUSD = round2(stateRule.maxDepositMonths * monthlyRent);
      illegalExcessDepositUSD = round2(
        Math.max(0, input.securityDepositUSD - maxLegalDepositUSD)
      );
      if (illegalExcessDepositUSD > 0) {
        statutoryViolationDetected = true;
        statutoryAlerts.push({
          id: `lease-illegal-deposit-${stateRule.stateCode.toLowerCase()}`,
          severity: "CRITICAL",
          title: `ILLEGAL EXCESS SECURITY DEPOSIT IN ${stateRule.stateName.toUpperCase()}`,
          citation: stateRule.statutoryCitations.deposit,
          summary: `Demanded deposit ($${input.securityDepositUSD.toLocaleString("en-US")}) exceeds ${stateRule.stateName}'s ${stateRule.maxDepositMonths}-month statutory cap ($${maxLegalDepositUSD.toLocaleString("en-US")}) by $${illegalExcessDepositUSD.toLocaleString("en-US")} under ${stateRule.statutoryCitations.deposit}.`,
          illegalExcessUSD: illegalExcessDepositUSD,
          isNonCompeteVoid: false,
        });
      }
    }

    // Always surface state deposit return timeline & bad-faith multiplier guardrail
    statutoryAlerts.push({
      id: `lease-deposit-return-rule-${stateRule.stateCode.toLowerCase()}`,
      severity: "INFO",
      title: `${stateRule.stateName} Deposit Return Rule: ${stateRule.depositReturnSummary}`,
      citation: stateRule.statutoryCitations.deposit,
      summary: `Bad-faith withholding penalty: ${stateRule.badFaithDepositMultiplierLabel} (${stateRule.statutoryCitations.deposit}).`,
      illegalExcessUSD: illegalExcessDepositUSD,
      isNonCompeteVoid: false,
    });

    // 3.1: Security Deposit Float Lockup Cost (12 months + state statutory return days)
    const lockupDays = 365 + stateRule.depositReturnMaxDays;
    floatCostUSD = round2(input.securityDepositUSD * r_cap * (lockupDays / 365));

    // 3.2: Annualized Mandatory Junk Fees (C_scope bucket)
    scopeOverrunCostUSD = round2(12 * input.junkFeesMonthlyUSD);

    // 3.3: Auto-Renewal Rollover & Deposit Withholding Exposure (C_risk bucket)
    const rolloverRisk =
      (input.autoRenewalNoticeDays / 60) *
      US_MACRO_CONSTANTS_2026.LEASE_ROLLOVER_RISK_60D_RATE *
      monthlyRent;
    const pWithhold = input.moveOutChecklistProtected
      ? US_MACRO_CONSTANTS_2026.LEASE_WITHHOLD_RISK_PROTECTED
      : US_MACRO_CONSTANTS_2026.LEASE_WITHHOLD_RISK_BASELINE;
    const withholdRisk = pWithhold * input.securityDepositUSD;

    riskExposureCostUSD = round2(rolloverRisk + withholdRisk);
  }

  // Optional 2026 1099 vs. W-2 Tax Parity Drag (C_tax)
  const taxParityDragUSD = calculate1099TaxParityDrag(
    V0,
    input.include1099TaxDrag
  );

  // Universal Summary Outputs (Section 2.5 of 03B)
  const totalHiddenLeakageUSD = round2(
    floatCostUSD + scopeOverrunCostUSD + riskExposureCostUSD + taxParityDragUSD
  );
  const leakagePctOfHeadline = round2((totalHiddenLeakageUSD / V0) * 100);
  const trueRiskAdjustedValueUSD = Math.max(
    0,
    round2(V0 - totalHiddenLeakageUSD)
  );

  const headlineUnitRateUSD =
    input.dealType === "APARTMENT_LEASE"
      ? round2(input.monthlyRentUSD)
      : round2(V0 / H_est);

  const totalEffectiveHours = round2(H_est + unpaidOverrunHours);
  const netRatePerContractedHourUSD = round2(trueRiskAdjustedValueUSD / H_est);
  const trueEffectiveHourlyRateUSD = round2(
    trueRiskAdjustedValueUSD / Math.max(1, totalEffectiveHours)
  );
  const trueMonthlyHousingCostUSD =
    input.dealType === "APARTMENT_LEASE"
      ? round2((V0 + totalHiddenLeakageUSD) / 12)
      : 0;

  const nonNegotiableMarkupQuoteUSD = round2(V0 + totalHiddenLeakageUSD);

  const statutoryPenalty = statutoryViolationDetected ? 10 : 0;
  const rawScore = Math.round(
    100 - 140 * (totalHiddenLeakageUSD / V0) - statutoryPenalty
  );
  const dealHealthScore = clampNumber(rawScore, 5, 99);

  const riskTier: QuantEngineOutput["riskTier"] =
    dealHealthScore < 55
      ? "HIGH FINANCIAL RISK"
      : dealHealthScore < 80
        ? "MODERATE LEAKAGE"
        : "PROTECTED DEAL";

  return {
    dealType: input.dealType,
    stateCode: input.stateCode,
    sanitizedInput: input,
    headlineValueUSD: V0,
    headlineUnitRateUSD,
    floatCostUSD,
    scopeOverrunCostUSD,
    riskExposureCostUSD,
    taxParityDragUSD,
    effectiveDelayDays,
    unpaidOverrunHours,
    totalEffectiveHours,
    clawbackRiskUSD,
    nonCompeteDragUSD,
    isNonCompeteStatutorilyVoid,
    illegalExcessDepositUSD,
    maxLegalDepositUSD,
    trueMonthlyHousingCostUSD,
    totalHiddenLeakageUSD,
    leakagePctOfHeadline,
    trueRiskAdjustedValueUSD,
    netRatePerContractedHourUSD,
    trueEffectiveHourlyRateUSD,
    nonNegotiableMarkupQuoteUSD,
    dealHealthScore,
    riskTier,
    statutoryViolationDetected,
    statutoryAlerts,
  };
}

/**
 * Merges baseline contract parameters with live What-If counter-offer overrides
 * and returns a complete paired comparison for charts, KPI deltas, and script injection.
 */
export function compareBaselineVsCounterOffer(
  baselineParams: ContractInputParams,
  overrides: CounterOfferOverrides
): DealComparisonResult {
  const baseline = calculateDealMetrics(baselineParams);
  const mergedCounterParams: ContractInputParams = {
    ...baseline.sanitizedInput,
    ...overrides,
  };
  const counterOffer = calculateDealMetrics(mergedCounterParams);

  const totalRecoveredUSD = round2(
    baseline.totalHiddenLeakageUSD - counterOffer.totalHiddenLeakageUSD
  );
  const netValueBoostPct =
    baseline.trueRiskAdjustedValueUSD > 0
      ? round2(
          ((counterOffer.trueRiskAdjustedValueUSD -
            baseline.trueRiskAdjustedValueUSD) /
            baseline.trueRiskAdjustedValueUSD) *
            100
        )
      : 0;

  const upfrontCashFreedUSD =
    baseline.dealType === "APARTMENT_LEASE"
      ? round2(
          Math.max(
            0,
            baseline.sanitizedInput.securityDepositUSD -
              counterOffer.sanitizedInput.securityDepositUSD
          )
        )
      : 0;

  return {
    baseline,
    counterOffer,
    totalRecoveredUSD,
    netValueBoostPct,
    floatRecoveredUSD: round2(baseline.floatCostUSD - counterOffer.floatCostUSD),
    scopeRecoveredUSD: round2(
      baseline.scopeOverrunCostUSD - counterOffer.scopeOverrunCostUSD
    ),
    riskRecoveredUSD: round2(
      baseline.riskExposureCostUSD - counterOffer.riskExposureCostUSD
    ),
    hoursSaved: round2(
      baseline.unpaidOverrunHours - counterOffer.unpaidOverrunHours
    ),
    upfrontCashFreedUSD,
  };
}