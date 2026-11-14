import type { DealComparisonResult } from "@/types/domain";
import { getStateRule } from "./usStateRules";

export interface GeneratedActionArtifacts {
  redlineClausesText: string;
  calmCounterOfferEmail: string;
  scopeChangeOrderEmail: string;
  lateFeeDemandNotice: string;
  statutoryDepositDemandLetter: string;
  fullAuditReportText: string;
}

const USD_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function fmtUSD(value: number): string {
  return USD_FORMATTER.format(value);
}

function fmtPct(decimal: number): string {
  return `${Math.round(decimal * 1000) / 10}%`;
}

export const MANDATORY_REGULATORY_DISCLAIMER =
  "Mandatory Regulatory Disclaimer: Educational & commercial financial-risk modeling tool only. Tekser.ai is a quantitative cash-flow and deal-terms simulation application for US consumers and independent workers; it is NOT a law firm, does not provide legal, tax, or investment advice, and does not create an attorney-client relationship. Statutory references (including Cal. Bus. & Prof. Code § 16600, Cal. Civ. Code § 1950.5, Fla. Stat. § 83.49, N.Y. GOL § 7-108, 765 ILCS 710, RCW 49.62.020, and Mass. Gen. Laws ch. 186, § 15B) are provided as verifiable 2026 educational benchmarks. Consult a licensed attorney in your jurisdiction for formal legal representation.";

function buildFullReport(
  comparison: DealComparisonResult,
  redlines: string,
  email: string,
  depositLetter?: string
): string {
  const { baseline, counterOffer } = comparison;
  return [
    "TEKSER.AI — QUANTITATIVE DEAL RISK & COUNTER-OFFER AUDIT",
    `Deal: ${baseline.sanitizedInput.dealTitle}`,
    `Vertical: ${baseline.dealType} | Jurisdiction: ${baseline.stateCode}`,
    "================================================================",
    `BASELINE HEADLINE VALUE:       ${fmtUSD(baseline.headlineValueUSD)}`,
    `BASELINE TOTAL HIDDEN LEAKAGE: -${fmtUSD(baseline.totalHiddenLeakageUSD)} (${baseline.leakagePctOfHeadline}%)`,
    `  - Float / Benefit Gap:       -${fmtUSD(baseline.floatCostUSD)}`,
    `  - Scope / Cliff / Junk Fees: -${fmtUSD(baseline.scopeOverrunCostUSD)}`,
    `  - Risk / Clawback / Penalty: -${fmtUSD(baseline.riskExposureCostUSD)}`,
    `  - 1099 Tax Parity Drag:      -${fmtUSD(baseline.taxParityDragUSD)}`,
    `BASELINE TRUE RISK-ADJ VALUE:  ${fmtUSD(baseline.trueRiskAdjustedValueUSD)}`,
    `BASELINE DEAL HEALTH SCORE:    ${baseline.dealHealthScore}/100 (${baseline.riskTier})`,
    `NON-NEGOTIABLE MARKUP QUOTE:   ${fmtUSD(baseline.nonNegotiableMarkupQuoteUSD)}`,
    "----------------------------------------------------------------",
    `COUNTER-OFFER NET VALUE:       ${fmtUSD(counterOffer.trueRiskAdjustedValueUSD)}`,
    `COUNTER-OFFER HEALTH SCORE:    ${counterOffer.dealHealthScore}/100 (${counterOffer.riskTier})`,
    `NET EXPECTED CASH RECOVERED:   +${fmtUSD(comparison.totalRecoveredUSD)}`,
    "================================================================",
    "",
    redlines,
    "",
    "================================================================",
    "CALM COUNTER-OFFER EMAIL SCRIPT:",
    "",
    email,
    ...(depositLetter
      ? [
          "",
          "================================================================",
          depositLetter,
        ]
      : []),
    "",
    "================================================================",
    MANDATORY_REGULATORY_DISCLAIMER,
  ].join("\n");
}

/**
 * Deterministic 60fps template engine injecting live engine.ts figures and
 * verified 2026 US state statutes into ready-to-send redlines, counter-offer emails,
 * scope change orders, late-fee notices, and statutory deposit demand letters.
 */
