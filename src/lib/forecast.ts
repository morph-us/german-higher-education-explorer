import { calculateTrendFit } from "@/lib/analytics";
import type { Observation } from "@/lib/types";

export interface ProjectionPoint {
  year: number;
  semester: string;
  value: number;
  low: number;
  high: number;
  projected: true;
}

/**
 * Fit a linear trend on recent history and extend a few winter semesters.
 * This is a trend-based projection, not a predicted student count.
 */
export function projectLinearTrend(
  series: Observation[],
  yearsAhead = 3,
  windowYears = 10,
): ProjectionPoint[] {
  const withTotal = series.filter((o) => o.total != null);
  if (withTotal.length < 3) return [];
  const latestYear = withTotal[withTotal.length - 1].year;
  const window = withTotal.filter((o) => o.year > latestYear - windowYears);
  const fit = calculateTrendFit(
    window.map((o) => ({ year: o.year, value: o.total })),
  );
  if (!fit) return [];

  const band = 1.96 * fit.residualSd;
  const points: ProjectionPoint[] = [];
  for (let i = 1; i <= yearsAhead; i++) {
    const year = latestYear + i;
    const nextTwo = String((year + 1) % 100).padStart(2, "0");
    const value = Math.max(0, fit.slope * year + fit.intercept);
    points.push({
      year,
      semester: `WS ${year}/${nextTwo}`,
      value,
      low: Math.max(0, value - band),
      high: Math.max(0, value + band),
      projected: true,
    });
  }
  return points;
}

export const DATASET_MODULES = [
  {
    id: "enrollment",
    label: "Enrollment",
    available: true,
    source: "Destatis 21311-0002",
  },
  {
    id: "admissions",
    label: "Admissions",
    available: false,
    source: "Future Destatis first-year student statistics",
  },
  {
    id: "outcomes",
    label: "Study outcomes",
    available: false,
    source: "Future Destatis examination statistics",
  },
  {
    id: "programs",
    label: "Programs",
    available: false,
    source: "Future subject-level and university-specific data",
  },
  {
    id: "resources",
    label: "Resources",
    available: false,
    source: "Future staff / funding datasets",
  },
] as const;
