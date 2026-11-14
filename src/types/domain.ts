/**
 * Supported consumer agreement verticals in Tekser.ai.
 */
export type DealType = "FREELANCE_SOW" | "JOB_OFFER" | "APARTMENT_LEASE";

/**
 * Supported US state jurisdictions with verified 2026 statutory baselines.
 */
export type USStateCode =
  | "CA"
  | "TX"
  | "NY"
  | "FL"
  | "IL"
  | "WA"
  | "MA"
  | "OTHER";

/**
 * Severity classification for clause traps and statutory guardrails.
 */
export type TrapSeverity = "CRITICAL" | "HIGH" | "MEDIUM";

/**
 * State employee non-compete statutory enforceability status (2026).
 */
export type NonCompeteStatus =
  | "VOID_ALL"
  | "REASONABLE_COMMON_LAW"
  | "ENFORCEABLE_CHOICE_ACT"
  | "WAGE_THRESHOLD_RESTRICTED"
  | "GARDEN_LEAVE_CAP_12M";

/**
 * Working-capital opportunity cost mode shown in the 3-step micro-diagnostic.
 */
export type CapitalCostMode = "CREDIT_CARD_APR" | "HYSA_APY" | "CUSTOM";

/**
 * Verified 2026 statutory rule record for a US state.
 */
export interface StateStatutoryRule {
  stateCode: USStateCode;
  stateName: string;
  /** Primary statutory deadline for landlord deposit return (days). */
  depositReturnDays: number;
  /** Maximum statutory window (including itemized claim notice) for float modeling. */
  depositReturnMaxDays: number;
  /** Human-readable statutory return window summary. */
  depositReturnSummary: string;
  /** Statutory security deposit cap in months of rent, or null if no statewide cap. */
  maxDepositMonths: number | null;
  /** Bad-faith withholding statutory multiplier description. */
  badFaithDepositMultiplierLabel: string;
  /** Non-compete enforceability category in 2026. */
  nonCompeteStatus: NonCompeteStatus;
  /** Annual compensation threshold below which non-competes are void (if applicable). */
  nonCompeteWageThresholdUSD: number | null;
  /** Statutory duration cap in months (if applicable, e.g., 12 in MA). */
  nonCompeteMaxMonths: number | null;
  /** Deterministic career-lockout drag factor when enforceable. */
  nonCompeteLockoutRate: number;
  /** Human-readable non-compete status summary. */
  nonCompeteSummary: string;
  /** Exact statutory citations embedded in UI callouts and negotiation scripts. */
  statutoryCitations: {
    deposit: string;
    nonCompete: string;
  };
}

/**
 * Commercial parameters extracted from a contract (via Gemini JSON Schema or local fallback)
 * and editable at 60fps in the Micro-Diagnostic Bar & What-If Simulator.
 */
export interface ContractInputParams {
  dealType: DealType;
  dealTitle: string;
  stateCode: USStateCode;
  /** Project fee (SOW), annual base salary (Job Offer), or 12x monthly rent (Lease). */
  headlineAmountUSD: number;
  /** Monthly base rent in USD if APARTMENT_LEASE, else 0. */
  monthlyRentUSD: number;
  /** Estimated project hours (SOW), 2080 (Job Offer), or 12 months (Lease). */
  estimatedHours: number;
  /** Working-capital APR as decimal (e.g., 0.2236 for 22.36% Fed credit APR). */
  capitalCostAPR: number;
  /** Enables 2026 incremental 1099 SE FICA parity drag (7.65% up to $184,500, 1.45% above). */
  include1099TaxDrag: boolean;

  // --- FREELANCE_SOW fields ---
  /** Net payment maturity days (e.g., 60, 30, 15, 0). */
  paymentTermsDays: number;
  /** Maximum included revision rounds, or null if unlimited/uncapped. */
  revisionsCap: number | null;
  /** Early termination / kill-fee percentage as decimal (e.g., 0.25 for 25%). */
  killFeePct: number;
  /** Monthly late-payment penalty percentage as decimal (e.g., 0.015 for 1.5%/mo). */
  lateFeeMonthlyPct: number;
  /** True only if IP transfer is explicitly conditioned upon full payment. */
  ipTransferUponPayment: boolean;

