"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  EnrollmentLineChart,
  ShareAreaChart,
} from "@/components/charts/Charts";
import { ChartFrame, InsightList, KpiCard, OverlayToggles } from "@/components/dashboard/ui";
import { MinEnrollmentSelect, SemesterSelect } from "@/components/filters/Selects";
import { calculatePercentChange, calculateShare } from "@/lib/analytics";
import { CHART } from "@/lib/constants";
import { formatNumber, formatPct, formatSignedPct, normalizeSearch } from "@/lib/formatters";
import { nationalInsights } from "@/lib/insights";
import type {
  Metadata,
  NationalFile,
  SemesterFile,
  UniversityIndexItem,
} from "@/lib/types";
import { fetchProcessedJson } from "@/lib/data/load-client";

const emptyOverlays = { female: false, male: false, german: false, foreign: false };

export function OverviewDashboard({
  metadata,
  national,
  initialSemester,
  universities,
}: {
  metadata: Metadata;
  national: NationalFile;
  initialSemester: SemesterFile;
  universities: UniversityIndexItem[];
}) {
  const [year, setYear] = useState(metadata.latestYear);
  const [semester, setSemester] = useState(initialSemester);
  const [overlays, setOverlays] = useState(emptyOverlays);
  const [query, setQuery] = useState("");
  const [minSize, setMinSize] = useState(1000);
  const [shareMode, setShareMode] = useState<"absolute" | "percent">("percent");

  async function onYearChange(next: number) {
    setYear(next);
    if (next === initialSemester.year) {
      setSemester(initialSemester);
      return;
    }
    const data = await fetchProcessedJson<SemesterFile>(`semesters/${next}.json`);
    setSemester(data);
  }

  const selected = national.series.find((s) => s.year === year);
  const prev = national.series.find((s) => s.year === year - 1);
  const yoy = calculatePercentChange(selected?.total ?? null, prev?.total ?? null);

  const trendData = useMemo(
    () =>
      national.series.map((s) => ({
        semester: s.semester,
        total: s.total,
        female: overlays.female ? s.female : undefined,
        male: overlays.male ? s.male : undefined,
        german: overlays.german ? s.german : undefined,
        foreign: overlays.foreign ? s.foreign : undefined,
        femaleShare: calculateShare(s.female, s.total),
        maleShare: calculateShare(s.male, s.total),
        germanShare: calculateShare(s.german, s.total),
        foreignShare: calculateShare(s.foreign, s.total),
      })),
    [national.series, overlays],
  );

  const reporting = semester.institutions.filter((i) => i.total != null);
  const sized = reporting.filter((i) => (i.total ?? 0) >= minSize);
  const largest = [...reporting].sort((a, b) => (b.total ?? -1) - (a.total ?? -1)).slice(0, 8);
  const growing = [...sized]
    .filter((i) => i.change1yPct != null)
    .sort((a, b) => (b.change1yPct ?? -Infinity) - (a.change1yPct ?? -Infinity))
    .slice(0, 5);
  const declining = [...sized]
    .filter((i) => i.change1yPct != null)
    .sort((a, b) => (a.change1yPct ?? Infinity) - (b.change1yPct ?? Infinity))
    .slice(0, 5);

  const matches = useMemo(() => {
    const q = normalizeSearch(query.trim());
    if (!q) return [];
    return universities
      .filter(
        (u) =>
          normalizeSearch(u.name).includes(q) || normalizeSearch(u.code).includes(q),
      )
      .slice(0, 8);
  }, [query, universities]);

  const series = [
    { key: "total", label: "Total students", color: CHART.total },
    ...(overlays.female ? [{ key: "female", label: "Female", color: CHART.female }] : []),
    ...(overlays.male ? [{ key: "male", label: "Male", color: CHART.male }] : []),
    ...(overlays.german ? [{ key: "german", label: "German nationality", color: CHART.german }] : []),
    ...(overlays.foreign ? [{ key: "foreign", label: "Foreign nationality", color: CHART.foreign }] : []),
  ];

  return (
    <div className="space-y-12">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.18em] text-muted">
            Destatis · Table 21311-0002
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
            German Higher Education Explorer
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Explore 28 years of enrollment and demographic change across German
            higher-education institutions.
          </p>
        </div>
        <SemesterSelect semesters={metadata.semesters} year={year} onChange={onYearChange} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total students"
          value={formatNumber(selected?.total ?? null)}
          hint={selected?.semester}
        />
        <KpiCard
          label="Reporting institutions"
          value={formatNumber(selected?.reportingInstitutions ?? null)}
          hint="Institutions with non-missing enrollment"
        />
        <KpiCard
          label="Female share"
          value={formatPct(calculateShare(selected?.female ?? null, selected?.total ?? null))}
          hint={`Male ${formatPct(calculateShare(selected?.male ?? null, selected?.total ?? null))}`}
        />
        <KpiCard
          label="Foreign nationality"
          value={formatPct(calculateShare(selected?.foreign ?? null, selected?.total ?? null))}
          hint={`German nationality ${formatPct(calculateShare(selected?.german ?? null, selected?.total ?? null))}`}
        />
        <KpiCard
          label="Year-over-year change"
          value={formatSignedPct(yoy)}
          hint={prev ? `Compared with ${prev.semester}` : "No previous semester"}
        />
      </div>

      <ChartFrame
        title="National enrollment trend"
        description="How has German higher-education enrollment changed since 1998? Optional lines are comparison series, not stacked components of the total."
        heightClass="h-96"
      >
        <div className="mb-3">
          <OverlayToggles value={overlays} onChange={setOverlays} />
        </div>
        <EnrollmentLineChart data={trendData} series={series} />
      </ChartFrame>

      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl">Composition over time</h2>
        <div className="flex rounded-full border border-line bg-card p-1 text-sm">
          <button
            className={`rounded-full px-3 py-1 ${shareMode === "percent" ? "bg-accent text-white dark:text-paper" : ""}`}
            onClick={() => setShareMode("percent")}
          >
            Share
          </button>
          <button
            className={`rounded-full px-3 py-1 ${shareMode === "absolute" ? "bg-accent text-white dark:text-paper" : ""}`}
            onClick={() => setShareMode("absolute")}
          >
            Absolute
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartFrame
          title="Sex composition"
          description="Female share = female / total × 100, using nationality = Total rows only."
        >
          <ShareAreaChart
            percent={shareMode === "percent"}
            data={trendData.map((r) => ({
              semester: r.semester,
              Female: shareMode === "percent" ? r.femaleShare : r.female,
              Male: shareMode === "percent" ? r.maleShare : r.male,
            }))}
            areas={[
              { key: "Female", label: "Female", color: CHART.female },
              { key: "Male", label: "Male", color: CHART.male },
            ]}
          />
        </ChartFrame>
        <ChartFrame
          title="Nationality composition"
          description="This is a Destatis nationality classification, not a measure of international mobility or country of origin."
        >
          <ShareAreaChart
            percent={shareMode === "percent"}
            data={trendData.map((r) => ({
              semester: r.semester,
              German: shareMode === "percent" ? r.germanShare : r.german,
              Foreign: shareMode === "percent" ? r.foreignShare : r.foreign,
            }))}
            areas={[
              { key: "German", label: "German nationality", color: CHART.german },
              { key: "Foreign", label: "Foreign nationality", color: CHART.foreign },
            ]}
          />
        </ChartFrame>
      </div>

      <section>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">
          Which universities are largest right now?
        </p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-2xl">Largest universities</h2>
          <MinEnrollmentSelect value={minSize} onChange={setMinSize} />
        </div>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">University</th>
                <th className="px-4 py-3 font-medium">Students</th>
                <th className="px-4 py-3 font-medium">Female</th>
                <th className="px-4 py-3 font-medium">Foreign nationality</th>
                <th className="px-4 py-3 font-medium">1-year</th>
              </tr>
            </thead>
            <tbody>
              {largest.map((row) => (
                <tr key={row.code} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <Link className="hover:text-accent" href={`/universities/${row.code}`}>
                      {row.name}
                    </Link>
                    <div className="text-xs text-muted">{row.code}</div>
                  </td>
                  <td className="px-4 py-3">{formatNumber(row.total)}</td>
                  <td className="px-4 py-3">{formatPct(row.femaleShare)}</td>
                  <td className="px-4 py-3">{formatPct(row.foreignShare)}</td>
                  <td className="px-4 py-3">{formatSignedPct(row.change1yPct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <MiniList
          title="Fastest 1-year growth"
          question="Which universities are growing?"
          rows={growing}
          field="change1yPct"
        />
        <MiniList
          title="Largest 1-year decline"
          question="Which universities are shrinking?"
          rows={declining}
          field="change1yPct"
        />
      </div>

      <section>
        <h2 className="font-serif text-2xl">Search for a university</h2>
        <p className="mt-1 text-sm text-muted">
          Search by name or Destatis institution code, for example Universität Trier or HS1200.
        </p>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="University name or code"
          className="mt-4 w-full rounded-2xl border border-line bg-card px-4 py-3"
        />
        {matches.length > 0 ? (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
            {matches.map((u) => (
              <li key={u.code}>
                <Link
                  href={`/universities/${u.code}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-accent-soft"
                >
                  <span>{u.name}</span>
                  <span className="text-sm text-muted">{u.code}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-3 text-sm">
          <Link href="/universities" className="text-accent hover:underline">
            Open the full university explorer
          </Link>
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl">National observations</h2>
        <p className="mt-1 text-sm text-muted">
          Generated from the processed time series with fixed rules — not from a language model.
        </p>
        <div className="mt-4">
          <InsightList items={nationalInsights(national.series)} />
        </div>
      </section>

      <p className="text-sm text-muted">
        See the <Link href="/methodology" className="text-accent hover:underline">methodology</Link> for
        formulas, missing-value rules, and what this dataset cannot show.
      </p>
    </div>
  );
}

function MiniList({
  title,
  question,
  rows,
  field,
}: {
  title: string;
  question: string;
  rows: SemesterFile["institutions"];
  field: "change1yPct";
}) {
  return (
    <section>
      <p className="text-xs uppercase tracking-[0.16em] text-muted">{question}</p>
      <h2 className="mt-1 font-serif text-2xl">{title}</h2>
      <p className="mt-1 text-xs text-muted">Minimum enrollment filter applied. Missing values excluded.</p>
      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
        {rows.map((row) => (
          <li key={row.code} className="flex items-center justify-between gap-4 px-4 py-3">
            <Link href={`/universities/${row.code}`} className="hover:text-accent">
              {row.name}
            </Link>
            <span className="shrink-0 text-sm">{formatSignedPct(row[field])}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
