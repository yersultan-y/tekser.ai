"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DealComparisonResult } from "@/types/domain";

interface LeakageChartProps {
  comparison: DealComparisonResult;
}

interface ChartRow {
  scenario: string;
  "True Net Value": number;
  "Float / Match Gap": number;
  "Scope / Cliff / Junk Fees": number;
  "Kill / Clawback / Penalty": number;
  "1099 Tax Parity": number;
}

function formatDollarTick(val: number): string {
  if (val >= 1000) {
    return `$${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
  }
  return `$${val}`;
}

export function LeakageChart({ comparison }: LeakageChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const { baseline, counterOffer } = comparison;

  const data: ChartRow[] = [
    {
      scenario: "Current Contract",
      "True Net Value": baseline.trueRiskAdjustedValueUSD,
      "Float / Match Gap": baseline.floatCostUSD,
      "Scope / Cliff / Junk Fees": baseline.scopeOverrunCostUSD,
      "Kill / Clawback / Penalty": baseline.riskExposureCostUSD,
      "1099 Tax Parity": baseline.taxParityDragUSD,
    },
    {
      scenario: "tekser ai Counter-Offer",
      "True Net Value": counterOffer.trueRiskAdjustedValueUSD,
      "Float / Match Gap": counterOffer.floatCostUSD,
      "Scope / Cliff / Junk Fees": counterOffer.scopeOverrunCostUSD,
      "Kill / Clawback / Penalty": counterOffer.riskExposureCostUSD,
      "1099 Tax Parity": counterOffer.taxParityDragUSD,
    },
  ];

  const hasTaxDrag =
    baseline.taxParityDragUSD > 0 || counterOffer.taxParityDragUSD > 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold tracking-wider text-[#6D5DF6] uppercase">
            BASELINE VS. LIVE COUNTER-OFFER WATERFALL
          </span>
          <h3 className="text-base font-bold text-slate-900">
            Where Every Dollar Goes (Interactive 60fps Comparison)
          </h3>
        </div>

        <div className="tabular-nums rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
          Net Recovered: +$
          {comparison.totalRecoveredUSD.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}{" "}
          ({comparison.netValueBoostPct >= 0 ? "+" : ""}
          {comparison.netValueBoostPct}% Net Boost)
        </div>
      </div>

      <div className="h-[320px] w-full min-w-0">
        {isMounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 12, right: 16, left: 8, bottom: 8 }}
              barCategoryGap="26%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="scenario"
                tick={{ fill: "#0f172a", fontSize: 12, fontWeight: 600 }}
              />
              <YAxis
                tickFormatter={formatDollarTick}
                tick={{ fill: "#475569", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => {
                  const raw = Array.isArray(value) ? value[0] : value;
                  const num = Number(raw ?? 0);
                  return `$${(Number.isFinite(num) ? num : 0).toLocaleString(
                    "en-US",
                    {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }
                  )}`;
                }}
                contentStyle={{
                  borderRadius: "12px",
                  borderColor: "#cbd5e1",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              <Bar
                dataKey="True Net Value"
                stackId="deal"
                fill="#10b981"
                radius={[0, 0, 4, 4]}
              />
              <Bar dataKey="Float / Match Gap" stackId="deal" fill="#f59e0b" />
              <Bar
                dataKey="Scope / Cliff / Junk Fees"
                stackId="deal"
                fill="#ef4444"
              />
              <Bar
                dataKey="Kill / Clawback / Penalty"
                stackId="deal"
                fill="#ec4899"
                radius={hasTaxDrag ? [0, 0, 0, 0] : [4, 4, 0, 0]}
              />
              {hasTaxDrag && (
                <Bar
                  dataKey="1099 Tax Parity"
                  stackId="deal"
                  fill="#6D5DF6"
                  radius={[4, 4, 0, 0]}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl bg-slate-50 text-xs font-medium text-slate-400">
            Initializing quantitative chart...
          </div>
        )}
      </div>
    </div>
  );
}