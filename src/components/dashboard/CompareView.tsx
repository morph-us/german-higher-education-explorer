"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CompareLineChart } from "@/components/charts/Charts";
import { ChartFrame, Delta, Section } from "@/components/dashboard/ui";
import { calculateEnrollmentIndex, calculatePeak, calculatePercentChange, calculateShare, nYearPercent } from "@/lib/analytics";
import { CHART } from "@/lib/constants";
import { fetchProcessedJson } from "@/lib/data/load-client";
import { formatNumber, formatPct, normalizeSearch } from "@/lib/formatters";
import type { UniversityFile, UniversityIndexItem } from "@/lib/types";

const PALETTE = [CHART.total, CHART.foreign, CHART.german, CHART.female, CHART.male];

type Metric = "total" | "index" | "femaleShare" | "foreignShare" | "yoy";

export function CompareView({ universities }: { universities: UniversityIndexItem[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const codes = (params.get("universities") ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 5);
  const codesKey = codes.join(",");
  const [cache, setCache] = useState<Record<string, UniversityFile>>({});

  useEffect(() => {
    const needed = codesKey.split(",").filter(Boolean);
    const missing = needed.filter((code) => !cache[code]);
    if (missing.length === 0) return;
    let cancelled = false;
    void Promise.all(
      missing.map((code) => fetchProcessedJson<UniversityFile>(`universities/${code}.json`)),
    ).then((loaded) => {
      if (cancelled) return;
      setCache((prev) => {
        const next = { ...prev };
        for (const file of loaded) next[file.code] = file;
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
    // cache is read for missing keys; we only fetch codes not yet present
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codesKey]);

  const files = codes.map((code) => cache[code]).filter((file): file is UniversityFile => Boolean(file));
  const [q, setQ] = useState("");
  const [metric, setMetric] = useState<Metric>("index");

  function setCodes(next: string[]) {
    const unique = [...new Set(next)].slice(0, 5);
    const sp = new URLSearchParams(params.toString());
    if (unique.length) sp.set("universities", unique.join(","));
    else sp.delete("universities");
    router.replace(`/compare?${sp.toString()}`, { scroll: false });
  }

  const suggestions = useMemo(() => {
    const nq = normalizeSearch(q.trim());
    if (!nq) return [];
    return universities
      .filter(
        (u) =>
          !codes.includes(u.code) &&
          (normalizeSearch(u.name).includes(nq) || normalizeSearch(u.code).includes(nq)),
      )
      .slice(0, 8);
  }, [q, universities, codes]);

  const years = useMemo(() => {
    const set = new Set<number>();
    files.forEach((f) => f.series.forEach((s) => set.add(s.year)));
    return [...set].sort((a, b) => a - b);
  }, [files]);

  const chartData = useMemo(() => {
    return years.map((year) => {
      const row: Record<string, string | number | null> = {
        semester:
          files.map((f) => f.series.find((s) => s.year === year)?.semester).find(Boolean) ??
          String(year),
      };
      files.forEach((f) => {
        const obs = f.series.find((s) => s.year === year);
        const idx = calculateEnrollmentIndex(f.series.map((s) => s.total));
        const i = f.series.findIndex((s) => s.year === year);
        const prev = f.series.find((s) => s.year === year - 1);
        if (metric === "total") row[f.code] = obs?.total ?? null;
        else if (metric === "index") row[f.code] = i >= 0 ? idx[i] : null;
        else if (metric === "femaleShare") row[f.code] = calculateShare(obs?.female ?? null, obs?.total ?? null);
        else if (metric === "foreignShare") row[f.code] = calculateShare(obs?.foreign ?? null, obs?.total ?? null);
        else row[f.code] = calculatePercentChange(obs?.total ?? null, prev?.total ?? null);
      });
      return row;
    });
  }, [files, years, metric]);

  const yFormat = metric === "total" ? "number" : metric === "index" ? "index" : "pct";

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">Comparison</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight">Compare universities</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Select 2–5 institutions. Enrollment index is the default view so different-sized universities
          can be compared on relative growth rather than headcount.
        </p>
      </div>

      <div className="rounded-2xl border border-line bg-card p-4">
        <div className="flex flex-wrap gap-2">
          {files.map((f) => (
            <button
              key={f.code}
              type="button"
              className="rounded-full border border-line px-3 py-1 text-sm"
              onClick={() => setCodes(codes.filter((c) => c !== f.code))}
            >
              {f.name} ×
            </button>
          ))}
        </div>
        {codes.length < 5 ? (
          <div className="mt-3">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Add a university by name or code"
              className="w-full rounded-full border border-line bg-paper px-4 py-2 text-sm"
            />
            {suggestions.length > 0 ? (
              <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
                {suggestions.map((u) => (
                  <li key={u.code}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-accent-soft"
                      onClick={() => {
                        setCodes([...codes, u.code]);
                        setQ("");
                      }}
                    >
                      <span>{u.name}</span>
                      <span className="text-muted">{u.code}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">Maximum of five institutions.</p>
        )}
      </div>

      {files.length === 0 ? (
        <p className="text-muted">
          Add institutions to compare. Example: search for Universität Trier or paste{" "}
          <Link className="text-accent hover:underline" href="/compare?universities=HS1200">
            HS1200
          </Link>
          .
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 text-sm">
            {(
              [
                ["index", "Enrollment index"],
                ["total", "Total enrollment"],
                ["femaleShare", "Female share"],
                ["foreignShare", "Foreign-nationality share"],
                ["yoy", "Year-over-year growth"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMetric(id)}
                className={`rounded-full px-3 py-1 ${metric === id ? "bg-accent text-white dark:text-paper" : "border border-line"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <ChartFrame
            title="Comparison chart"
            description={
              metric === "index"
                ? "Each series starts at 100 in its first valid semester."
                : undefined
            }
            heightClass="h-96"
          >
            <CompareLineChart
              data={chartData}
              yFormat={yFormat}
              series={files.map((f, i) => ({
                key: f.code,
                label: f.name,
                color: PALETTE[i % PALETTE.length],
              }))}
            />
          </ChartFrame>

          <Section title="Summary" question="How do current levels and trajectories differ?">
            <div className="overflow-x-auto rounded-2xl border border-line bg-card">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="border-b border-line text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">University</th>
                    <th className="px-4 py-3 font-medium">Current students</th>
                    <th className="px-4 py-3 font-medium">Peak</th>
                    <th className="px-4 py-3 font-medium">Change from peak</th>
                    <th className="px-4 py-3 font-medium">5-year</th>
                    <th className="px-4 py-3 font-medium">10-year</th>
                    <th className="px-4 py-3 font-medium">Female %</th>
                    <th className="px-4 py-3 font-medium">Foreign nationality %</th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((f) => {
                    const latest = [...f.series].reverse().find((s) => s.total != null);
                    const peak = calculatePeak(f.series);
                    const year = latest?.year ?? 0;
                    return (
                      <tr key={f.code} className="border-b border-line last:border-0">
                        <td className="px-4 py-3">
                          <Link href={`/universities/${f.code}`} className="hover:text-accent">
                            {f.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3">{formatNumber(latest?.total ?? null)}</td>
                        <td className="px-4 py-3">
                          {formatNumber(peak?.enrollment ?? null)}
                          <div className="text-xs text-muted">{peak?.semester}</div>
                        </td>
                        <td className="px-4 py-3">
                          <Delta value={calculatePercentChange(latest?.total ?? null, peak?.enrollment ?? null)} />
                        </td>
                        <td className="px-4 py-3">
                          <Delta value={nYearPercent(f.series, year, 5)} />
                        </td>
                        <td className="px-4 py-3">
                          <Delta value={nYearPercent(f.series, year, 10)} />
                        </td>
                        <td className="px-4 py-3">
                          {formatPct(calculateShare(latest?.female ?? null, latest?.total ?? null))}
                        </td>
                        <td className="px-4 py-3">
                          {formatPct(calculateShare(latest?.foreign ?? null, latest?.total ?? null))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
