import {
  calculateChange,
  calculatePeak,
  calculatePercentChange,
  calculatePercentagePointChange,
  calculateShare,
  firstValid,
  latestValid,
  nYearPercent,
  observationAt,
} from "@/lib/analytics";
import { classifyMomentum } from "@/lib/classify";
import { formatNumber, formatPct, formatPp, formatSignedPct } from "@/lib/formatters";
import type { NationalObservation, Observation } from "@/lib/types";
import { COVID_END_YEAR, COVID_START_YEAR } from "@/lib/types";

export function universityInsights(series: Observation[]): string[] {
  const insights: string[] = [];
  const latest = latestValid(series);
  if (!latest || latest.total == null) return insights;

  const peak = calculatePeak(series);
  if (peak && peak.enrollment > 0) {
    const fromPeak = calculatePercentChange(latest.total, peak.enrollment);
    if (fromPeak != null && fromPeak < -1) {
      insights.push(
        `Enrollment is ${formatPct(Math.abs(fromPeak))} below its historical peak (${peak.semester}: ${formatNumber(peak.enrollment)}).`,
      );
    } else if (fromPeak != null && Math.abs(fromPeak) <= 1) {
      insights.push(
        `Enrollment is at or near its historical peak of ${formatNumber(peak.enrollment)} (${peak.semester}).`,
      );
    } else if (fromPeak != null && fromPeak > 1) {
      insights.push(
        `Latest enrollment is ${formatPct(fromPeak)} above the previously recorded peak.`,
      );
    }
  }

  const femaleShare = calculateShare(latest.female, latest.total);
  if (femaleShare != null) {
    insights.push(
      `Female enrollment represents ${formatPct(femaleShare)} of the current student population.`,
    );
  }

  const foreignShare = calculateShare(latest.foreign, latest.total);
  const decadeAgo = observationAt(series, latest.year - 10);
  const foreignShare10 = decadeAgo
    ? calculateShare(decadeAgo.foreign, decadeAgo.total)
    : null;
  const foreignPp = calculatePercentagePointChange(foreignShare, foreignShare10);
  if (foreignShare != null && foreignPp != null) {
    insights.push(
      `Students with foreign nationality represent ${formatPct(foreignShare)} of enrollment, ${foreignPp >= 0 ? "up" : "down"} ${formatPp(Math.abs(foreignPp))} over the past decade.`,
    );
  } else if (foreignShare != null) {
    insights.push(
      `Students with foreign nationality represent ${formatPct(foreignShare)} of current enrollment.`,
    );
  }

  const c1 = nYearPercent(series, latest.year, 1);
  const c10 = nYearPercent(series, latest.year, 10);
  const momentum = classifyMomentum(c1, nYearPercent(series, latest.year, 5), c10);
  if (c10 != null && c1 != null && c10 < 0 && c1 > c10 / 10) {
    insights.push(
      `Enrollment decreased over the last 10 years (${formatSignedPct(c10)}) but the most recent year changed by ${formatSignedPct(c1)}.`,
    );
  } else if (momentum !== "Insufficient history") {
    insights.push(`${momentum}.`);
  }

  const covidStart = observationAt(series, COVID_START_YEAR);
  const covidEnd = observationAt(series, COVID_END_YEAR);
  const covidPct = calculatePercentChange(covidEnd?.total ?? null, covidStart?.total ?? null);
  if (covidPct != null) {
    insights.push(
      `Enrollment change during the COVID-era period (WS 2019/20 to WS 2023/24) was ${formatSignedPct(covidPct)}. This is a descriptive comparison, not a causal claim.`,
    );
  }

  return insights.slice(0, 6);
}

export function nationalInsights(series: NationalObservation[]): string[] {
  const insights: string[] = [];
  const latest = latestValid(series);
  const first = firstValid(series);
  if (!latest || latest.total == null) return insights;

  if (first && first.total != null) {
    const change = calculatePercentChange(latest.total, first.total);
    const abs = calculateChange(latest.total, first.total);
    if (change != null && abs != null) {
      const signedCount = `${abs > 0 ? "+" : ""}${formatNumber(abs)}`;
      insights.push(
        `Reported student enrollment moved from ${formatNumber(first.total)} in ${first.semester} to ${formatNumber(latest.total)} in ${latest.semester} (${formatSignedPct(change)}; ${signedCount} students).`,
      );
    }
  }

  const yoy = nYearPercent(series, latest.year, 1);
  if (yoy != null) {
    insights.push(
      `Year-over-year enrollment change to ${latest.semester} is ${formatSignedPct(yoy)}.`,
    );
  }

  const femaleShare = calculateShare(latest.female, latest.total);
  const firstFemale = first ? calculateShare(first.female, first.total) : null;
  const femalePp = calculatePercentagePointChange(femaleShare, firstFemale);
  if (femaleShare != null) {
    insights.push(
      femalePp != null
        ? `The female share of reported enrollment is ${formatPct(femaleShare)}, ${femalePp >= 0 ? "up" : "down"} ${formatPp(Math.abs(femalePp))} since ${first?.semester}.`
        : `The female share of reported enrollment is ${formatPct(femaleShare)}.`,
    );
  }

  const foreignShare = calculateShare(latest.foreign, latest.total);
  const firstForeign = first ? calculateShare(first.foreign, first.total) : null;
  const foreignPp = calculatePercentagePointChange(foreignShare, firstForeign);
  if (foreignShare != null) {
    insights.push(
      foreignPp != null
        ? `Students with foreign nationality account for ${formatPct(foreignShare)} of reported enrollment, ${foreignPp >= 0 ? "up" : "down"} ${formatPp(Math.abs(foreignPp))} since ${first?.semester}.`
        : `Students with foreign nationality account for ${formatPct(foreignShare)} of reported enrollment.`,
    );
  }

  insights.push(
    `${latest.reportingInstitutions} institutions reported enrollment in ${latest.semester}. Institution codes are not merged across reorganizations.`,
  );

  return insights;
}