  // --- JOB_OFFER fields ---
  /** Signing bonus or relocation clawback exposure in USD. */
  clawbackAmountUSD: number;
  /** Clawback retention duration in months. */
  clawbackMonths: number;
  /** True if signing bonus repayment prorates monthly; false if 100% cliff repayment. */
  isClawbackProrated: boolean;
  /** Year-1 unvested equity / RSU value subject to cliff in USD. */
  rsuYear1ValueUSD: number;
  /** Equity vesting cliff duration in months. */
  rsuCliffMonths: number;
  /** Employer 401(k) match percentage as decimal (e.g., 0.02 for 2%). */
  match401kPct: number;
  /** Post-employment non-compete restriction duration in months. */
  nonCompeteMonths: number;

  // --- APARTMENT_LEASE fields ---
  /** Total upfront security deposit demanded in USD. */
  securityDepositUSD: number;
  /** Sum of mandatory monthly non-rent junk fees (valet, tech, admin, pest) in USD. */
  junkFeesMonthlyUSD: number;
  /** Days advance written notice required to prevent automatic lease rollover. */
  autoRenewalNoticeDays: number;
  /** True if tenant enforces move-out photo documentation & statutory demand checklist. */
  moveOutChecklistProtected: boolean;
}

/**
 * Partial parameter override applied in the 60fps What-If counter-offer simulator.
 */
export type CounterOfferOverrides = Partial<ContractInputParams>;

/**
 * Clause-level red flag extracted by AI or local deterministic heuristic parser.
 */
export interface ExtractedRedFlag {
  id: string;
  title: string;
  severity: TrapSeverity;
  originalClauseQuote: string;
  plainEnglishWhyItHurts: string;
}

/**
 * Deterministic statutory guardrail alert emitted by engine.ts + usStateRules.ts.
 */
export interface StatutoryAlert {
  id: string;
  severity: "CRITICAL" | "HIGH" | "INFO";
  title: string;
  citation: string;
  summary: string;
  illegalExcessUSD: number;
  isNonCompeteVoid: boolean;
}

/**
 * Complete deterministic quantitative output returned by calculateDealMetrics().
 * Every dollar figure, rate, score, and chart segment is produced exclusively by engine.ts.
 */
export interface QuantEngineOutput {
  dealType: DealType;
  stateCode: USStateCode;
  sanitizedInput: ContractInputParams;

  /** Sanitized headline value V_0 in USD (annual rent for leases). */
  headlineValueUSD: number;
  /** Headline rate per contracted hour (or monthly rent for leases). */
  headlineUnitRateUSD: number;

  // --- Orthogonal Leakage Buckets ---
  /** Working-capital float / 401k match gap / deposit lockup drag (C_float). */
  floatCostUSD: number;
  /** Unpaid scope overrun / RSU cliff risk / annualized mandatory junk fees (C_scope). */
  scopeOverrunCostUSD: number;
  /** Kill-fee default / bonus clawback + non-compete / lease rollover + withholding (C_risk). */
  riskExposureCostUSD: number;
  /** Optional 2026 incremental 1099 self-employment FICA parity drag (C_tax). */
  taxParityDragUSD: number;

  // --- Sub-breakdown Diagnostics ---
  /** Effective cash-wait duration in days (Net terms + expected delinquency delay). */
  effectiveDelayDays: number;
  /** Expected unpaid revision overrun hours for FREELANCE_SOW. */
  unpaidOverrunHours: number;
  /** Expected total worked hours (estimatedHours + unpaidOverrunHours). */
  totalEffectiveHours: number;
  /** Signing-bonus clawback risk sub-component for JOB_OFFER. */
  clawbackRiskUSD: number;
  /** Enforceable non-compete career lockout drag sub-component for JOB_OFFER. */
  nonCompeteDragUSD: number;
  /** Statutory non-compete void flag (true in CA or below IL/WA wage thresholds). */
  isNonCompeteStatutorilyVoid: boolean;
  /** Illegal excess security deposit over state cap (APARTMENT_LEASE). */
  illegalExcessDepositUSD: number;
  /** Maximum legal security deposit in selected state (null if uncapped). */
  maxLegalDepositUSD: number | null;
  /** True effective monthly housing cost including annualized leakage (APARTMENT_LEASE). */
  trueMonthlyHousingCostUSD: number;

