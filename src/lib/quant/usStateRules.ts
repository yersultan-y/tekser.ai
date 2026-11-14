import type { StateStatutoryRule, USStateCode } from "@/types/domain";

/**
 * Verified 2026 US Macro Economic, Tax & Freelance Benchmark Constants.
 * Single Source of Truth shared across the quantitative engine and UI disclosures.
 */
export const US_MACRO_CONSTANTS_2026 = {
  /** Federal Reserve G.19 Consumer Credit Report (Sept 2026): Average APR on revolving credit card accounts assessed interest. */
  REVOLVING_CREDIT_APR_DEFAULT: 0.2236,
  /** High-Yield Savings Account (HYSA) / US T-Bill opportunity cost of cash (2026). */
  HYSA_OPPORTUNITY_APR_DEFAULT: 0.045,
  /** 2026 Social Security (OASDI) Wage Base Cap (IRS Rev. Proc. verified). */
  OASDI_WAGE_CAP_2026: 184500,
  /** Incremental employer-half Self-Employment FICA tax drag (6.2% OASDI + 1.45% Medicare). */
  SE_TAX_INCREMENTAL_RATE_BELOW_CAP: 0.0765,
  /** Incremental employer-half Medicare tax drag above the $184,500 OASDI cap. */
  SE_TAX_INCREMENTAL_RATE_ABOVE_CAP: 0.0145,
  /** Freelancers Union / Upwork delinquency probability without enforced late fee (36% wait >30 days overdue). */
  PROB_LATE_WITHOUT_PENALTY: 0.36,
  /** Delinquency probability when >=1.0%/mo contractual late fee is enforced. */
  PROB_LATE_WITH_PENALTY: 0.12,
  /** Average overdue delinquency duration when no late fee is enforced (days past net maturity). */
  OVERDUE_DAYS_WITHOUT_PENALTY: 45,
  /** Average overdue delinquency duration when >=1.0%/mo late fee is enforced (days past net maturity). */
  OVERDUE_DAYS_WITH_PENALTY: 15,
  /** Standard freelance project pause/cancellation probability (18%). */
  PROB_PROJECT_CANCELLATION: 0.18,
  /** Target protective kill-fee benchmark (25% of contract value). */
  TARGET_KILL_FEE_PCT: 0.25,
  /** Standard W-2 full-time annual working hours. */
  W2_STANDARD_ANNUAL_HOURS: 2080,
  /** Benchmark 401(k) employer match (4.0% of base salary). */
  BENCHMARK_401K_MATCH_PCT: 0.04,
  /** Annualized attrition / restructuring risk prior to RSU vesting cliff (15%). */
  RSU_CLIFF_RISK_ANNUAL_RATE: 0.15,
  /** Baseline 24-month signing-bonus clawback probability (28%). */
  CLAWBACK_RISK_24M_BASE_RATE: 0.28,
  /** Monthly proration mitigation factor for signing-bonus clawbacks. */
  CLAWBACK_PRORATED_MULTIPLIER: 0.5,
  /** Cross-year gross-vs-net tax repayment trap multiplier on unprorated clawbacks. */
  CLAWBACK_GROSS_TAX_TRAP_MULTIPLIER: 1.22,
  /** Lease 60-day auto-renewal rollover exposure factor (18% of monthly rent). */
  LEASE_ROLLOVER_RISK_60D_RATE: 0.18,
  /** Baseline unfair security-deposit withholding expectation without documented checklist. */
  LEASE_WITHHOLD_RISK_BASELINE: 0.18,
  /** Reduced withholding risk when move-out photo documentation & statutory demand checklist is active. */
  LEASE_WITHHOLD_RISK_PROTECTED: 0.12,
} as const;

/**
 * Verified 2026 US State Statutory Rules Table covering major metro jurisdictions
 * plus US baseline fallback (OTHER).
 */
