import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  calculateCAGR,
  calculateChange,
  calculateEnrollmentIndex,
  calculatePeak,
  calculatePercentChange,
  calculatePercentagePointChange,
  calculatePercentile,
  calculateShare,
  calculateVolatility,
  euclideanDistance,
  findSimilarUniversities,
  zScores,
} from "@/lib/analytics";
import { ingestRow, parseTime, parseValue } from "@/lib/data/parse";
import { processRows } from "@/lib/data/process";
import type { RawFlatRow } from "@/lib/data/parse";

function loadFixture(): RawFlatRow[] {
  const csv = readFileSync(
    join(process.cwd(), "data/fixtures/sample.csv"),
    "utf8",
  );
  return parse(csv, {
    delimiter: ";",
    columns: true,
    bom: true,
    skip_empty_lines: true,
  }) as RawFlatRow[];
}

describe("parseTime", () => {
  it("converts Destatis winter-semester codes", () => {
    expect(parseTime("2025-10P6M")).toEqual({ year: 2025, semester: "WS 2025/26" });
    expect(parseTime("1998-10P6M")).toEqual({ year: 1998, semester: "WS 1998/99" });
    expect(parseTime("1999-10P6M")).toEqual({ year: 1999, semester: "WS 1999/00" });
  });
});

describe("parseValue", () => {
  it("treats dash as unavailable, not zero", () => {
    expect(parseValue("-")).toBeNull();
    expect(parseValue("")).toBeNull();
    expect(parseValue("0")).toBe(0);
    expect(parseValue("10311")).toBe(10311);
  });
});

describe("CSV fixture parser", () => {
  it("does not double-count totals and breakdowns", () => {
    const rows = loadFixture();
    const result = processRows(rows);
    const testUni = result.universities.find((u) => u.code === "HS9999")!;
    const y2020 = testUni.series.find((s) => s.year === 2020)!;
    const y2021 = testUni.series.find((s) => s.year === 2021)!;

    expect(y2020.total).toBe(1000);
    expect(y2020.female).toBe(600);
    expect(y2020.male).toBe(400);
    expect(y2020.german).toBe(800);
    expect(y2020.foreign).toBe(200);
    expect(y2020.germanFemale).toBe(500);
    expect(y2020.germanMale).toBe(300);
    expect(y2020.foreignFemale).toBe(100);
    expect(y2020.foreignMale).toBe(100);
    expect(y2021.total).toBe(1100);

    const summedRows = rows
      .filter((r) => r["4_variable_attribute_code"] === "HS9999" && r.time === "2020-10P6M")
      .reduce((acc, r) => acc + Number(r.value), 0);
    expect(summedRows).toBe(4000);
    expect(y2020.total).not.toBe(summedRows);
  });

  it("keeps missing values as null", () => {
    const result = processRows(loadFixture());
    const missing = result.universities.find((u) => u.code === "HS8888")!;
    const y2021 = missing.series.find((s) => s.year === 2021)!;
    expect(y2021.total).toBeNull();
  });

  it("aggregates national totals without double counting", () => {
    const result = processRows(loadFixture());
    const y2020 = result.national.find((n) => n.year === 2020)!;
    expect(y2020.total).toBe(1050);
    expect(y2020.reportingInstitutions).toBe(2);
  });
});

describe("ingestRow combo mapping", () => {
  it("maps German women to germanFemale", () => {
    const cell = ingestRow({
      time: "2025-10P6M",
      "2_variable_attribute_code": "NATD",
      "2_variable_attribute_label": "Germans",
      "3_variable_attribute_code": "GESW",
      "3_variable_attribute_label": "Female",
      "4_variable_attribute_code": "HS1200",
      "4_variable_attribute_label": "Universität Trier",
      value: "996",
    });
    expect(cell?.metric).toBe("germanFemale");
    expect(cell?.value).toBe(996);
  });
});

describe("share and change", () => {
  it("calculates shares and refuses a zero denominator", () => {
    expect(calculateShare(600, 1000)).toBe(60);
    expect(calculateShare(600, 0)).toBeNull();
    expect(calculateShare(null, 1000)).toBeNull();
  });

  it("calculates absolute and percent change", () => {
    expect(calculateChange(1100, 1000)).toBe(100);
    expect(calculatePercentChange(1100, 1000)).toBeCloseTo(10);
    expect(calculatePercentChange(1100, 0)).toBeNull();
    expect(calculatePercentChange(1100, null)).toBeNull();
  });

  it("distinguishes percentage-point change from percent change", () => {
    expect(calculatePercentagePointChange(18, 10)).toBe(8);
    expect(calculatePercentChange(18, 10)).toBeCloseTo(80);
  });
});

describe("CAGR", () => {
  it("returns the annualized rate", () => {
    const cagr = calculateCAGR(12100, 10000, 2);
    expect(cagr).toBeCloseTo(0.1);
  });

  it("is null when the base is missing or zero", () => {
    expect(calculateCAGR(100, 0, 5)).toBeNull();
    expect(calculateCAGR(100, null, 5)).toBeNull();
  });
});

describe("peak and index", () => {
  it("finds historical peak", () => {
    const peak = calculatePeak([
      { year: 2010, semester: "WS 2010/11", total: 100 },
      { year: 2012, semester: "WS 2012/13", total: 150 },
      { year: 2020, semester: "WS 2020/21", total: 120 },
      { year: 2021, semester: "WS 2021/22", total: null },
    ]);
    expect(peak).toEqual({
      enrollment: 150,
      year: 2012,
      semester: "WS 2012/13",
    });
  });

  it("indexes the first valid observation to 100", () => {
    const idx = calculateEnrollmentIndex([200, 220, null, 100]);
    expect(idx[0]).toBe(100);
    expect(idx[1]).toBeCloseTo(110);
    expect(idx[2]).toBeNull();
    expect(idx[3]).toBe(50);
  });
});

describe("volatility and similarity", () => {
  it("needs sufficient YoY history", () => {
    expect(
      calculateVolatility([{ total: 100 }, { total: 110 }, { total: 90 }]),
    ).toBeNull();
  });

  it("computes z-scores and Euclidean neighbors", () => {
    const z = zScores([1, 2, 3]);
    expect(z[1]).toBeCloseTo(0);
    expect(euclideanDistance([0, 0], [3, 4])).toBe(5);

    const similar = findSimilarUniversities("a", [
      { code: "a", vector: [1, 0, 0, 0, 0, 0, 0] },
      { code: "b", vector: [1.1, 0, 0, 0, 0, 0, 0] },
      { code: "c", vector: [9, 9, 9, 9, 9, 9, 9] },
      { code: "d", vector: [1.2, 0.1, 0, 0, 0, 0, 0] },
      { code: "e", vector: [0.9, 0, 0, 0, 0, 0, 0] },
      { code: "f", vector: [1, 0.2, 0, 0, 0, 0, 0] },
      { code: "g", vector: [null, 0, 0, 0, 0, 0, 0] },
    ]);
    expect(similar).toHaveLength(5);
    expect(similar[0].code).toMatch(/b|e/);
    expect(similar.find((s) => s.code === "g")).toBeUndefined();
  });
});

describe("percentile", () => {
  it("excludes missing values", () => {
    expect(calculatePercentile(10, [null, 5, 10, 20])).toBeCloseTo(200 / 3);
    expect(calculatePercentile(null, [1, 2, 3])).toBeNull();
  });
});
