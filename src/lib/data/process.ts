import {
  calculateCAGR,
  calculateChange,
  calculateEnrollmentIndex,
  calculatePeak,
  calculatePercentChange,
  calculatePercentagePointChange,
  calculatePercentile,
  calculateRank,
  calculateShare,
  calculateVolatility,
  findSimilarUniversities,
  nYearPercent,
  observationAt,
} from "@/lib/analytics";
import { ingestRow, type RawFlatRow } from "@/lib/data/parse";
import type {
  Benchmark,
  FeatureRow,
  MetricKey,
  NationalObservation,
  Observation,
  SemesterFile,
  SemesterInstitution,
  SimilarUniversity,
  UniversityFile,
  UniversityIndexItem,
} from "@/lib/types";
import { COVID_END_YEAR, COVID_START_YEAR, METRIC_KEYS } from "@/lib/types";

interface YearDraft {
  year: number;
  semester: string;
  values: Partial<Record<MetricKey, number | null>>;
  quality: Partial<Record<MetricKey, string>>;
}

interface InstitutionDraft {
  code: string;
  name: string;
  years: Map<number, YearDraft>;
}

export interface ProcessResult {
  universities: UniversityFile[];
  index: UniversityIndexItem[];
  national: NationalObservation[];
  semesters: SemesterFile[];
  features: FeatureRow[];
  rowCount: number;
  dashValueCount: number;
  numericValueCount: number;
  qualityFlags: Record<string, number>;
  maleFemaleTotalMismatches: number;
  germanForeignTotalMismatches: number;
}

const emptyObservation = (year: number, semester: string): Observation => ({
  year,
  semester,
  total: null,
  female: null,
  male: null,
  german: null,
  foreign: null,
  germanFemale: null,
  germanMale: null,
  foreignFemale: null,
  foreignMale: null,
});

function draftToObservation(draft: YearDraft): Observation {
  const obs = emptyObservation(draft.year, draft.semester);
  for (const key of METRIC_KEYS) {
    obs[key] = draft.values[key] ?? null;
  }
  if (draft.quality.total) obs.totalQuality = draft.quality.total;
  return obs;
}

export class EnrollmentBuilder {
  private institutions = new Map<string, InstitutionDraft>();
  private rowCount = 0;
  private dashValueCount = 0;
  private numericValueCount = 0;
  private qualityFlags: Record<string, number> = {};

  addRow(row: RawFlatRow) {
    this.rowCount++;
    const raw = (row.value ?? "").trim();
    if (raw === "-" || raw === "") this.dashValueCount++;
    else this.numericValueCount++;
    const q = (row.value_q ?? "").trim();
    this.qualityFlags[q] = (this.qualityFlags[q] ?? 0) + 1;

    const cell = ingestRow(row);
    if (!cell) return;

    let inst = this.institutions.get(cell.code);
    if (!inst) {
      inst = { code: cell.code, name: cell.name, years: new Map() };
      this.institutions.set(cell.code, inst);
    }
    if (cell.name) inst.name = cell.name;

    let yearDraft = inst.years.get(cell.year);
    if (!yearDraft) {
      yearDraft = { year: cell.year, semester: cell.semester, values: {}, quality: {} };
      inst.years.set(cell.year, yearDraft);
    }
    yearDraft.values[cell.metric] = cell.value;
    yearDraft.quality[cell.metric] = cell.quality;
  }

