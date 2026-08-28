import {
  calculatePercentChange,
  calculateTrendFit,
  latestValid,
  observationAt,
  sliceByYears,
} from "@/lib/analytics";
import type { Observation } from "@/lib/types";

/**
 * Relative slope thresholds, documented on /methodology.
 * relativeAnnualChange = OLS slope / mean enrollment over the window.
 *
 *   ≥ +2.0%   Strong growth
 *   ≥ +0.5%   Moderate growth
 *   > −0.5%   Stable
 *   > −2.0%   Moderate decline
 *   ≤ −2.0%   Strong decline
 */
export type TrendLabel =
  | "Strong growth"
  | "Moderate growth"
  | "Stable"
  | "Moderate decline"
  | "Strong decline"
  | "Insufficient history";

export function classifyTrend(
  relativeAnnualChange: number | null,
): TrendLabel {
  if (relativeAnnualChange == null) return "Insufficient history";
  if (relativeAnnualChange >= 0.02) return "Strong growth";
  if (relativeAnnualChange >= 0.005) return "Moderate growth";
  if (relativeAnnualChange > -0.005) return "Stable";
  if (relativeAnnualChange > -0.02) return "Moderate decline";
  return "Strong decline";
}

export function trendForWindow(
  series: Observation[],
  endYear: number,
  years: number | "full",
): {
  label: TrendLabel;
  slope: number | null;
  relativeAnnualChange: number | null;
  n: number;
} {
  const window = sliceByYears(series, endYear, years);
  const fit = calculateTrendFit(
    window.map((o) => ({ year: o.year, value: o.total })),
  );
  if (!fit || fit.meanY === 0) {
    return {
      label: "Insufficient history",
      slope: null,
      relativeAnnualChange: null,
      n: fit?.n ?? 0,
    };
  }
  const relative = fit.slope / fit.meanY;
  return {
    label: classifyTrend(relative),
    slope: fit.slope,
    relativeAnnualChange: relative,
    n: fit.n,
  };
}

export type PeakState =
  | "At/near historical peak"
  | "Growing toward peak"
  | "Recovering after decline"
  | "Declining from peak"
  | "Stable below peak"
  | "Insufficient data";

export function classifyPeakState(input: {
  latest: number | null;
  peak: number | null;
  peakYear: number | null;
  latestYear: number;
  change1yPct: number | null;
  change3yPct: number | null;
  troughAfterPeak: number | null;
}): { state: PeakState; evidence: string[] } {
  const { latest, peak, peakYear, latestYear, change1yPct, change3yPct, troughAfterPeak } =
    input;
  if (latest == null || peak == null || peakYear == null) {
    return { state: "Insufficient data", evidence: ["Peak or latest enrollment is unavailable."] };
  }

  const ratio = latest / peak;
  const yearsSincePeak = latestYear - peakYear;
  const evidence: string[] = [
    `Latest / peak = ${(ratio * 100).toFixed(1)}%`,
    `Years since peak = ${yearsSincePeak}`,
  ];
  if (change1yPct != null) {
    evidence.push(`1-year change = ${change1yPct.toFixed(1)}%`);
  }

  if (ratio >= 0.98) {
    return { state: "At/near historical peak", evidence };
  }

  if (change1yPct != null && change1yPct < -0.5) {
    return { state: "Declining from peak", evidence };
  }

  const recoveredFromTrough =
    troughAfterPeak != null &&
    troughAfterPeak < latest * 0.97 &&
    yearsSincePeak >= 2 &&
    change1yPct != null &&
    change1yPct > 0.5 &&
    (change3yPct == null || change3yPct > 0);

  if (recoveredFromTrough) {
    evidence.push(
      `Lowest enrollment after peak = ${troughAfterPeak.toLocaleString("en-US")}`,
    );
    return { state: "Recovering after decline", evidence };
  }

  if (change1yPct != null && change1yPct > 0.5) {
    return { state: "Growing toward peak", evidence };
  }

  return { state: "Stable below peak", evidence };
}

export function troughAfterPeak(
  series: Observation[],
  peakYear: number,
): number | null {
  let trough: number | null = null;
  for (const obs of series) {
    if (obs.year <= peakYear || obs.total == null) continue;
    if (trough == null || obs.total < trough) trough = obs.total;
  }
  return trough;
}

export type MomentumLabel =
  | "Long-term growth, recent acceleration"
  | "Long-term growth, recent slowdown"
  | "Long-term growth, recent decline"
  | "Long-term decline, recent acceleration of decline"
  | "Long-term decline, recent stabilization"
  | "Long-term decline, recent recovery"
  | "Long-term stable, recent growth"
  | "Long-term stable, recent decline"
  | "Long-term stable, recent stable"
  | "Insufficient history";

function bucket(pct: number | null, growthCut: number, declineCut: number) {
  if (pct == null) return "unknown" as const;
  if (pct > growthCut) return "growth" as const;
  if (pct < declineCut) return "decline" as const;
  return "stable" as const;
}

export function classifyMomentum(
  change1yPct: number | null,
  change5yPct: number | null,
  change10yPct: number | null,
): MomentumLabel {
  const longTerm = change10yPct ?? change5yPct;
  const recent = change1yPct;
  if (longTerm == null || recent == null) return "Insufficient history";

  const lt = bucket(longTerm, 5, -5);
  const rec = bucket(recent, 1, -1);

  if (lt === "growth" && rec === "growth") {
    return recent > longTerm / 10
      ? "Long-term growth, recent acceleration"
      : "Long-term growth, recent slowdown";
  }
  if (lt === "growth" && rec === "stable") return "Long-term growth, recent slowdown";
  if (lt === "growth" && rec === "decline") return "Long-term growth, recent decline";
  if (lt === "decline" && rec === "decline") {
    return recent < longTerm / 10
      ? "Long-term decline, recent acceleration of decline"
      : "Long-term decline, recent stabilization";
  }
  if (lt === "decline" && rec === "stable") {
    return "Long-term decline, recent stabilization";
  }
  if (lt === "decline" && rec === "growth") {
    return "Long-term decline, recent recovery";
  }
  if (lt === "stable" && rec === "growth") return "Long-term stable, recent growth";
  if (lt === "stable" && rec === "decline") return "Long-term stable, recent decline";
  return "Long-term stable, recent stable";
}

export function universityLatestYear(series: Observation[]): number | null {
  return latestValid(series)?.year ?? null;
}

export function changeAt(
  series: Observation[],
  year: number,
  lag: number,
): number | null {
  const cur = observationAt(series, year)?.total ?? null;
  const prev = observationAt(series, year - lag)?.total ?? null;
  return calculatePercentChange(cur, prev);
}
