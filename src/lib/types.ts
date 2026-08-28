export type MetricKey =
  | "total"
  | "female"
  | "male"
  | "german"
  | "foreign"
  | "germanFemale"
  | "germanMale"
  | "foreignFemale"
  | "foreignMale";

export const METRIC_KEYS: MetricKey[] = [
  "total",
  "female",
  "male",
  "german",
  "foreign",
  "germanFemale",
  "germanMale",
  "foreignFemale",
  "foreignMale",
];

export interface Observation {
  year: number;
  semester: string;
  total: number | null;
  female: number | null;
  male: number | null;
  german: number | null;
  foreign: number | null;
  germanFemale: number | null;
  germanMale: number | null;
  foreignFemale: number | null;
  foreignMale: number | null;
  totalQuality?: string;
}

export interface NationalObservation extends Observation {
  reportingInstitutions: number;
}

export interface UniversityIndexItem {
  code: string;
  name: string;
  firstYear: number;
  lastYear: number;
}

export interface SimilarUniversity {
  code: string;
  name: string;
  distance: number;
  latestEnrollment: number | null;
  change5yPct: number | null;
  change10yPct: number | null;
  foreignShare: number | null;
  femaleShare: number | null;
  changeFromPeakPct: number | null;
  volatility: number | null;
}

export interface Benchmark {
  year: number;
  semester: string;
  enrollmentRank: number | null;
  enrollmentN: number;
  enrollmentPercentile: number | null;
  femaleSharePercentile: number | null;
  foreignSharePercentile: number | null;
  growth5yPercentile: number | null;
}

export interface UniversityFile {
  code: string;
  name: string;
  series: Observation[];
  similar: SimilarUniversity[];
  benchmark: Benchmark;
}

export interface SemesterInstitution {
  code: string;
  name: string;
  total: number | null;
  female: number | null;
  male: number | null;
  german: number | null;
  foreign: number | null;
  femaleShare: number | null;
  foreignShare: number | null;
  change1y: number | null;
  change1yPct: number | null;
  change5y: number | null;
  change5yPct: number | null;
  change10y: number | null;
  change10yPct: number | null;
  changeCovid: number | null;
  changeCovidPct: number | null;
  peak: number | null;
  peakYear: number | null;
  peakSemester: string | null;
  changeFromPeak: number | null;
  changeFromPeakPct: number | null;
  foreignChange5y: number | null;
  foreignShareChange5yPp: number | null;
  femaleShareChange5yPp: number | null;
  cagr5y: number | null;
  cagr10y: number | null;
}

export interface SemesterFile {
  year: number;
  semester: string;
  institutions: SemesterInstitution[];
}

export interface FeatureRow {
  code: string;
  name: string;
  latestYear: number;
  latestEnrollment: number | null;
  logEnrollment: number | null;
  change5yPct: number | null;
  change10yPct: number | null;
  foreignShare: number | null;
  femaleShare: number | null;
  changeFromPeakPct: number | null;
  volatility: number | null;
}

export interface SemesterRef {
  year: number;
  semester: string;
}

export interface Metadata {
  source: {
    agency: string;
    platform: string;
    statistics: string;
    table: string;
    tableTitle: string;
  };
  generatedAt: string;
  csvPath: string;
  rowCount: number;
  institutionCount: number;
  semesterCount: number;
  firstYear: number;
  lastYear: number;
  latestYear: number;
  latestSemester: string;
  semesters: SemesterRef[];
  qualityFlags: Record<string, number>;
  validation: {
    maleFemaleTotalMismatches: number;
    germanForeignTotalMismatches: number;
    dashValueCount: number;
    numericValueCount: number;
  };
}

export interface NationalFile {
  series: NationalObservation[];
}

export const COVID_START_YEAR = 2019;
export const COVID_END_YEAR = 2023;

export const MIN_ENROLLMENT_OPTIONS = [0, 500, 1000, 5000, 10000] as const;

export type OverlayKey = "female" | "male" | "german" | "foreign";
