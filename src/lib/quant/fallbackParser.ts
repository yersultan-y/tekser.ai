import type {
  AIContractExtractionResult,
  ContractInputParams,
  DealType,
  ExtractedRedFlag,
  USStateCode,
} from "@/types/domain";
import { US_MACRO_CONSTANTS_2026, getStateRule } from "./usStateRules";

function extractDollarNumbers(text: string): number[] {
  const matches = text.matchAll(
    /\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/g
  );
  const values: number[] = [];
  for (const match of matches) {
    const cleaned = Number(match[1].replace(/,/g, ""));
    if (Number.isFinite(cleaned) && cleaned > 0) {
      values.push(cleaned);
    }
  }
  return values;
}

function matchLabeledDollar(text: string, pattern: RegExp): number | null {
  const match = text.match(pattern);
  if (!match?.[1]) return null;
  const parsed = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function detectStateCodeFromText(
  rawText: string,
  stateOverride?: USStateCode
): USStateCode {
  if (stateOverride && stateOverride !== "OTHER") {
    return stateOverride;
  }

  const statePatterns: Array<[USStateCode, RegExp]> = [
    [
      "CA",
      /\bCalifornia\b|,\s*CA\b|\bSan Francisco\b|\bLos Angeles\b|\bCal\.\s*Civ\b/i,
    ],
    [
      "TX",
      /\bTexas\b|,\s*TX\b|\bAustin\b|\bDallas\b|\bHouston\b|\bTex\.\s*Prop\b/i,
    ],
    [
      "NY",
      /\bNew York\b|,\s*NY\b|\bManhattan\b|\bBrooklyn\b|\bN\.Y\.\s*Gen\b/i,
    ],
    [
      "FL",
      /\bFlorida\b|,\s*FL\b|\bMiami\b|\bTampa\b|\bOrlando\b|\bFla\.\s*Stat\b/i,
    ],
    ["IL", /\bIllinois\b|,\s*IL\b|\bChicago\b|\b765\s*ILCS\b/i],
    ["WA", /\bWashington\b|,\s*WA\b|\bSeattle\b|\bRCW\s*59\.18\b/i],
    ["MA", /\bMassachusetts\b|,\s*MA\b|\bBoston\b|\bMass\.\s*Gen\b/i],
  ];

  for (const [code, regex] of statePatterns) {
    if (regex.test(rawText)) {
      return code;
    }
  }

  return stateOverride ?? "OTHER";
}

export function detectDealTypeFromText(rawText: string): DealType {
  const lower = rawText.toLowerCase();

  const sowKeywords = [
    "statement of work",
    "sow",
    "deliverables",
    "revisions",
    "kill fee",
    "independent contractor",
    "work made for hire",
    "work-made-for-hire",
    "invoice",
    "milestone",
    "net-60",
    "net 60",
    "net-30",
    "net 30",
    "net-15",
    "net 15",
  ];
  const jobKeywords = [
    "base salary",
    "annual salary",
    "offer of employment",
    "signing bonus",
    "sign-on bonus",
    "clawback",
    "rsu",
    "restricted stock",
    "401(k)",
    "401k",
    "non-compete",
    "noncompete",
    "vesting cliff",
    "at-will employment",
  ];
  const leaseKeywords = [
    "monthly rent",
    "base rent",
    "security deposit",
    "landlord",
    "tenant",
    "residential lease",
    "premises",
    "valet trash",
    "auto-renewal",
    "notice to vacate",
    "move-out",
  ];

  const countHits = (list: string[]) =>
    list.reduce((acc, kw) => (lower.includes(kw) ? acc + 1 : acc), 0);

  const sowScore = countHits(sowKeywords);
  const jobScore = countHits(jobKeywords);
  const leaseScore = countHits(leaseKeywords);

  if (leaseScore >= jobScore && leaseScore >= sowScore && leaseScore > 0) {
    return "APARTMENT_LEASE";
  }
  if (jobScore >= sowScore && jobScore > 0) {
    return "JOB_OFFER";
  }
  return "FREELANCE_SOW";
}

function findClauseQuote(
  rawText: string,
  pattern: RegExp,
  fallback: string
): string {
  const match = rawText.match(pattern);
  if (!match || match.index === undefined) {
    return fallback;
  }
  const start = Math.max(0, match.index - 24);
  const end = Math.min(rawText.length, match.index + match[0].length + 96);
  const slice = rawText.slice(start, end).replace(/\s+/g, " ").trim();
  return slice.length > 0 ? `"${slice}..."` : fallback;
}

export function parseContractDeterministicFallback(
  rawText: string,
  stateOverride?: USStateCode
): AIContractExtractionResult {
  const text = rawText.trim();
  const dealType = detectDealTypeFromText(text);
  const stateCode = detectStateCodeFromText(text, stateOverride);
  const stateRule = getStateRule(stateCode);
  const allDollars = extractDollarNumbers(text);
  const extractedRedFlags: ExtractedRedFlag[] = [];

  const params: ContractInputParams = {
    dealType,
    dealTitle: "Custom Analyzed Agreement",
    stateCode,
    headlineAmountUSD: 8500,
    monthlyRentUSD: 0,
    estimatedHours: 100,
    capitalCostAPR: US_MACRO_CONSTANTS_2026.REVOLVING_CREDIT_APR_DEFAULT,
    include1099TaxDrag: false,
    paymentTermsDays: 30,
    revisionsCap: 2,
    killFeePct: 0,
    lateFeeMonthlyPct: 0,
    ipTransferUponPayment: true,
    clawbackAmountUSD: 0,
    clawbackMonths: 0,
    isClawbackProrated: true,
    rsuYear1ValueUSD: 0,
    rsuCliffMonths: 0,
    match401kPct: US_MACRO_CONSTANTS_2026.BENCHMARK_401K_MATCH_PCT,
    nonCompeteMonths: 0,
    securityDepositUSD: 0,
    junkFeesMonthlyUSD: 0,
    autoRenewalNoticeDays: 30,
    moveOutChecklistProtected: false,
  };

  if (dealType === "FREELANCE_SOW") {
    const projectFee =
      matchLabeledDollar(
        text,
        /(?:total\s+(?:project\s+)?fee|contract\s+(?:value|price|fee)|total\s+compensation|fixed\s+fee|project\s+budget)[^$\n]{0,48}\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i
      ) ??
      allDollars.find((v) => v >= 500) ??
      8500;

    const hoursMatch = text.match(
      /(\d{1,4})\s*(?:estimated\s+)?(?:hours|hrs)\b/i
    );
    const estimatedHours = hoursMatch ? Number(hoursMatch[1]) : 100;

    const netMatch = text.match(
      /\bnet[\s-]?(\d{1,3})\b|within\s+(\d{1,3})\s+(?:calendar\s+)?days/i
    );
    const paymentTermsDays = netMatch
      ? Number(netMatch[1] ?? netMatch[2])
      : 30;

    const unlimitedRev =
      /unlimited\s+revisions|until\s+(?:client(?:'s)?|company(?:'s)?)\s+sole\s+satisfaction|uncapped\s+revisions/i.test(
        text
      );
    const cappedRevMatch = text.match(
      /(?:up\s+to|maximum\s+of|includes?)\s+(\d{1,2})\s+(?:rounds?\s+of\s+)?revisions/i
    );
    const revisionsCap = unlimitedRev
      ? null
      : cappedRevMatch
        ? Number(cappedRevMatch[1])
        : 2;

    const noKillFee =
      /no\s+kill\s+fee|0%\s*(?:kill|cancellation)|without\s+(?:a\s+)?(?:kill|cancellation)\s+fee/i.test(
        text
      );
    const killFeeMatch = text.match(
      /(\d{1,2})\s*%\s*(?:kill|cancellation|early\s+termination)\s+fee/i
    );
    const killFeePct = noKillFee
      ? 0
      : killFeeMatch
        ? Number(killFeeMatch[1]) / 100
        : 0;

    const lateFeeMatch = text.match(
      /(\d+(?:\.\d+)?)\s*%\s*(?:per\s+month|monthly|\/mo)\s*(?:late|interest|finance)/i
    );
    const lateFeeMonthlyPct = lateFeeMatch ? Number(lateFeeMatch[1]) / 100 : 0;

    const immediateIpTransfer =
      /work[\s-]made[\s-]for[\s-]hire|immediately\s+upon\s+creation|vest\s+immediately\s+in\s+client/i.test(
        text
      );
    const paymentConditionedIp =
      /upon\s+(?:receipt\s+of\s+)?(?:full|final)\s+payment|conditioned\s+upon\s+full\s+payment/i.test(
        text
      );
    const ipTransferUponPayment = paymentConditionedIp && !immediateIpTransfer;

    params.dealTitle = `Freelance SOW (${stateRule.stateCode}) — $${projectFee.toLocaleString("en-US")}`;
    params.headlineAmountUSD = projectFee;
    params.estimatedHours = estimatedHours;
    params.paymentTermsDays = paymentTermsDays;
    params.revisionsCap = revisionsCap;
    params.killFeePct = killFeePct;
    params.lateFeeMonthlyPct = lateFeeMonthlyPct;
    params.ipTransferUponPayment = ipTransferUponPayment;

    if (paymentTermsDays >= 45 || lateFeeMonthlyPct < 0.01) {
      extractedRedFlags.push({
        id: "sow-payment-float",
        title: `Net-${paymentTermsDays} Payment Delay${lateFeeMonthlyPct === 0 ? " with 0% Late Penalty" : ""}`,
        severity: paymentTermsDays >= 60 ? "HIGH" : "MEDIUM",
        originalClauseQuote: findClauseQuote(
          text,
          /\bnet[\s-]?\d{1,3}\b|within\s+\d{1,3}\s+(?:calendar\s+)?days/i,
          `Payment due Net-${paymentTermsDays} from invoice receipt.`
        ),
        plainEnglishWhyItHurts:
          "Extended Net terms plus zero late-payment interest force you to finance the client's working capital on your own credit line.",
      });
    }

    if (revisionsCap === null || revisionsCap >= 4) {
      extractedRedFlags.push({
        id: "sow-scope-creep",
        title:
          revisionsCap === null
            ? "Unlimited Revisions / 'Sole Satisfaction' Trap"
            : `High Revision Cap (${revisionsCap} Rounds)`,
        severity: "CRITICAL",
        originalClauseQuote: findClauseQuote(
          text,
          /unlimited\s+revisions|sole\s+satisfaction|revisions/i,
          "Contractor shall provide unlimited revisions until Client's sole satisfaction."
        ),
        plainEnglishWhyItHurts:
          "Uncapped subjective revisions reliably add 25%–30% unpaid hours, slashing your true effective hourly rate.",
      });
    }

    if (killFeePct < 0.25) {
      extractedRedFlags.push({
        id: "sow-missing-kill-fee",
        title: `Missing / Low Kill Fee (${Math.round(killFeePct * 100)}% vs. 25% Standard)`,
        severity: "HIGH",
        originalClauseQuote: findClauseQuote(
          text,
          /terminat|cancel|kill\s+fee/i,
          "Client may terminate for convenience with zero cancellation compensation."
        ),
        plainEnglishWhyItHurts:
          "If the client pauses or cancels mid-project, you absorb blocked calendar capacity with no termination buffer.",
      });
    }

    if (!ipTransferUponPayment) {
      extractedRedFlags.push({
        id: "sow-ip-transfer",
        title: "Immediate Work-Made-For-Hire IP Transfer Prior to Payment",
        severity: "HIGH",
        originalClauseQuote: findClauseQuote(
          text,
          /work[\s-]made[\s-]for[\s-]hire|intellectual\s+property|upon\s+creation/i,
          "All deliverables constitute work-made-for-hire vesting immediately upon creation."
        ),
        plainEnglishWhyItHurts:
          "Transferring copyright before receiving 100% payment removes your primary leverage if an invoice stalls.",
      });
    }
  } else if (dealType === "JOB_OFFER") {
    const baseSalary =
      matchLabeledDollar(
        text,
        /(?:base\s+salary|annual\s+(?:base\s+)?salary|annualized\s+compensation)[^$\n]{0,48}\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i
      ) ??
      allDollars.find((v) => v >= 35000) ??
      145000;

    const clawbackAmountUSD =
      matchLabeledDollar(
        text,
        /(?:signing\s+bonus|sign-on\s+bonus|relocation\s+stipend)[^$\n]{0,56}\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i
      ) ?? 0;

    const clawbackMonthsMatch = text.match(
      /(?:clawback|repay(?:ment)?|remain\s+employed\s+for|within)\s+(?:a\s+period\s+of\s+)?(\d{1,2})\s+months/i
    );
    const clawbackMonths = clawbackMonthsMatch
      ? Number(clawbackMonthsMatch[1])
      : clawbackAmountUSD > 0
        ? 24
        : 0;

    const isClawbackProrated =
      /prorated|pro-rata/i.test(text) &&
      !/not\s+prorated|unprorated|100%\s+(?:repayment|clawback)|full\s+gross/i.test(
        text
      );

    const rsuYear1ValueUSD =
      matchLabeledDollar(
        text,
        /(?:rsu|restricted\s+stock|equity\s+grant)[^$\n]{0,56}\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i
      ) ?? 0;

    const cliffMatch = text.match(
      /(\d{1,2})[\s-]month\s+(?:vesting\s+)?cliff|1[\s-]year\s+cliff/i
    );
    const rsuCliffMonths = cliffMatch
      ? cliffMatch[1]
        ? Number(cliffMatch[1])
        : 12
      : rsuYear1ValueUSD > 0
        ? 12
        : 0;

    const match401kMatch = text.match(
      /(\d+(?:\.\d+)?)\s*%\s*(?:employer\s+)?(?:401\(k\)|401k)\s+match|match(?:es)?\s+(?:up\s+to\s+)?(\d+(?:\.\d+)?)\s*%/i
    );
    const match401kPct = match401kMatch
      ? Number(match401kMatch[1] ?? match401kMatch[2]) / 100
      : 0.02;

    const ncMatch = text.match(
      /(\d{1,2})[\s-]month(?:s)?\s+(?:post-employment\s+)?(?:non-compete|noncompete|non-competition)/i
    );
    const nonCompeteMonths = ncMatch
      ? Number(ncMatch[1])
      : /non-compete|noncompete/i.test(text)
        ? 12
        : 0;

    params.dealTitle = `W-2 Job Offer (${stateRule.stateCode}) — $${baseSalary.toLocaleString("en-US")}`;
    params.headlineAmountUSD = baseSalary;
    params.estimatedHours = US_MACRO_CONSTANTS_2026.W2_STANDARD_ANNUAL_HOURS;
    params.clawbackAmountUSD = clawbackAmountUSD;
    params.clawbackMonths = clawbackMonths;
    params.isClawbackProrated = isClawbackProrated;
    params.rsuYear1ValueUSD = rsuYear1ValueUSD;
    params.rsuCliffMonths = rsuCliffMonths;
    params.match401kPct = match401kPct;
    params.nonCompeteMonths = nonCompeteMonths;

    if (clawbackAmountUSD > 0 && !isClawbackProrated) {
      extractedRedFlags.push({
        id: "job-unprorated-clawback",
        title: `Unprorated ${clawbackMonths}-Month Signing-Bonus Gross Clawback`,
        severity: "CRITICAL",
        originalClauseQuote: findClauseQuote(
          text,
          /signing\s+bonus|clawback|repay/i,
          "Employee must repay 100% of gross signing bonus if departing within 24 months."
        ),
        plainEnglishWhyItHurts:
          "An unprorated gross repayment trap forces you to pay back pre-tax dollars (including withheld income/FICA taxes) if you leave at month 23.",
      });
    }

    if (nonCompeteMonths > 0) {
      extractedRedFlags.push({
        id: "job-noncompete",
        title: `${nonCompeteMonths}-Month Post-Employment Non-Compete Restriction`,
        severity: stateRule.nonCompeteStatus === "VOID_ALL" ? "CRITICAL" : "HIGH",
        originalClauseQuote: findClauseQuote(
          text,
          /non-compete|noncompete|competing\s+business/i,
          `Employee agrees to a ${nonCompeteMonths}-month restriction against working for competitors.`
        ),
        plainEnglishWhyItHurts:
          stateRule.nonCompeteStatus === "VOID_ALL"
            ? `In ${stateRule.stateName}, non-competes are 100% void under ${stateRule.statutoryCitations.nonCompete}. Flag for immediate statutory removal.`
            : "Restricting your next role imposes an immediate career-mobility discount on your annual compensation.",
      });
    }

    if (rsuYear1ValueUSD > 0 && rsuCliffMonths >= 12) {
      extractedRedFlags.push({
        id: "job-rsu-cliff",
        title: `${rsuCliffMonths}-Month Equity Vesting Cliff ($${rsuYear1ValueUSD.toLocaleString("en-US")} At-Risk)`,
        severity: "MEDIUM",
        originalClauseQuote: findClauseQuote(
          text,
          /rsu|vesting\s+cliff|equity/i,
          `Equity vests 0% until completion of the ${rsuCliffMonths}-month cliff.`
        ),
        plainEnglishWhyItHurts:
          "A full 12-month cliff forfeits 100% of Year-1 equity if restructuring occurs at month 11.",
      });
    }
  } else {
    // APARTMENT_LEASE
    const monthlyRentUSD =
      matchLabeledDollar(
        text,
        /(?:monthly\s+rent|base\s+rent|rent\s+of)[^$\n]{0,48}\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i
      ) ??
      allDollars.find((v) => v >= 800 && v <= 20000) ??
      2950;

    const securityDepositUSD =
      matchLabeledDollar(
        text,
        /(?:security\s+deposit)[^$\n]{0,48}\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i
      ) ?? monthlyRentUSD * 2;

    // 1. Check explicit stated monthly fee total first (e.g., "mandatory monthly fees totaling $145.00/mo")
    const explicitTotalJunkFees = matchLabeledDollar(
      text,
      /(?:mandatory\s+monthly\s+(?:amenity\s+&\s+service\s+)?fees?(?:\s+totaling)?|monthly\s+(?:service\s+|non-rent\s+|junk\s+)?fees?\s+totaling)[^$\n]{0,40}\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i
    );

    let junkFeesMonthlyUSD = explicitTotalJunkFees ?? 0;

    // 2. Otherwise sum itemized fees (supporting both "$35 valet trash" and "valet trash: $35")
    if (junkFeesMonthlyUSD === 0) {
      const prefixMatches = [
        ...text.matchAll(
          /\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:\/mo\s*)?(?:valet\s+trash|technology\s+package|tech\s+fee|amenity\s+fee|pest(?:\s+admin)?(?:\s+control)?\s+fee|admin(?:istrative)?\s+fee)/gi
        ),
      ];
      const suffixMatches = [
        ...text.matchAll(
          /(?:valet\s+trash|technology\s+package|tech\s+fee|amenity\s+fee|admin(?:istrative)?\s+fee|pest\s+control)\s*[:=-]?\s*\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/gi
        ),
      ];
      const combined = prefixMatches.length > 0 ? prefixMatches : suffixMatches;
      junkFeesMonthlyUSD = combined.reduce(
        (sum, m) => sum + Number(m[1].replace(/,/g, "")),
        0
      );
    }

    const noticeMatch = text.match(
      /(\d{2,3})[\s-]?day(?:s)?\s+(?:advance\s+)?(?:written\s+)?notice/i
    );
    const autoRenewalNoticeDays = noticeMatch ? Number(noticeMatch[1]) : 60;

    params.dealTitle = `Residential Lease (${stateRule.stateCode}) — $${monthlyRentUSD.toLocaleString("en-US")}/mo`;
    params.monthlyRentUSD = monthlyRentUSD;
    params.headlineAmountUSD = monthlyRentUSD * 12;
    params.estimatedHours = 12;
    params.securityDepositUSD = securityDepositUSD;
    params.junkFeesMonthlyUSD = junkFeesMonthlyUSD;
    params.autoRenewalNoticeDays = autoRenewalNoticeDays;

    if (
      stateRule.maxDepositMonths !== null &&
      securityDepositUSD > stateRule.maxDepositMonths * monthlyRentUSD
    ) {
      extractedRedFlags.push({
        id: "lease-illegal-deposit",
        title: `Excess Security Deposit ($${securityDepositUSD.toLocaleString("en-US")} vs. ${stateRule.maxDepositMonths}-Mo ${stateRule.stateCode} Cap)`,
        severity: "CRITICAL",
        originalClauseQuote: findClauseQuote(
          text,
          /security\s+deposit/i,
          `Tenant shall remit a security deposit of $${securityDepositUSD.toLocaleString("en-US")}.`
        ),
        plainEnglishWhyItHurts: `${stateRule.stateName} caps residential deposits at ${stateRule.maxDepositMonths} month(s) of rent under ${stateRule.statutoryCitations.deposit}.`,
      });
    } else if (securityDepositUSD > monthlyRentUSD) {
      extractedRedFlags.push({
        id: "lease-high-deposit-float",
        title: `High Upfront Security Deposit ($${securityDepositUSD.toLocaleString("en-US")})`,
        severity: "HIGH",
        originalClauseQuote: findClauseQuote(
          text,
          /security\s+deposit/i,
          `Security deposit set at $${securityDepositUSD.toLocaleString("en-US")}.`
        ),
        plainEnglishWhyItHurts:
          "Locking two months of rent with the landlord incurs a full year of lost cash liquidity and move-out withholding exposure.",
      });
    }

    if (junkFeesMonthlyUSD > 0) {
      extractedRedFlags.push({
        id: "lease-junk-fees",
        title: `$${junkFeesMonthlyUSD}/mo Mandatory Non-Rent Fee Bundle ($${(junkFeesMonthlyUSD * 12).toLocaleString("en-US")}/yr)`,
        severity: "HIGH",
        originalClauseQuote: findClauseQuote(
          text,
          /valet|tech|amenity|pest|admin/i,
          `Additional mandatory monthly service fees totaling $${junkFeesMonthlyUSD}/mo.`
        ),
        plainEnglishWhyItHurts:
          "Bundled amenity, valet trash, and tech fees quietly add thousands per year above advertised headline rent.",
      });
    }

    if (autoRenewalNoticeDays >= 45) {
      extractedRedFlags.push({
        id: "lease-auto-renewal",
        title: `${autoRenewalNoticeDays}-Day Auto-Renewal Notice Trap`,
        severity: "MEDIUM",
        originalClauseQuote: findClauseQuote(
          text,
          /auto[\s-]?renew|written\s+notice/i,
          `Lease automatically renews unless written notice is delivered ${autoRenewalNoticeDays} days prior.`
        ),
        plainEnglishWhyItHurts:
          "Missing an aggressive 60-day opt-out deadline locks tenants into surprise renewal rates or punitive holdover fees.",
      });
    }
  }

  return {
    ...params,
    extractedRedFlags,
  };
}