  finalize(): ProcessResult {
  const institutions = this.institutions;
  const rowCount = this.rowCount;
  const dashValueCount = this.dashValueCount;
  const numericValueCount = this.numericValueCount;
  const qualityFlags = this.qualityFlags;

  let maleFemaleTotalMismatches = 0;
  let germanForeignTotalMismatches = 0;
  const universitySeries = new Map<string, { name: string; series: Observation[] }>();

  for (const inst of institutions.values()) {
    const series = [...inst.years.values()]
      .sort((a, b) => a.year - b.year)
      .map(draftToObservation);

    for (const obs of series) {
      if (obs.total != null && obs.female != null && obs.male != null) {
        if (obs.female + obs.male !== obs.total) maleFemaleTotalMismatches++;
      }
      if (obs.total != null && obs.german != null && obs.foreign != null) {
        if (obs.german + obs.foreign !== obs.total) germanForeignTotalMismatches++;
      }
    }
    universitySeries.set(inst.code, { name: inst.name, series });
  }

  const allYears = new Set<number>();
  for (const { series } of universitySeries.values()) {
    for (const obs of series) allYears.add(obs.year);
  }
  const years = [...allYears].sort((a, b) => a - b);

  const national: NationalObservation[] = years.map((year) => {
    const sums: Observation = emptyObservation(year, "");
    let reportingInstitutions = 0;
    let semester = "";
    for (const { series } of universitySeries.values()) {
      const obs = observationAt(series, year);
      if (!obs) continue;
      if (!semester) semester = obs.semester;
      if (obs.total != null) reportingInstitutions++;
      for (const key of METRIC_KEYS) {
        const v = obs[key];
        if (v == null) continue;
        sums[key] = (sums[key] ?? 0) + v;
      }
    }
    return { ...sums, semester, reportingInstitutions };
  });

  const index: UniversityIndexItem[] = [...universitySeries.entries()]
    .map(([code, { name, series }]) => {
      const withTotal = series.filter((o) => o.total != null);
      const firstYear = withTotal[0]?.year ?? series[0]?.year ?? years[0];
      const lastYear = withTotal.at(-1)?.year ?? series.at(-1)?.year ?? years.at(-1)!;
      return { code, name, firstYear, lastYear };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "de"));

  const latestYear = years.at(-1)!;

  const features: FeatureRow[] = [...universitySeries.entries()].map(
    ([code, { name, series }]) => {
      const latest = observationAt(series, latestYear);
      const peak = calculatePeak(series);
      const total = latest?.total ?? null;
      return {
        code,
        name,
        latestYear,
        latestEnrollment: total,
        logEnrollment: total != null && total > 0 ? Math.log(total) : null,
        change5yPct: nYearPercent(series, latestYear, 5),
        change10yPct: nYearPercent(series, latestYear, 10),
        foreignShare: calculateShare(latest?.foreign ?? null, total),
        femaleShare: calculateShare(latest?.female ?? null, total),
        changeFromPeakPct: calculatePercentChange(total, peak?.enrollment ?? null),
        volatility: calculateVolatility(series),
      };
    },
  );

  const similarityCandidates = features.map((f) => ({
    code: f.code,
    vector: [
      f.logEnrollment,
      f.change5yPct,
      f.change10yPct,
      f.foreignShare,
      f.femaleShare,
      f.changeFromPeakPct,
      f.volatility,
    ],
  }));

  const featureByCode = new Map(features.map((f) => [f.code, f]));
  const nameByCode = new Map(index.map((i) => [i.code, i.name]));

  const latestTotals = features.map((f) => f.latestEnrollment);
  const latestFemale = features.map((f) => f.femaleShare);
  const latestForeign = features.map((f) => f.foreignShare);
  const latestGrowth5 = features.map((f) => f.change5yPct);
  const reportingN = latestTotals.filter((v) => v != null).length;

  const universities: UniversityFile[] = [...universitySeries.entries()].map(
    ([code, { name, series }]) => {
      const neighbors = findSimilarUniversities(code, similarityCandidates, 5);
      const similar: SimilarUniversity[] = neighbors.map((n) => {
        const f = featureByCode.get(n.code)!;
        return {
          code: n.code,
          name: nameByCode.get(n.code) ?? n.code,
          distance: n.distance,
          latestEnrollment: f.latestEnrollment,
          change5yPct: f.change5yPct,
          change10yPct: f.change10yPct,
          foreignShare: f.foreignShare,
          femaleShare: f.femaleShare,
          changeFromPeakPct: f.changeFromPeakPct,
          volatility: f.volatility,
        };
      });

      const f = featureByCode.get(code)!;
      const benchmark: Benchmark = {
        year: latestYear,
        semester: observationAt(series, latestYear)?.semester ?? "",
        enrollmentRank: calculateRank(f.latestEnrollment, latestTotals, "desc"),
        enrollmentN: reportingN,
        enrollmentPercentile: calculatePercentile(f.latestEnrollment, latestTotals),
        femaleSharePercentile: calculatePercentile(f.femaleShare, latestFemale),
        foreignSharePercentile: calculatePercentile(f.foreignShare, latestForeign),
        growth5yPercentile: calculatePercentile(f.change5yPct, latestGrowth5),
      };

      return { code, name, series, similar, benchmark };
    },
  );

  const semesters: SemesterFile[] = years.map((year) => {
    const semester =
      [...universitySeries.values()]
        .map((u) => observationAt(u.series, year)?.semester)
        .find(Boolean) ?? "";

    const institutionsForYear: SemesterInstitution[] = [...universitySeries.entries()].map(
      ([code, { name, series }]) => {
        const obs = observationAt(series, year) ?? emptyObservation(year, semester);
        const prev1 = observationAt(series, year - 1);
        const prev5 = observationAt(series, year - 5);
        const prev10 = observationAt(series, year - 10);
        const covidStart = observationAt(series, COVID_START_YEAR);
        const covidEnd = observationAt(series, COVID_END_YEAR);
        const peak = calculatePeak(series.filter((o) => o.year <= year));
        const femaleShare = calculateShare(obs.female, obs.total);
        const foreignShare = calculateShare(obs.foreign, obs.total);
        const prev5Female = calculateShare(prev5?.female ?? null, prev5?.total ?? null);
        const prev5Foreign = calculateShare(prev5?.foreign ?? null, prev5?.total ?? null);

        return {
          code,
          name,
          total: obs.total,
          female: obs.female,
          male: obs.male,
          german: obs.german,
          foreign: obs.foreign,
          femaleShare,
          foreignShare,
          change1y: calculateChange(obs.total, prev1?.total ?? null),
          change1yPct: calculatePercentChange(obs.total, prev1?.total ?? null),
          change5y: calculateChange(obs.total, prev5?.total ?? null),
          change5yPct: calculatePercentChange(obs.total, prev5?.total ?? null),
          change10y: calculateChange(obs.total, prev10?.total ?? null),
          change10yPct: calculatePercentChange(obs.total, prev10?.total ?? null),
          changeCovid: calculateChange(covidEnd?.total ?? null, covidStart?.total ?? null),
          changeCovidPct: calculatePercentChange(
            covidEnd?.total ?? null,
            covidStart?.total ?? null,
          ),
          peak: peak?.enrollment ?? null,
          peakYear: peak?.year ?? null,
          peakSemester: peak?.semester ?? null,
          changeFromPeak: calculateChange(obs.total, peak?.enrollment ?? null),
          changeFromPeakPct: calculatePercentChange(obs.total, peak?.enrollment ?? null),
          foreignChange5y: calculateChange(obs.foreign, prev5?.foreign ?? null),
          foreignShareChange5yPp: calculatePercentagePointChange(foreignShare, prev5Foreign),
          femaleShareChange5yPp: calculatePercentagePointChange(femaleShare, prev5Female),
          cagr5y: calculateCAGR(obs.total, prev5?.total ?? null, 5),
          cagr10y: calculateCAGR(obs.total, prev10?.total ?? null, 10),
        };
      },
    );

    institutionsForYear.sort((a, b) => a.name.localeCompare(b.name, "de"));
    return { year, semester, institutions: institutionsForYear };
  });

  return {
    universities,
    index,
    national,
    semesters,
    features,
    rowCount,
    dashValueCount,
    numericValueCount,
    qualityFlags,
    maleFemaleTotalMismatches,
    germanForeignTotalMismatches,
  };
  }
}

export function processRows(rows: Iterable<RawFlatRow>): ProcessResult {
  const builder = new EnrollmentBuilder();
  for (const row of rows) builder.addRow(row);
  return builder.finalize();
}

export { calculateEnrollmentIndex };