  // --- Universal Summary KPIs ---
  /** Sum of C_float + C_scope + C_risk + C_tax (L_total). */
  totalHiddenLeakageUSD: number;
  /** Hidden leakage as percentage of headline value (0..100+). */
  leakagePctOfHeadline: number;
  /** True risk-adjusted net value max(0, V_0 - L_total). */
  trueRiskAdjustedValueUSD: number;
  /** Net value per contracted hour (V_net / H_est). */
  netRatePerContractedHourUSD: number;
  /** True effective hourly rate including unpaid scope hours (V_net / (H_est + deltaH)). */
  trueEffectiveHourlyRateUSD: number;
  /** Gross price required so net take-home equals headline V_0 (V_0 + L_total). */
  nonNegotiableMarkupQuoteUSD: number;
  /** Deal Health Score clamped to [5, 99]. */
  dealHealthScore: number;
  /** Human-readable risk tier derived strictly from dealHealthScore. */
  riskTier: "HIGH FINANCIAL RISK" | "MODERATE LEAKAGE" | "PROTECTED DEAL";
  /** True if statutory violation or immediate unprotected IP transfer triggers score penalty. */
  statutoryViolationDetected: boolean;
  /** State statutory alerts and legal citations computed for this deal. */
  statutoryAlerts: StatutoryAlert[];
}

/**
 * Paired comparison between baseline contract and live counter-offer scenario.
 */
export interface DealComparisonResult {
  baseline: QuantEngineOutput;
  counterOffer: QuantEngineOutput;
  /** Net expected dollars recovered by counter-offer (baseline.leakage - counterOffer.leakage). */
  totalRecoveredUSD: number;
  /** Percentage boost in net risk-adjusted value from baseline to counter-offer. */
  netValueBoostPct: number;
  /** Individual bucket recoveries in USD. */
  floatRecoveredUSD: number;
  scopeRecoveredUSD: number;
  riskRecoveredUSD: number;
  /** Unpaid scope hours prevented (FREELANCE_SOW). */
  hoursSaved: number;
  /** Upfront deposit cash freed immediately on move-in (APARTMENT_LEASE). */
  upfrontCashFreedUSD: number;
}

/**
 * Structured response returned by /api/analyze (Gemini JSON extraction or fallback parser).
 */
export interface AIContractExtractionResult extends ContractInputParams {
  extractedRedFlags: ExtractedRedFlag[];
}

/**
 * Full response payload returned by POST /api/analyze.
 */
export interface AnalyzeApiResponse {
  source: "gemini" | "deterministic-fallback";
  modelUsed: string;
  extractedParams: ContractInputParams;
  extractedRedFlags: ExtractedRedFlag[];
  baselineMetrics: QuantEngineOutput;
  recommendedCounterOffer: CounterOfferOverrides;
  warning?: string;
}

/**
 * Seed metadata for the persistent Active Deal Ledger (localStorage + URL state).
 */
export interface ActiveDealLedgerItem {
  id: string;
  dealTitle: string;
  dealType: DealType;
  stateCode: USStateCode;
  savedAtISO: string;
  params: ContractInputParams;
  counterOfferParams: ContractInputParams;
  revisionsUsed: number;
  revisionsAllowed: number;
  milestoneInvoiceAmountUSD: number;
  invoiceDaysUntilDue: number;
  leaseNoticeWindowDaysRemaining: number;
}

/**
 * Complete definition of a preloaded US persona scenario in src/data/presets.json.
 */
export interface USPersonaPreset {
  id: string;
  shortLabel: string;
  badge: string;
  personaTitle: string;
  personaAge: number;
  personaRole: string;
  cityStateLabel: string;
  trapPreview: string[];
  rawContractText: string;
  params: ContractInputParams;
  recommendedCounterOffer: CounterOfferOverrides;
  extractedRedFlags: ExtractedRedFlag[];
  initialLedgerSeed: {
    revisionsUsed: number;
    revisionsAllowed: number;
    milestoneInvoiceAmountUSD: number;
    invoiceDaysUntilDue: number;
    leaseNoticeWindowDaysRemaining: number;
  };
}

/**
 * Root JSON structure for src/data/presets.json.
 */
export interface PresetsDataset {
  schemaVersion: string;
  currency: "USD";
  benchmarkYear: 2026;
  presets: USPersonaPreset[];
}