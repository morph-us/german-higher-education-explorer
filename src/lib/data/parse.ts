import type { MetricKey } from "@/lib/types";

export interface ParsedTime {
  year: number;
  semester: string;
}

export function parseTime(time: string): ParsedTime {
  const match = /^(\d{4})-10P6M$/.exec(time.trim());
  if (!match) {
    throw new Error(`Unrecognized Destatis time value: ${time}`);
  }
  const year = Number(match[1]);
  const nextTwo = String((year + 1) % 100).padStart(2, "0");
  return { year, semester: `WS ${year}/${nextTwo}` };
}

/** Treat "-" and empty strings as unavailable, never as zero. */
export function parseValue(raw: string | undefined | null): number | null {
  if (raw == null) return null;
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === "-") return null;
  const n = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(n)) return null;
  return n;
}

export function parseNationality(
  code: string,
  label: string,
): "total" | "german" | "foreign" | null {
  const c = code.trim();
  const l = label.trim();
  if (c === "NATD" || l === "Germans") return "german";
  if (c === "NATA" || l === "Foreigners") return "foreign";
  if (l === "Total" || (c === "" && l === "")) return "total";
  return null;
}

export function parseSex(
  code: string,
  label: string,
): "total" | "male" | "female" | null {
  const c = code.trim();
  const l = label.trim();
  if (c === "GESM" || l === "Male") return "male";
  if (c === "GESW" || l === "Female") return "female";
  if (l === "Total" || (c === "" && l === "")) return "total";
  return null;
}

/**
 * Map a nationality × sex combination to a single metric field.
 * Totals and breakdowns are stored separately so they are never summed together.
 */
export function classifyCombo(
  nationality: "total" | "german" | "foreign",
  sex: "total" | "male" | "female",
): MetricKey {
  if (nationality === "total" && sex === "total") return "total";
  if (nationality === "total" && sex === "female") return "female";
  if (nationality === "total" && sex === "male") return "male";
  if (nationality === "german" && sex === "total") return "german";
  if (nationality === "foreign" && sex === "total") return "foreign";
  if (nationality === "german" && sex === "female") return "germanFemale";
  if (nationality === "german" && sex === "male") return "germanMale";
  if (nationality === "foreign" && sex === "female") return "foreignFemale";
  return "foreignMale";
}

export interface RawFlatRow {
  time?: string;
  "2_variable_attribute_code"?: string;
  "2_variable_attribute_label"?: string;
  "3_variable_attribute_code"?: string;
  "3_variable_attribute_label"?: string;
  "4_variable_attribute_code"?: string;
  "4_variable_attribute_label"?: string;
  value?: string;
  value_q?: string;
}

export interface IngestedCell {
  code: string;
  name: string;
  year: number;
  semester: string;
  metric: MetricKey;
  value: number | null;
  quality: string;
}

export function ingestRow(row: RawFlatRow): IngestedCell | null {
  const time = row.time ?? "";
  const code = (row["4_variable_attribute_code"] ?? "").trim();
  const name = (row["4_variable_attribute_label"] ?? "").trim();
  if (!time || !code) return null;

  const nationality = parseNationality(
    row["2_variable_attribute_code"] ?? "",
    row["2_variable_attribute_label"] ?? "",
  );
  const sex = parseSex(
    row["3_variable_attribute_code"] ?? "",
    row["3_variable_attribute_label"] ?? "",
  );
  if (!nationality || !sex) return null;

  const { year, semester } = parseTime(time);
  return {
    code,
    name,
    year,
    semester,
    metric: classifyCombo(nationality, sex),
    value: parseValue(row.value),
    quality: (row.value_q ?? "").trim(),
  };
}
