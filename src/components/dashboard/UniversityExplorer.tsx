"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Delta } from "@/components/dashboard/ui";
import { MinEnrollmentSelect, SemesterSelect } from "@/components/filters/Selects";
import { EXPLORER_SORTS } from "@/lib/constants";
import { formatNumber, formatPct, normalizeSearch } from "@/lib/formatters";
import type { Metadata, SemesterFile, UniversityIndexItem } from "@/lib/types";
import { fetchProcessedJson } from "@/lib/data/load-client";

export function UniversityExplorer({
  metadata,
  universities,
  initialSemester,
}: {
  metadata: Metadata;
  universities: UniversityIndexItem[];
  initialSemester: SemesterFile;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const year = Number(params.get("year") ?? metadata.latestYear);
  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "largest";
  const min = Number(params.get("min") ?? 0);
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
    Object.entries(next).forEach(([k, v]) => {
      if (v === "" || v === 0 && k === "min") sp.delete(k);
      else sp.set(k, String(v));
    });
    router.replace(`/universities?${sp.toString()}`, { scroll: false });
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

  const byCode = useMemo(() => {
    const map = new Map(semester.institutions.map((i) => [i.code, i]));
    return map;
  }, [semester]);

  const rows = useMemo(() => {
    const nq = normalizeSearch(q.trim());
    const filtered = universities.filter((u) => {
      if (nq && !normalizeSearch(u.name).includes(nq) && !normalizeSearch(u.code).includes(nq)) {
        return false;
      }
      const inst = byCode.get(u.code);
      if (min > 0 && (inst?.total == null || inst.total < min)) return false;
      return true;
    });

    const metric = (code: string) => byCode.get(code);
    filtered.sort((a, b) => {
      const ia = metric(a.code);
      const ib = metric(b.code);
      switch (sort) {
        case "smallest":
          return (ia?.total ?? Infinity) - (ib?.total ?? Infinity);
        case "az":
          return a.name.localeCompare(b.name, "de");
        case "growth":
          return (ib?.change1yPct ?? -Infinity) - (ia?.change1yPct ?? -Infinity);
        case "decline":
          return (ia?.change1yPct ?? Infinity) - (ib?.change1yPct ?? Infinity);
        case "foreign":
          return (ib?.foreignShare ?? -Infinity) - (ia?.foreignShare ?? -Infinity);
        case "female":
          return (ib?.femaleShare ?? -Infinity) - (ia?.femaleShare ?? -Infinity);
        default:
          return (ib?.total ?? -1) - (ia?.total ?? -1);
      }
    });
    return filtered;
  }, [universities, q, sort, min, byCode]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">Directory</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight">University explorer</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Search Destatis institution names and codes. Sorting uses the selected winter semester.
          Percentage ranks apply a minimum-enrollment filter so tiny campuses do not dominate.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-line bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          <span className="text-muted">Search</span>
          <input
            value={q}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Universität Trier, Technische Universität Dresden, HS1200"
            className="rounded-full border border-line bg-paper px-3 py-2"
          />
        </label>
        <SemesterSelect
          semesters={metadata.semesters}
          year={year}
          onChange={(y) => {
            void ensureYear(y);
            update({ year: y });
          }}
        />
        <MinEnrollmentSelect
          value={min}
          onChange={(v) => update({ min: v })}
        />
        <label className="flex flex-col gap-1 text-sm sm:col-span-2 lg:col-span-1">
          <span className="text-muted">Sort</span>
          <select
            className="rounded-full border border-line bg-paper px-3 py-2 text-sm"
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
          >
            {EXPLORER_SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-sm text-muted">
        {rows.length.toLocaleString("en-US")} institutions · {semester.semester}
      </p>

      <div className="overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full min-w-[52rem] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">University</th>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Students</th>
              <th className="px-4 py-3 font-medium">1-year</th>
              <th className="px-4 py-3 font-medium">Female</th>
              <th className="px-4 py-3 font-medium">Foreign nationality</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 250).map((u) => {
              const inst = byCode.get(u.code);
              return (
                <tr key={u.code} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <Link className="hover:text-accent" href={`/universities/${u.code}`}>
                      {u.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted">{u.code}</td>
                  <td className="px-4 py-3">{formatNumber(inst?.total ?? null)}</td>
                  <td className="px-4 py-3">
                    <Delta value={inst?.change1yPct} />
                  </td>
                  <td className="px-4 py-3">{formatPct(inst?.femaleShare ?? null)}</td>
                  <td className="px-4 py-3">{formatPct(inst?.foreignShare ?? null)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > 250 ? (
        <p className="text-sm text-muted">Showing the first 250 matches. Narrow the search to see the rest.</p>
      ) : null}
    </div>
  );
}
