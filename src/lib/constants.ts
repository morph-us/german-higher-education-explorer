import type { Metadata } from "@/lib/types";

export const SOURCE_LINE =
  "Statistisches Bundesamt (Destatis), GENESIS-Online, Statistics of students, table 21311-0002.";

export const INDEPENDENT_NOTE =
  "Independent visualization based on publicly available Destatis data. This is not an official Destatis product.";

export function sourceShort(metadata?: Metadata | null): string {
  if (!metadata) return SOURCE_LINE;
  return `${metadata.source.agency}, ${metadata.source.platform}, ${metadata.source.statistics}, table ${metadata.source.table}.`;
}

export const CHART = {
  total: "#1f4b99",
  female: "#9b2c5a",
  male: "#1d6a93",
  german: "#1f6f64",
  foreign: "#c05621",
  germanFemale: "#7c3a6a",
  germanMale: "#2f5d50",
  foreignFemale: "#c2410c",
  foreignMale: "#b45309",
  peak: "#a33b32",
  latest: "#1a1714",
  projection: "#6b645c",
  grid: "#e6e0d4",
  gridDark: "#2e2924",
};

export const RANKING_MODES = [
  { id: "largest", label: "Largest institutions", field: "total", direction: "desc" as const, rateField: null },
  { id: "smallest", label: "Smallest institutions", field: "total", direction: "asc" as const, rateField: null },
  { id: "growth1y", label: "Fastest 1-year growth", field: "change1yPct", direction: "desc" as const, rateField: "change1y" },
  { id: "growth5y", label: "Fastest 5-year growth", field: "change5yPct", direction: "desc" as const, rateField: "change5y" },
  { id: "decline5y", label: "Largest 5-year decline", field: "change5yPct", direction: "asc" as const, rateField: "change5y" },
  { id: "growth10y", label: "Fastest 10-year growth", field: "change10yPct", direction: "desc" as const, rateField: "change10y" },
  { id: "fromPeak", label: "Largest decline from historical peak", field: "changeFromPeakPct", direction: "asc" as const, rateField: "changeFromPeak" },
  { id: "foreignShare", label: "Highest foreign-nationality share", field: "foreignShare", direction: "desc" as const, rateField: "foreign" },
  { id: "foreignShareUp", label: "Largest increase in foreign-nationality share", field: "foreignShareChange5yPp", direction: "desc" as const, rateField: "foreignChange5y" },
  { id: "femaleShare", label: "Highest female share", field: "femaleShare", direction: "desc" as const, rateField: "female" },
  { id: "balanced", label: "Most gender-balanced", field: "genderBalance", direction: "asc" as const, rateField: "femaleShare" },
  { id: "covid", label: "COVID-era enrollment change (2019–2023)", field: "changeCovidPct", direction: "desc" as const, rateField: "changeCovid" },
] as const;

export type RankingModeId = (typeof RANKING_MODES)[number]["id"];

export const EXPLORER_SORTS = [
  { id: "largest", label: "Largest enrollment" },
  { id: "smallest", label: "Smallest enrollment" },
  { id: "az", label: "A–Z" },
  { id: "growth", label: "Highest 1-year growth" },
  { id: "decline", label: "Largest 1-year decline" },
  { id: "foreign", label: "Foreign-nationality share" },
  { id: "female", label: "Female share" },
] as const;
