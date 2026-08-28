import type { Observation } from "@/lib/types";

export function calculateShare(
  part: number | null | undefined,
  total: number | null | undefined,
): number | null {
  if (part == null || total == null || total === 0) return null;
  return (part / total) * 100;
}

export function calculateChange(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (current == null || previous == null) return null;
  return current - previous;
}

export function calculatePercentChange(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (current == null || previous == null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export function calculatePercentagePointChange(
  currentShare: number | null | undefined,
  previousShare: number | null | undefined,
): number | null {
  if (currentShare == null || previousShare == null) return null;
  return currentShare - previousShare;
}

/**
 * Compound annual growth rate.
 * `years` is the number of year-steps between the two observations (latestYear - initialYear).
 */
export function calculateCAGR(
  latest: number | null | undefined,
  initial: number | null | undefined,
  years: number,
): number | null {
  if (
    latest == null ||
    initial == null ||
    initial <= 0 ||
    latest < 0 ||
    years <= 0
  ) {
    return null;
  }
  return Math.pow(latest / initial, 1 / years) - 1;
}

export interface PeakResult {
  enrollment: number;
  year: number;
  semester: string;
}

export function calculatePeak(
  series: Array<Pick<Observation, "year" | "semester" | "total">>,
): PeakResult | null {
  let peak: PeakResult | null = null;
  for (const obs of series) {
    if (obs.total == null) continue;
    if (peak == null || obs.total > peak.enrollment) {
      peak = {
        enrollment: obs.total,
        year: obs.year,
        semester: obs.semester,
      };
    }
  }
  return peak;
}

export function calculateEnrollmentIndex(
  values: Array<number | null | undefined>,
): Array<number | null> {
  const baseline = values.find((v) => v != null && v > 0);
  if (baseline == null) return values.map(() => null);
  return values.map((v) => (v == null ? null : (v / baseline) * 100));
}

export function observationAt<T extends { year: number }>(
  series: T[],
  year: number,
): T | undefined {
  return series.find((o) => o.year === year);
}

export function latestValid<T extends { total: number | null }>(
  series: T[],
): T | undefined {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].total != null) return series[i];
  }
  return undefined;
}

export function firstValid<T extends { total: number | null }>(
  series: T[],
): T | undefined {
  return series.find((o) => o.total != null);
}

/** Ordinary least-squares slope of value vs year. Requires at least 3 finite points. */
export function calculateTrendSlope(
  points: Array<{ year: number; value: number | null | undefined }>,
): number | null {
  const finite = points.filter(
    (p): p is { year: number; value: number } => p.value != null,
  );
  if (finite.length < 3) return null;
  const n = finite.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (const p of finite) {
    sumX += p.year;
    sumY += p.value;
    sumXY += p.year * p.value;
    sumXX += p.year * p.year;
  }
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return null;
  return (n * sumXY - sumX * sumY) / denom;
}

export interface TrendFit {
  slope: number;
  intercept: number;
  residualSd: number;
  n: number;
  meanY: number;
}

export function calculateTrendFit(
  points: Array<{ year: number; value: number | null | undefined }>,
): TrendFit | null {
  const finite = points.filter(
    (p): p is { year: number; value: number } => p.value != null,
  );
  if (finite.length < 3) return null;
  const n = finite.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (const p of finite) {
    sumX += p.year;
    sumY += p.value;
    sumXY += p.year * p.value;
    sumXX += p.year * p.year;
  }
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return null;
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  const residuals = finite.map((p) => p.value - (slope * p.year + intercept));
  const residualSd = Math.sqrt(
    residuals.reduce((acc, r) => acc + r * r, 0) / n,
  );
  return { slope, intercept, residualSd, n, meanY: sumY / n };
}

/**
 * Sample standard deviation of year-over-year percentage changes.
 * Requires at least 5 valid YoY changes.
 */
export function calculateVolatility(
  series: Array<{ total: number | null }>,
): number | null {
  const changes: number[] = [];
  for (let i = 1; i < series.length; i++) {
    const pct = calculatePercentChange(series[i].total, series[i - 1].total);
    if (pct != null) changes.push(pct);
  }
  if (changes.length < 5) return null;
  const mean = changes.reduce((a, b) => a + b, 0) / changes.length;
  const variance =
    changes.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (changes.length - 1);
  return Math.sqrt(variance);
}

