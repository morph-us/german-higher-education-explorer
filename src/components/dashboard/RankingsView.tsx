"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { MinEnrollmentSelect, SemesterSelect } from "@/components/filters/Selects";
import { RANKING_MODES, type RankingModeId } from "@/lib/constants";
import { fetchProcessedJson } from "@/lib/data/load-client";
import { formatNumber, formatPct, formatPp, formatSignedPct } from "@/lib/formatters";
import type { Metadata, SemesterFile, SemesterInstitution } from "@/lib/types";

export function RankingsView({
  metadata,
  initialSemester,
}: {
  metadata: Metadata;
  initialSemester: SemesterFile;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const year = Number(params.get("year") ?? metadata.latestYear);
  const mode = (params.get("mode") ?? "largest") as RankingModeId;
  const top = Number(params.get("top") ?? 25);
  const min = Number(params.get("min") ?? 1000);
  const [semester, setSemester] = useState(initialSemester);
  const [loadedYear, setLoadedYear] = useState(initialSemester.year);

  async function ensureYear(next: number) {
    if (next === loadedYear) return;
    const data = await fetchProcessedJson<SemesterFile>(`semesters/${next}.json`);
    setSemester(data);
    setLoadedYear(next);
  }

  function update(next: Record<string, string | number>) {
    const sp = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([k, v]) => sp.set(k, String(v)));
    router.replace(`/rankings?${sp.toString()}`, { scroll: false });
  }

  useEffect(() => {
    if (year === loadedYear) return;
    let cancelled = false;
    void fetchProcessedJson<SemesterFile>(`semesters/${year}.json`).then((data) => {
      if (cancelled) return;
      setSemester(data);
      setLoadedYear(year);
    });
    return () => {
      cancelled = true;
    };
  }, [year, loadedYear]);

  const spec = RANKING_MODES.find((m) => m.id === mode) ?? RANKING_MODES[0];

  const ranked = semester.institutions
    .filter((row) => row.total != null && row.total >= min)
    .map((row) => ({
      ...row,
      genderBalance:
        row.femaleShare == null ? null : Math.abs(row.femaleShare - 50),
    }))
    .filter((row) => {
      const value = (row as unknown as Record<string, number | null>)[spec.field];
      return value != null;
    })
    .sort((a, b) => {
      const va = (a as unknown as Record<string, number | null>)[spec.field] as number;
      const vb = (b as unknown as Record<string, number | null>)[spec.field] as number;
      return spec.direction === "desc" ? vb - va : va - vb;
    })
    .slice(0, top);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">Rankings</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight">University rankings</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Rankings use the selected winter semester and exclude missing values. Share-based lists
          apply a minimum enrollment threshold. Foreign-nationality share increases are shown in
          percentage points, not percent.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-line bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <SemesterSelect
          semesters={metadata.semesters}
          year={year}
          onChange={(y) => {
            void ensureYear(y);
            update({ year: y });
          }}
        />
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          <span className="text-muted">Ranking</span>
          <select
            className="rounded-full border border-line bg-paper px-3 py-2 text-sm"
            value={mode}
            onChange={(e) => update({ mode: e.target.value })}
          >
            {RANKING_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <MinEnrollmentSelect value={min} onChange={(v) => update({ min: v })} />
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Show</span>
          <select
            className="rounded-full border border-line bg-paper px-3 py-2 text-sm"
            value={top}
            onChange={(e) => update({ top: Number(e.target.value) })}
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                Top {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      {mode === "covid" ? (
        <p className="rounded-2xl border border-line bg-accent-soft px-4 py-3 text-sm">
          COVID-era change is the observed difference between WS 2019/20 and WS 2023/24. It is not
          evidence that COVID caused the change.
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">University</th>
              <th className="px-4 py-3 font-medium">Students</th>
              <th className="px-4 py-3 font-medium">Metric</th>
              <th className="px-4 py-3 font-medium">Related value</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((row, i) => (
              <tr key={row.code} className="border-b border-line last:border-0">
                <td className="px-4 py-3 text-muted">{i + 1}</td>
                <td className="px-4 py-3">
                  <Link href={`/universities/${row.code}`} className="hover:text-accent">
                    {row.name}
                  </Link>
                  <div className="text-xs text-muted">{row.code}</div>
                </td>
                <td className="px-4 py-3">{formatNumber(row.total)}</td>
                <td className="px-4 py-3">{formatMetric(spec.field, row)}</td>
                <td className="px-4 py-3">{relatedValue(spec.rateField, row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatMetric(field: string, row: SemesterInstitution & { genderBalance?: number | null }) {
  const value = (row as unknown as Record<string, number | null>)[field];
  if (field.endsWith("Pct") || field === "femaleShare" || field === "foreignShare") {
    return field.endsWith("Pp") || field.includes("ShareChange")
      ? formatPp(value)
      : field.endsWith("Pct")
        ? formatSignedPct(value)
        : formatPct(value);
  }
  if (field === "genderBalance") return value == null ? "No data" : `${value.toFixed(1)} pp from 50%`;
  if (field === "foreignShareChange5yPp" || field === "femaleShareChange5yPp") return formatPp(value);
  return formatNumber(value);
}

function relatedValue(field: string | null, row: SemesterInstitution) {
  if (!field) return "—";
  const value = (row as unknown as Record<string, number | null>)[field];
  if (field.endsWith("Pct") || field.includes("Share")) return formatPct(value);
  return formatNumber(value);
}
