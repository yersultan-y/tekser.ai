import { describe, expect, it } from "vitest";
import presetsData from "../src/data/presets.json";
import {
  calculate1099TaxParityDrag,
  calculateDealMetrics,
  compareBaselineVsCounterOffer,
} from "../src/lib/quant/engine";
import { parseContractDeterministicFallback } from "../src/lib/quant/fallbackParser";
import type { ContractInputParams, PresetsDataset } from "../src/types/domain";

const dataset = presetsData as PresetsDataset;

function getPresetParams(id: string): ContractInputParams {
  const found = dataset.presets.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Missing preset ${id}`);
  }
  return found.params;
}

describe("Tekser.ai Deterministic Quantitative Engine (03B Verification)", () => {
  it("1. Preset 1 Exact Match: $8,500 Austin SOW baseline yields $3,159.28 leakage and $5,340.72 net value", () => {
    const sowParams = getPresetParams("freelance-sow-austin-tx");
    const result = calculateDealMetrics(sowParams);

    expect(result.headlineValueUSD).toBe(8500);
    expect(result.headlineUnitRateUSD).toBe(85);
    expect(result.effectiveDelayDays).toBe(76.2);
    expect(result.floatCostUSD).toBe(396.78);
    expect(result.unpaidOverrunHours).toBe(28);
    expect(result.scopeOverrunCostUSD).toBe(2380);
    expect(result.riskExposureCostUSD).toBe(382.5);
    expect(result.totalHiddenLeakageUSD).toBe(3159.28);
    expect(result.trueRiskAdjustedValueUSD).toBe(5340.72);
    expect(result.netRatePerContractedHourUSD).toBe(53.41);
    expect(result.trueEffectiveHourlyRateUSD).toBe(41.72);
    expect(result.nonNegotiableMarkupQuoteUSD).toBe(11659.28);
    expect(result.dealHealthScore).toBe(38);
    expect(result.riskTier).toBe("HIGH FINANCIAL RISK");
  });

  it("2. Preset 1 Counter-Offer Recovery: Net-15 + 2 Revisions + 25% Kill Fee + Late Fee cuts leakage deterministically", () => {
    const sowParams = getPresetParams("freelance-sow-austin-tx");

    // Pure Net-15, 2-revision cap, 25% kill fee (0% late fee):
    const coreComparison = compareBaselineVsCounterOffer(sowParams, {
      paymentTermsDays: 15,
      revisionsCap: 2,
      killFeePct: 0.25,
      ipTransferUponPayment: true,
    });

    expect(coreComparison.counterOffer.effectiveDelayDays).toBe(31.2);
    expect(coreComparison.counterOffer.floatCostUSD).toBe(162.46);
    expect(coreComparison.counterOffer.scopeOverrunCostUSD).toBe(578);
    expect(coreComparison.counterOffer.riskExposureCostUSD).toBe(0);
    expect(coreComparison.counterOffer.totalHiddenLeakageUSD).toBe(740.46);
    expect(coreComparison.totalRecoveredUSD).toBe(2418.82);
    expect(coreComparison.hoursSaved).toBe(21.2);

    // Full recommended counter-offer adding 1.5%/mo late penalty:
    const fullComparison = compareBaselineVsCounterOffer(sowParams, {
      paymentTermsDays: 15,
      revisionsCap: 2,
      killFeePct: 0.25,
      lateFeeMonthlyPct: 0.015,
      ipTransferUponPayment: true,
    });

    expect(fullComparison.counterOffer.effectiveDelayDays).toBe(16.8);
    expect(fullComparison.counterOffer.floatCostUSD).toBe(87.48);
    expect(fullComparison.counterOffer.totalHiddenLeakageUSD).toBe(665.48);
    expect(fullComparison.totalRecoveredUSD).toBe(2493.8);
    expect(fullComparison.counterOffer.dealHealthScore).toBeGreaterThanOrEqual(85);
    expect(fullComparison.counterOffer.riskTier).toBe("PROTECTED DEAL");
  });

  it("3. Monotonic Slider Guarantee: Tightening terms strictly increases trueRiskAdjustedValueUSD", () => {
    const base = getPresetParams("freelance-sow-austin-tx");

    // 3a: Decreasing payment terms 90 -> 60 -> 30 -> 15 -> 0 strictly increases net value
    const netDaysSchedule = [90, 60, 30, 15, 0];
    const netByTerms = netDaysSchedule.map(
      (days) =>
        calculateDealMetrics({ ...base, paymentTermsDays: days })
          .trueRiskAdjustedValueUSD
    );
    for (let i = 1; i < netByTerms.length; i++) {
      expect(netByTerms[i]).toBeGreaterThan(netByTerms[i - 1]);
    }

    // 3b: Tightening revisionsCap null -> 5 -> 4 -> 3 -> 2 -> 1 strictly increases net value
    const revSchedule: Array<number | null> = [null, 5, 4, 3, 2, 1];
    const netByRevs = revSchedule.map(
      (cap) =>
        calculateDealMetrics({ ...base, revisionsCap: cap })
          .trueRiskAdjustedValueUSD
    );
    for (let i = 1; i < netByRevs.length; i++) {
      expect(netByRevs[i]).toBeGreaterThan(netByRevs[i - 1]);
    }

    // 3c: Increasing killFeePct 0 -> 0.10 -> 0.25 strictly increases net value
    const killSchedule = [0, 0.1, 0.25];
    const netByKill = killSchedule.map(
      (kill) =>
        calculateDealMetrics({ ...base, killFeePct: kill })
          .trueRiskAdjustedValueUSD
    );
    for (let i = 1; i < netByKill.length; i++) {
      expect(netByKill[i]).toBeGreaterThan(netByKill[i - 1]);
    }
  });

  it("4. California Non-Compete Void Shield (Cal. Bus. & Prof. Code § 16600) vs TX/FL Enforceability", () => {
    const jobParams = getPresetParams("job-offer-sf-ca");

    // Baseline in CA: Non-compete is 100% void ($0 lockout drag) + CRITICAL statutory alert
    const caResult = calculateDealMetrics(jobParams);
    expect(caResult.isNonCompeteStatutorilyVoid).toBe(true);
    expect(caResult.nonCompeteDragUSD).toBe(0);
    expect(caResult.floatCostUSD).toBe(2900);
    expect(caResult.scopeOverrunCostUSD).toBe(3600);
    expect(caResult.clawbackRiskUSD).toBe(5124);
    expect(caResult.totalHiddenLeakageUSD).toBe(11624);
    expect(
      caResult.statutoryAlerts.some(
        (a) =>
          a.isNonCompeteVoid &&
          a.citation.includes("Cal. Bus. & Prof. Code § 16600")
      )
    ).toBe(true);

    // Preset 2 Counter-Offer in CA recovers exactly $8,774.00
    const caComparison = compareBaselineVsCounterOffer(jobParams, {
      match401kPct: 0.04,
      rsuCliffMonths: 6,
      clawbackMonths: 12,
      isClawbackProrated: true,
      nonCompeteMonths: 0,
    });
    expect(caComparison.counterOffer.totalHiddenLeakageUSD).toBe(2850);
    expect(caComparison.totalRecoveredUSD).toBe(8774);

    // Switching identical offer to TX or FL prices $11,600 enforceable non-compete drag
    const txResult = calculateDealMetrics({ ...jobParams, stateCode: "TX" });
    const flResult = calculateDealMetrics({ ...jobParams, stateCode: "FL" });
    expect(txResult.isNonCompeteStatutorilyVoid).toBe(false);
    expect(txResult.nonCompeteDragUSD).toBe(11600);
    expect(flResult.isNonCompeteStatutorilyVoid).toBe(false);
    expect(flResult.nonCompeteDragUSD).toBe(11600);
  });

  it("5. State Security Deposit Cap Check (Cal. Civ. Code § 1950.5 / N.Y. GOL § 7-108 / MA)", () => {
    const leaseParams = getPresetParams("apartment-lease-miami-fl");

    // FL allows 2 months deposit ($5,900)
    const flResult = calculateDealMetrics(leaseParams);
    expect(flResult.illegalExcessDepositUSD).toBe(0);
    expect(flResult.maxLegalDepositUSD).toBeNull();
    expect(flResult.floatCostUSD).toBe(1427.67);
    expect(flResult.scopeOverrunCostUSD).toBe(1740);
    expect(flResult.riskExposureCostUSD).toBe(1593);
    expect(flResult.totalHiddenLeakageUSD).toBe(4760.67);
    expect(flResult.trueMonthlyHousingCostUSD).toBe(3346.72);

    // FL Counter-Offer cuts leakage to $1,633.34 and frees $2,950 upfront cash
    const flComparison = compareBaselineVsCounterOffer(leaseParams, {
      securityDepositUSD: 2950,
      junkFeesMonthlyUSD: 25,
      autoRenewalNoticeDays: 30,
      moveOutChecklistProtected: true,
    });
    expect(flComparison.counterOffer.totalHiddenLeakageUSD).toBe(1633.34);
    expect(flComparison.totalRecoveredUSD).toBe(3127.33);
    expect(flComparison.upfrontCashFreedUSD).toBe(2950);

    // CA, NY, and MA enforce 1-month rent deposit cap ($2,950 illegal excess flagged)
    for (const cappedState of ["CA", "NY", "MA"] as const) {
      const stateResult = calculateDealMetrics({
        ...leaseParams,
        stateCode: cappedState,
      });
      expect(stateResult.maxLegalDepositUSD).toBe(2950);
      expect(stateResult.illegalExcessDepositUSD).toBe(2950);
      expect(stateResult.statutoryViolationDetected).toBe(true);
      expect(
        stateResult.statutoryAlerts.some(
          (a) => a.severity === "CRITICAL" && a.illegalExcessUSD === 2950
        )
      ).toBe(true);
    }
  });

  it("6. 2026 1099 SE Tax Parity Cap ($184,500 OASDI): 7.65% below cap and 1.45% above cap", () => {
    expect(calculate1099TaxParityDrag(100000, false)).toBe(0);
    expect(calculate1099TaxParityDrag(100000, true)).toBe(7650);
    expect(calculate1099TaxParityDrag(184500, true)).toBe(14114.25);
    // Above $184,500: $14,114.25 + 1.45% * ($250,000 - $184,500) = $14,114.25 + $949.75 = $15,064.00
    expect(calculate1099TaxParityDrag(250000, true)).toBe(15064);

    const sowBase = getPresetParams("freelance-sow-austin-tx");
    const withTaxDrag = calculateDealMetrics({
      ...sowBase,
      include1099TaxDrag: true,
    });
    expect(withTaxDrag.taxParityDragUSD).toBe(650.25); // 7.65% of $8,500
    expect(withTaxDrag.totalHiddenLeakageUSD).toBe(3809.53);
  });

  it("7. Zero-Division & Extreme Input Safety: Clamps zero hours, negative values, and extreme days cleanly", () => {
    const sowBase = getPresetParams("freelance-sow-austin-tx");
    const extremeResult = calculateDealMetrics({
      ...sowBase,
      headlineAmountUSD: -500,
      estimatedHours: 0,
      paymentTermsDays: 999,
      capitalCostAPR: Number.NaN,
      killFeePct: -2,
      lateFeeMonthlyPct: Number.POSITIVE_INFINITY,
    });

    expect(Number.isFinite(extremeResult.headlineValueUSD)).toBe(true);
    expect(Number.isFinite(extremeResult.trueRiskAdjustedValueUSD)).toBe(true);
    expect(Number.isFinite(extremeResult.netRatePerContractedHourUSD)).toBe(
      true
    );
    expect(Number.isFinite(extremeResult.trueEffectiveHourlyRateUSD)).toBe(
      true
    );
    expect(extremeResult.headlineValueUSD).toBe(100); // clamped min
    expect(extremeResult.sanitizedInput.estimatedHours).toBe(100); // fallback when <=0
    expect(extremeResult.sanitizedInput.paymentTermsDays).toBe(180); // clamped max
    expect(extremeResult.dealHealthScore).toBeGreaterThanOrEqual(5);
    expect(extremeResult.dealHealthScore).toBeLessThanOrEqual(99);
  });

  it("8. Fallback Parser Completeness: Parses all 3 deal types accurately offline in <10ms", () => {
    for (const preset of dataset.presets) {
      const t0 = performance.now();
      const parsed = parseContractDeterministicFallback(preset.rawContractText);
      const elapsedMs = performance.now() - t0;

      expect(elapsedMs).toBeLessThan(10);
      expect(parsed.dealType).toBe(preset.params.dealType);
      expect(parsed.stateCode).toBe(preset.params.stateCode);
      expect(parsed.headlineAmountUSD).toBe(preset.params.headlineAmountUSD);
      expect(parsed.extractedRedFlags.length).toBeGreaterThan(0);

      if (preset.params.dealType === "FREELANCE_SOW") {
        expect(parsed.paymentTermsDays).toBe(60);
        expect(parsed.revisionsCap).toBeNull();
        expect(parsed.killFeePct).toBe(0);
        expect(parsed.ipTransferUponPayment).toBe(false);
      } else if (preset.params.dealType === "JOB_OFFER") {
        expect(parsed.clawbackAmountUSD).toBe(15000);
        expect(parsed.clawbackMonths).toBe(24);
        expect(parsed.isClawbackProrated).toBe(false);
        expect(parsed.rsuYear1ValueUSD).toBe(24000);
        expect(parsed.nonCompeteMonths).toBe(12);
      } else if (preset.params.dealType === "APARTMENT_LEASE") {
        expect(parsed.monthlyRentUSD).toBe(2950);
        expect(parsed.securityDepositUSD).toBe(5900);
        expect(parsed.junkFeesMonthlyUSD).toBe(145);
        expect(parsed.autoRenewalNoticeDays).toBe(60);
      }

      // Verify parsed output feeds directly into engine without error
      const metrics = calculateDealMetrics(parsed);
      expect(metrics.totalHiddenLeakageUSD).toBeGreaterThan(0);
    }
  });
});