/** Percentile of `value` within `population` (share of values less than or equal). */
export function calculatePercentile(
  value: number | null | undefined,
  population: Array<number | null | undefined>,
): number | null {
  if (value == null) return null;
  const finite = population.filter((v): v is number => v != null);
  if (finite.length === 0) return null;
  const atMost = finite.filter((v) => v <= value).length;
  return (atMost / finite.length) * 100;
}

/** 1-based rank where rank 1 is the highest value. Ties share the minimum rank. */
export function calculateRank(
  value: number | null | undefined,
  population: Array<number | null | undefined>,
  direction: "desc" | "asc" = "desc",
): number | null {
  if (value == null) return null;
  const finite = population.filter((v): v is number => v != null);
  if (finite.length === 0) return null;
  const better = finite.filter((v) =>
    direction === "desc" ? v > value : v < value,
  ).length;
  return better + 1;
}

export function nYearValue(
  series: Observation[],
  year: number,
  n: number,
  key: keyof Observation = "total",
): number | null {
  const current = observationAt(series, year);
  const previous = observationAt(series, year - n);
  const cur = current ? (current[key] as number | null) : null;
  const prev = previous ? (previous[key] as number | null) : null;
  return calculateChange(cur, prev);
}

export function nYearPercent(
  series: Observation[],
  year: number,
  n: number,
  key: keyof Observation = "total",
): number | null {
  const current = observationAt(series, year);
  const previous = observationAt(series, year - n);
  const cur = current ? (current[key] as number | null) : null;
  const prev = previous ? (previous[key] as number | null) : null;
  return calculatePercentChange(cur, prev);
}

export function sliceByYears(
  series: Observation[],
  endYear: number,
  years: number | "full",
): Observation[] {
  if (years === "full") {
    return series.filter((o) => o.year <= endYear);
  }
  const start = endYear - years + 1;
  return series.filter((o) => o.year >= start && o.year <= endYear);
}

export function zScores(values: Array<number | null>): Array<number | null> {
  const finite = values.filter((v): v is number => v != null);
  if (finite.length === 0) return values.map(() => null);
  const mean = finite.reduce((a, b) => a + b, 0) / finite.length;
  const variance =
    finite.reduce((acc, v) => acc + (v - mean) ** 2, 0) /
    (finite.length > 1 ? finite.length : 1);
  const sd = Math.sqrt(variance);
  if (sd === 0) return values.map((v) => (v == null ? null : 0));
  return values.map((v) => (v == null ? null : (v - mean) / sd));
}

export function euclideanDistance(
  a: Array<number | null>,
  b: Array<number | null>,
): number | null {
  if (a.length !== b.length) return null;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] == null || b[i] == null) return null;
    const d = (a[i] as number) - (b[i] as number);
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export interface SimilarityCandidate {
  code: string;
  vector: Array<number | null>;
}

/**
 * Return the `k` nearest institutions by Euclidean distance on z-scored features.
 * Institutions with any missing feature are excluded from the eligible pool.
 */
export function findSimilarUniversities(
  targetCode: string,
  candidates: SimilarityCandidate[],
  k = 5,
): Array<{ code: string; distance: number }> {
  const complete = candidates.filter((c) => c.vector.every((v) => v != null));
  if (complete.length < 2) return [];

  const dim = complete[0].vector.length;
  const columns: Array<number | null>[] = [];
  for (let i = 0; i < dim; i++) {
    columns.push(complete.map((c) => c.vector[i]));
  }
  const zColumns = columns.map(zScores);
  const zByCode = new Map<string, Array<number | null>>();
  complete.forEach((c, row) => {
    zByCode.set(
      c.code,
      zColumns.map((col) => col[row]),
    );
  });

  const target = zByCode.get(targetCode);
  if (!target) return [];

  return complete
    .filter((c) => c.code !== targetCode)
    .map((c) => ({
      code: c.code,
      distance: euclideanDistance(target, zByCode.get(c.code)!) ?? Infinity,
    }))
    .filter((d) => Number.isFinite(d.distance))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, k);
}

export function yoySeries(
  series: Observation[],
  key: keyof Observation = "total",
): Array<{ year: number; semester: string; change: number | null; pct: number | null }> {
  return series.map((obs, i) => {
    if (i === 0) {
      return { year: obs.year, semester: obs.semester, change: null, pct: null };
    }
    const prev = series[i - 1][key] as number | null;
    const cur = obs[key] as number | null;
    return {
      year: obs.year,
      semester: obs.semester,
      change: calculateChange(cur, prev),
      pct: calculatePercentChange(cur, prev),
    };
  });
}