export function generateActionArtifacts(
  comparison: DealComparisonResult,
  options?: {
    revisionsUsed?: number;
    revisionsAllowed?: number;
    milestoneInvoiceAmountUSD?: number;
    daysOverdue?: number;
  }
): GeneratedActionArtifacts {
  const { baseline, counterOffer } = comparison;
  const baseIn = baseline.sanitizedInput;
  const optIn = counterOffer.sanitizedInput;
  const stateRule = getStateRule(baseIn.stateCode);

  const revUsed = options?.revisionsUsed ?? 3;
  const revAllowed = options?.revisionsAllowed ?? optIn.revisionsCap ?? 2;
  const excessRevs = Math.max(1, revUsed - revAllowed);
  const milestoneAmt =
    options?.milestoneInvoiceAmountUSD ?? Math.round(baseIn.headlineAmountUSD / 2);
  const daysOverdue = Math.max(1, options?.daysOverdue ?? 1);

  if (baseIn.dealType === "FREELANCE_SOW") {
    const revCapLabel =
      optIn.revisionsCap === null
        ? "capped at 2 consolidated rounds"
        : `${optIn.revisionsCap} consolidated round(s)`;
    const killPctLabel = fmtPct(optIn.killFeePct);
    const latePctLabel = fmtPct(optIn.lateFeeMonthlyPct);

    const redlineClausesText = [
      `PROTECTIVE SOW REDLINE CLAUSES — ${baseIn.dealTitle} (${stateRule.stateName})`,
      "",
      `1. PAYMENT TERMS & LATE-PAYMENT PROTECTION (Replaces Net-${baseIn.paymentTermsDays}):`,
      `"Invoices shall be paid Net-${optIn.paymentTermsDays} (${optIn.paymentTermsDays} calendar days from invoice delivery). Overdue undisputed balances shall accrue a late-payment finance charge of ${latePctLabel} per month (${fmtPct(optIn.lateFeeMonthlyPct * 12)} APR) or the maximum permitted under ${stateRule.stateName} law."`,
      "",
      "2. SCOPE & REVISION BOUNDARY (Replaces Uncapped Revisions):",
      `"Total fee of ${fmtUSD(baseIn.headlineAmountUSD)} covers up to ${optIn.estimatedHours} estimated project hours and ${revCapLabel} of consolidated written revisions per milestone. Additional rounds or out-of-scope requests shall be billed via written Change Order at ${fmtUSD(baseline.headlineUnitRateUSD)}/hr."`,
      "",
      `3. TERMINATION & KILL FEE PROTECTION (Replaces ${fmtPct(baseIn.killFeePct)} Cancellation):`,
      `"If Client pauses or terminates this Agreement without Contractor breach, Client shall compensate Contractor for all completed work plus a ${killPctLabel} cancellation kill fee (${fmtUSD(baseIn.headlineAmountUSD * optIn.killFeePct)}) covering reserved calendar capacity."`,
      "",
      "4. CONDITIONAL IP TRANSFER UPON FULL PAYMENT:",
      '"All intellectual property rights and final deliverables transfer to Client strictly upon receipt of 100% cleared payment of all amounts due under this SOW."',
    ].join("\n");

    const calmCounterOfferEmail = [
      `Subject: Proposed SOW Terms & Options — ${baseIn.dealTitle}`,
      "",
      "Hi Team,",
      "",
      `Excited to partner with you on ${baseIn.dealTitle}. Before I sign and lock my calendar, I ran the commercial terms through a working-capital and scope-risk review to keep pricing transparent for both sides.`,
      "",
      `Under the current draft (Net-${baseIn.paymentTermsDays}, ${baseIn.revisionsCap === null ? "unlimited revisions" : `${baseIn.revisionsCap} revision rounds`}, ${fmtPct(baseIn.killFeePct)} kill fee), carrying the working-capital float and uncapped revision exposure adds ${fmtUSD(baseline.totalHiddenLeakageUSD)} in risk overhead—which drops net effective compensation to ${fmtUSD(baseline.trueRiskAdjustedValueUSD)} (${fmtUSD(baseline.trueEffectiveHourlyRateUSD)}/hr worked).`,
      "",
      "To make this simple, I can offer two clean options:",
      "",
      `• Option A — Standard Quoted Rate (${fmtUSD(baseIn.headlineAmountUSD)}):`,
      `  Keep the ${fmtUSD(baseIn.headlineAmountUSD)} fee by updating three standard clauses: Net-${optIn.paymentTermsDays} payment terms (with ${latePctLabel}/mo late fee), ${revCapLabel}, a ${killPctLabel} kill fee, and IP transfer conditioned upon full payment. This preserves ${fmtUSD(comparison.totalRecoveredUSD)} in healthy project margin while keeping your budget unchanged.`,
      "",
      `• Option B — Unchanged Template Pricing (${fmtUSD(baseline.nonNegotiableMarkupQuoteUSD)}):`,
      `  If your legal team cannot modify the Net-${baseIn.paymentTermsDays} / uncapped revision template, I can sign the template as-is at an all-in fixed fee of ${fmtUSD(baseline.nonNegotiableMarkupQuoteUSD)} (or with a 50% upfront deposit).`,
      "",
      "Let me know which option works best for your team and I will return the executed agreement today.",
      "",
      "Best regards,",
      "[Your Name]",
    ].join("\n");

    const hoursPerExcessRound = Math.max(2, Math.round(optIn.estimatedHours * 0.06));
    const changeOrderHours = excessRevs * hoursPerExcessRound;
    const changeOrderAmount = changeOrderHours * baseline.headlineUnitRateUSD;

    const scopeChangeOrderEmail = [
      `Subject: Scope Change Order #CO-01 — Additional Revision Round (${baseIn.dealTitle})`,
      "",
      "Hi Team,",
      "",
      `Thank you for the latest round of feedback! Per Section 2 of our Agreement (${revAllowed} included revision rounds), we have now completed ${revUsed} of ${revAllowed} included rounds.`,
      "",
      `To deliver these ${excessRevs} additional revision round(s) promptly (~${changeOrderHours} hours at our agreed ${fmtUSD(baseline.headlineUnitRateUSD)}/hr rate), please reply "Approved" to authorize Change Order #CO-01 for ${fmtUSD(changeOrderAmount)}. Once confirmed, I will begin updates immediately.`,
      "",
      "Best regards,",
      "[Your Name]",
    ].join("\n");

    const monthlyInterestRate = Math.max(0.015, optIn.lateFeeMonthlyPct);
    const latePenaltyFee = milestoneAmt * monthlyInterestRate;

    const lateFeeDemandNotice = [
      `Subject: Friendly Reminder & Late-Fee Notice — Invoice #104 (${fmtUSD(milestoneAmt)})`,
      "",
      "Hi Accounts Payable / Project Lead,",
      "",
      `Our milestone invoice of ${fmtUSD(milestoneAmt)} for ${baseIn.dealTitle} is now ${daysOverdue} day(s) past its Net-${optIn.paymentTermsDays} maturity date.`,
      "",
      `Per our executed payment terms, unpaid balances past maturity incur a ${fmtPct(monthlyInterestRate)}/mo late-payment fee (+${fmtUSD(latePenaltyFee)}/mo). Please remit ${fmtUSD(milestoneAmt)} within 48 hours via ACH so we can keep deliverables on schedule and waive accrued finance charges.`,
      "",
      "Thank you,",
      "[Your Name]",
    ].join("\n");

    return {
      redlineClausesText,
      calmCounterOfferEmail,
      scopeChangeOrderEmail,
      lateFeeDemandNotice,
      statutoryDepositDemandLetter:
        "Deposit demand letters apply specifically to Residential Apartment Lease verticals.",
      fullAuditReportText: buildFullReport(
        comparison,
        redlineClausesText,
        calmCounterOfferEmail
      ),
    };
  }

  if (baseIn.dealType === "JOB_OFFER") {
    const isVoidNC = baseline.isNonCompeteStatutorilyVoid;

    const redlineClausesText = [
      `OFFER LETTER REDLINE REQUESTS — ${baseIn.dealTitle} (${stateRule.stateName})`,
      "",
      isVoidNC
        ? `1. STATUTORY DELETION OF VOID NON-COMPETE (${stateRule.statutoryCitations.nonCompete}):\n"Delete Section regarding post-employment non-competition in its entirety. Under ${stateRule.statutoryCitations.nonCompete}, non-compete covenants are statutorily void and unenforceable in ${stateRule.stateName}."`
        : `1. NON-COMPETE NARROWING / GARDEN LEAVE (${stateRule.statutoryCitations.nonCompete}):\n"Reduce post-employment non-compete duration from ${baseIn.nonCompeteMonths} months to ${optIn.nonCompeteMonths} months (or limit strictly to direct trade-secret non-solicitation)."`,
      "",
      `2. SIGNING-BONUS CLAWBACK PRORATION & NET-TAX CAP (Replaces ${baseIn.clawbackMonths}-Mo Gross Cliff):`,
      `"Any signing-bonus repayment obligation shall amortize monthly on a pro-rata basis over ${optIn.clawbackMonths} months from start date, apply strictly to voluntary resignation without Good Reason, and be capped at net after-tax proceeds received."`,
      "",
      "3. EQUITY VESTING ACCELERATION & 401(k) PARITY:",
      `"Modify RSU vesting cliff from ${baseIn.rsuCliffMonths} months to ${optIn.rsuCliffMonths} months (with monthly/quarterly vesting thereafter) and align employer 401(k) matching to ${fmtPct(optIn.match401kPct)}."`,
    ].join("\n");

    const calmCounterOfferEmail = [
      `Subject: Offer Questions & Standard Clarifications — ${baseIn.dealTitle}`,
      "",
      "Hi [Recruiter / Hiring Manager],",
      "",
      "Thank you again for the offer to join the team—I am genuinely excited about the role and scope!",
      "",
      `Before signing, I reviewed the total compensation mechanics and noted ${fmtUSD(baseline.totalHiddenLeakageUSD)} in structural risk/gap exposure (driven by ${baseIn.clawbackMonths}-month unprorated gross clawback terms, ${baseIn.rsuCliffMonths}-month equity cliff, and ${fmtPct(baseIn.match401kPct)} 401(k) match). Adjusting these terms recovers ${fmtUSD(comparison.totalRecoveredUSD)} in expected annual value without raising base salary.`,
      "",
      "Could we update the following clean items in the final letter?",
      isVoidNC
        ? `1. Remove the ${baseIn.nonCompeteMonths}-month non-compete clause, as employee non-competes are void under ${stateRule.statutoryCitations.nonCompete} (${stateRule.stateName} law).`
        : `1. Remove or waive the ${baseIn.nonCompeteMonths}-month non-compete restriction (currently priced as ${fmtUSD(baseline.nonCompeteDragUSD)} in career mobility risk).`,
      `2. Convert the ${fmtUSD(baseIn.clawbackAmountUSD)} signing-bonus clawback to a ${optIn.clawbackMonths}-month monthly prorated schedule on net (after-tax) amounts.`,
      `3. Shorten the RSU cliff from ${baseIn.rsuCliffMonths} months to ${optIn.rsuCliffMonths} months and confirm ${fmtPct(optIn.match401kPct)} 401(k) match parity (or adjust base salary to ${fmtUSD(baseline.nonNegotiableMarkupQuoteUSD)} if the template is locked).`,
      "",
      "Happy to hop on a quick 10-minute call to finalize so I can sign right away.",
      "",
      "Best regards,",
      "[Your Name]",
    ].join("\n");

    return {
      redlineClausesText,
      calmCounterOfferEmail,
      scopeChangeOrderEmail:
        "Scope Change Order invoices apply to Freelance SOW contracts.",
      lateFeeDemandNotice:
        "Late-fee invoice demands apply to Freelance SOW contracts.",
      statutoryDepositDemandLetter:
        "Deposit demand letters apply to Residential Apartment Lease verticals.",
      fullAuditReportText: buildFullReport(
        comparison,
        redlineClausesText,
        calmCounterOfferEmail
      ),
    };
  }

  // APARTMENT_LEASE
  const illegalExcessMsg =
    baseline.illegalExcessDepositUSD > 0
      ? `ILLEGAL STATUTORY EXCESS: ${stateRule.stateName} caps security deposits at ${stateRule.maxDepositMonths} month(s) of rent (${fmtUSD(baseline.maxLegalDepositUSD ?? baseIn.monthlyRentUSD)}) under ${stateRule.statutoryCitations.deposit}. The demanded ${fmtUSD(baseIn.securityDepositUSD)} deposit exceeds the legal maximum by ${fmtUSD(baseline.illegalExcessDepositUSD)}.`
      : `DEPOSIT FLOAT REDUCTION: Lower upfront security deposit from ${fmtUSD(baseIn.securityDepositUSD)} to ${fmtUSD(optIn.securityDepositUSD)}, freeing ${fmtUSD(comparison.upfrontCashFreedUSD)} in cash liquidity.`;

  const redlineClausesText = [
    `RESIDENTIAL LEASE ADDENDUM & FEE REDLINE — ${baseIn.dealTitle} (${stateRule.stateName})`,
    "",
    `1. SECURITY DEPOSIT COMPLIANCE (${stateRule.statutoryCitations.deposit}):`,
    illegalExcessMsg,
    `Proposed Clause: "Security deposit shall be set at ${fmtUSD(optIn.securityDepositUSD)} and returned with an itemized statement within ${stateRule.depositReturnSummary} following lease termination per ${stateRule.statutoryCitations.deposit}."`,
    "",
    `2. MANDATORY JUNK-FEE WAIVER (Saves ${fmtUSD((baseIn.junkFeesMonthlyUSD - optIn.junkFeesMonthlyUSD) * 12)}/yr):`,
    `"Optional technology, valet trash, and amenity add-on fees are waived/capped at ${fmtUSD(optIn.junkFeesMonthlyUSD)}/mo (reducing hidden monthly housing cost from ${fmtUSD(baseline.trueMonthlyHousingCostUSD)}/mo toward ${fmtUSD(counterOffer.trueMonthlyHousingCostUSD)}/mo)."`,
    "",
    "3. AUTO-RENEWAL NOTICE PERIOD:",
    `"Modify advance non-renewal notice from ${baseIn.autoRenewalNoticeDays} days to ${optIn.autoRenewalNoticeDays} days prior to expiration, with month-to-month conversion capped at standard market renewal notice."`,
  ].join("\n");

  const calmCounterOfferEmail = [
    `Subject: Lease Application & Terms Request — ${baseIn.dealTitle}`,
    "",
    "Hi Leasing Team,",
    "",
    `I am ready to sign the 12-month lease at ${fmtUSD(baseIn.monthlyRentUSD)}/mo. After reviewing the move-in fee schedule, mandatory add-ons (${fmtUSD(baseIn.junkFeesMonthlyUSD)}/mo), deposit lockup (${fmtUSD(baseIn.securityDepositUSD)}), and ${baseIn.autoRenewalNoticeDays}-day notice terms bring the effective monthly housing cost to ${fmtUSD(baseline.trueMonthlyHousingCostUSD)}/mo (+${fmtUSD(baseline.totalHiddenLeakageUSD)}/yr above base rent).`,
    "",
    "To finalize today, could we apply these three adjustments?",
    baseline.illegalExcessDepositUSD > 0
      ? `1. Cap the security deposit at ${fmtUSD(optIn.securityDepositUSD)} in compliance with ${stateRule.statutoryCitations.deposit} (${stateRule.maxDepositMonths}-month statutory limit).`
      : `1. Set the security deposit at ${fmtUSD(optIn.securityDepositUSD)} (1 month's rent) given strong credit/income qualification.`,
    `2. Waive optional valet/tech bundle fees down to ${fmtUSD(optIn.junkFeesMonthlyUSD)}/mo (saving ${fmtUSD(comparison.scopeRecoveredUSD)}/yr).`,
    `3. Align written non-renewal notice to ${optIn.autoRenewalNoticeDays} days.`,
    "",
    "If those terms look good, please send the updated lease PDF and I will execute it immediately.",
    "",
    "Thank you,",
    "[Your Name]",
  ].join("\n");

  const statutoryDepositDemandLetter = [
    `STATUTORY SECURITY DEPOSIT RETURN DEMAND LETTER (${stateRule.stateName.toUpperCase()})`,
    `Governing Law: ${stateRule.statutoryCitations.deposit}`,
    "",
    "Dear Landlord / Property Management,",
    "",
    `I vacated the leased premises at ${baseIn.dealTitle} on [Move-Out Date] in clean condition documented by timestamped move-out photos and key-return receipt. Under ${stateRule.statutoryCitations.deposit}, you are legally required to return my ${fmtUSD(optIn.securityDepositUSD)} security deposit (or deliver a compliant itemized statement) within ${stateRule.depositReturnSummary}.`,
    "",
    `Please remit the full balance due within the statutory deadline. Note that ${stateRule.stateName} law provides statutory bad-faith remedies of: ${stateRule.badFaithDepositMultiplierLabel}.`,
    "",
    "Sincerely,",
    "[Your Name]",
  ].join("\n");

  return {
    redlineClausesText,
    calmCounterOfferEmail,
    scopeChangeOrderEmail:
      "Scope Change Order invoices apply to Freelance SOW contracts.",
    lateFeeDemandNotice:
      "Late-fee invoice demands apply to Freelance SOW contracts.",
    statutoryDepositDemandLetter,
    fullAuditReportText: buildFullReport(
      comparison,
      redlineClausesText,
      calmCounterOfferEmail,
      statutoryDepositDemandLetter
    ),
  };
}