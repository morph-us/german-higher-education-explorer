#!/usr/bin/env tsx
import { createReadStream } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parse } from "csv-parse";
import { EnrollmentBuilder } from "../src/lib/data/process";
import type { RawFlatRow as Row } from "../src/lib/data/parse";
import type { Metadata } from "../src/lib/types";

const ROOT = process.cwd();
const CSV_PATH = join(ROOT, "data/raw/21311-0002_en_flat.csv");
const OUT_DIR = join(ROOT, "public/data");
const FORCE = process.argv.includes("--force");

async function isFresh(): Promise<boolean> {
  if (FORCE) return false;
  try {
    const csv = await stat(CSV_PATH);
    const meta = await stat(join(OUT_DIR, "metadata.json"));
    return meta.mtimeMs >= csv.mtimeMs;
  } catch {
    return false;
  }
}

async function ingestCsv(path: string): Promise<EnrollmentBuilder> {
  const builder = new EnrollmentBuilder();
  const parser = createReadStream(path).pipe(
    parse({
      delimiter: ";",
      columns: true,
      bom: true,
      skip_empty_lines: true,
      relax_quotes: true,
      relax_column_count: true,
    }),
  );
  for await (const record of parser) {
    builder.addRow(record as Row);
  }
  return builder;
}

async function writeJson(relative: string, data: unknown) {
  const path = join(OUT_DIR, relative);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(data), "utf8");
}

async function main() {
  if (await isFresh()) {
    console.log("Processed data is up to date; skipping CSV parse.");
    return;
  }

  console.log(`Reading ${CSV_PATH}`);
  const started = Date.now();
  const builder = await ingestCsv(CSV_PATH);
  const result = builder.finalize();
  console.log(
    `Parsed ${result.rowCount.toLocaleString("en-US")} rows in ${((Date.now() - started) / 1000).toFixed(1)}s`,
  );
  const years = result.national.map((n) => n.year);
  const firstYear = years[0];
  const lastYear = years[years.length - 1];
  const latest = result.national[result.national.length - 1];

  const metadata: Metadata = {
    source: {
      agency: "Statistisches Bundesamt (Destatis)",
      platform: "GENESIS-Online",
      statistics: "Statistics of students",
      table: "21311-0002",
      tableTitle: "Students, by sex, nationality and institutions of higher education",
    },
    generatedAt: new Date().toISOString(),
    csvPath: "data/raw/21311-0002_en_flat.csv",
    rowCount: result.rowCount,
    institutionCount: result.index.length,
    semesterCount: result.semesters.length,
    firstYear,
    lastYear,
    latestYear: lastYear,
    latestSemester: latest.semester,
    semesters: result.national.map((n) => ({ year: n.year, semester: n.semester })),
    qualityFlags: result.qualityFlags,
    validation: {
      maleFemaleTotalMismatches: result.maleFemaleTotalMismatches,
      germanForeignTotalMismatches: result.germanForeignTotalMismatches,
      dashValueCount: result.dashValueCount,
      numericValueCount: result.numericValueCount,
    },
  };

  await mkdir(join(OUT_DIR, "universities"), { recursive: true });
  await mkdir(join(OUT_DIR, "semesters"), { recursive: true });

  await writeJson("metadata.json", metadata);
  await writeJson("national.json", { series: result.national });
  await writeJson("universities.json", result.index);
  await writeJson("features.json", result.features);

  await Promise.all(
    result.semesters.map((s) => writeJson(`semesters/${s.year}.json`, s)),
  );
  await Promise.all(
    result.universities.map((u) => writeJson(`universities/${u.code}.json`, u)),
  );

  console.log(
    `Wrote ${result.index.length} universities, ${result.semesters.length} semester snapshots, ${result.national.length} national observations.`,
  );
  console.log(
    `Validation: male+female mismatches=${result.maleFemaleTotalMismatches}, german+foreign mismatches=${result.germanForeignTotalMismatches}`,
  );
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