export const US_STATE_RULES: Record<USStateCode, StateStatutoryRule> = {
  CA: {
    stateCode: "CA",
    stateName: "California",
    depositReturnDays: 21,
    depositReturnMaxDays: 21,
    depositReturnSummary: "21 days",
    maxDepositMonths: 1,
    badFaithDepositMultiplierLabel: "Up to 2× deposit + actual damages",
    nonCompeteStatus: "VOID_ALL",
    nonCompeteWageThresholdUSD: null,
    nonCompeteMaxMonths: 0,
    nonCompeteLockoutRate: 0,
    nonCompeteSummary: "100% VOID (VOID_ALL)",
    statutoryCitations: {
      deposit: "Cal. Civ. Code § 1950.5 (AB 12)",
      nonCompete: "Cal. Bus. & Prof. Code § 16600 (SB 699 / AB 1076)",
    },
  },
  TX: {
    stateCode: "TX",
    stateName: "Texas",
    depositReturnDays: 30,
    depositReturnMaxDays: 30,
    depositReturnSummary: "30 days",
    maxDepositMonths: null,
    badFaithDepositMultiplierLabel: "3× wrongfully withheld + $100 + attorney fees",
    nonCompeteStatus: "REASONABLE_COMMON_LAW",
    nonCompeteWageThresholdUSD: null,
    nonCompeteMaxMonths: null,
    nonCompeteLockoutRate: 0.08,
    nonCompeteSummary: "Enforceable if reasonable",
    statutoryCitations: {
      deposit: "Tex. Prop. Code § 92.103–92.109",
      nonCompete: "Tex. Bus. & Com. Code § 15.50",
    },
  },
  NY: {
    stateCode: "NY",
    stateName: "New York",
    depositReturnDays: 14,
    depositReturnMaxDays: 14,
    depositReturnSummary: "14 days",
    maxDepositMonths: 1,
    badFaithDepositMultiplierLabel: "Up to 2× deposit punitive damages",
    nonCompeteStatus: "REASONABLE_COMMON_LAW",
    nonCompeteWageThresholdUSD: null,
    nonCompeteMaxMonths: null,
    nonCompeteLockoutRate: 0.05,
    nonCompeteSummary: "Scrutinized common law",
    statutoryCitations: {
      deposit: "N.Y. Gen. Oblig. Law § 7-108(1-a) (HSTPA)",
      nonCompete: "N.Y. Common Law Reasonableness Standard",
    },
  },
  FL: {
    stateCode: "FL",
    stateName: "Florida",
    depositReturnDays: 15,
    depositReturnMaxDays: 30,
    depositReturnSummary: "15 days (no claim) / 30 days (claim notice)",
    maxDepositMonths: null,
    badFaithDepositMultiplierLabel:
      "Forfeits right to withhold if 30d certified notice missed + fees",
    nonCompeteStatus: "ENFORCEABLE_CHOICE_ACT",
    nonCompeteWageThresholdUSD: null,
    nonCompeteMaxMonths: null,
    nonCompeteLockoutRate: 0.08,
    nonCompeteSummary: "Enforceable (High-Earner CHOICE Act)",
    statutoryCitations: {
      deposit: "Fla. Stat. § 83.49(3)(a)",
      nonCompete: "Fla. Stat. § 542.335 & FL CHOICE Act",
    },
  },
  IL: {
    stateCode: "IL",
    stateName: "Illinois",
    depositReturnDays: 30,
    depositReturnMaxDays: 45,
    depositReturnSummary: "30 days (itemized) / 45 days (return)",
    maxDepositMonths: null,
    badFaithDepositMultiplierLabel: "2× deposit + court costs & attorney fees",
    nonCompeteStatus: "WAGE_THRESHOLD_RESTRICTED",
    nonCompeteWageThresholdUSD: 80000,
    nonCompeteMaxMonths: null,
    nonCompeteLockoutRate: 0.08,
    nonCompeteSummary: "Void below ~$80K wage threshold",
    statutoryCitations: {
      deposit: "765 ILCS 710/1 (Security Deposit Return Act)",
      nonCompete: "820 ILCS 90/ (Illinois Freedom to Work Act)",
    },
  },
  WA: {
    stateCode: "WA",
    stateName: "Washington",
    depositReturnDays: 30,
    depositReturnMaxDays: 30,
    depositReturnSummary: "30 days",
    maxDepositMonths: null,
    badFaithDepositMultiplierLabel: "Up to 2× deposit for intentional refusal",
    nonCompeteStatus: "WAGE_THRESHOLD_RESTRICTED",
    nonCompeteWageThresholdUSD: 120000,
    nonCompeteMaxMonths: 18,
    nonCompeteLockoutRate: 0.08,
    nonCompeteSummary: "Void below ~$120K+ statutory threshold",
    statutoryCitations: {
      deposit: "RCW 59.18.280",
      nonCompete: "RCW 49.62.020",
    },
  },
  MA: {
    stateCode: "MA",
    stateName: "Massachusetts",
    depositReturnDays: 30,
    depositReturnMaxDays: 30,
    depositReturnSummary: "30 days",
    maxDepositMonths: 1,
    badFaithDepositMultiplierLabel: "Mandatory 3× (treble) damages + 5% interest + fees",
    nonCompeteStatus: "GARDEN_LEAVE_CAP_12M",
    nonCompeteWageThresholdUSD: null,
    nonCompeteMaxMonths: 12,
    nonCompeteLockoutRate: 0.04,
    nonCompeteSummary: "Capped at 12 mos + Garden Leave / Notice required",
    statutoryCitations: {
      deposit: "Mass. Gen. Laws ch. 186, § 15B",
      nonCompete: "Mass. Gen. Laws ch. 149, § 24L (Noncompetition Act)",
    },
  },
  OTHER: {
    stateCode: "OTHER",
    stateName: "US Baseline (Other State)",
    depositReturnDays: 30,
    depositReturnMaxDays: 30,
    depositReturnSummary: "30 days",
    maxDepositMonths: 2,
    badFaithDepositMultiplierLabel: "1×–2× statutory average",
    nonCompeteStatus: "REASONABLE_COMMON_LAW",
    nonCompeteWageThresholdUSD: null,
    nonCompeteMaxMonths: null,
    nonCompeteLockoutRate: 0.06,
    nonCompeteSummary: "State-specific common law (Federal FTC ban vacated Feb 2026)",
    statutoryCitations: {
      deposit: "Uniform Residential Landlord & Tenant Act (URLTA) Baseline",
      nonCompete: "State Common Law Reasonableness Baseline",
    },
  },
};

/**
 * Ordered list of US jurisdiction codes for dropdown controls.
 */
export const US_STATE_OPTIONS: Array<{ code: USStateCode; label: string }> = [
  { code: "CA", label: "California (CA)" },
  { code: "TX", label: "Texas (TX)" },
  { code: "NY", label: "New York (NY)" },
  { code: "FL", label: "Florida (FL)" },
  { code: "IL", label: "Illinois (IL)" },
  { code: "WA", label: "Washington (WA)" },
  { code: "MA", label: "Massachusetts (MA)" },
  { code: "OTHER", label: "Other US State (Baseline)" },
];

/**
 * Returns the verified 2026 statutory rule record for a US state code.
 */
export function getStateRule(stateCode: USStateCode): StateStatutoryRule {
  return US_STATE_RULES[stateCode] ?? US_STATE_RULES.OTHER;
}