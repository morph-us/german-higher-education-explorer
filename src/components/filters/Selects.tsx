"use client";

import type { SemesterRef } from "@/lib/types";
import { selectClassName } from "@/components/dashboard/ui";
import { MIN_ENROLLMENT_OPTIONS } from "@/lib/types";
import { formatNumber } from "@/lib/formatters";

export function SemesterSelect({
  semesters,
  year,
  onChange,
  id = "semester",
}: {
  semesters: SemesterRef[];
  year: number;
  onChange: (year: number) => void;
  id?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted">Semester</span>
      <select
        id={id}
        className={selectClassName()}
        value={year}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {semesters
          .slice()
          .reverse()
          .map((s) => (
            <option key={s.year} value={s.year}>
              {s.semester}
            </option>
          ))}
      </select>
    </label>
  );
}

export function MinEnrollmentSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted">Minimum enrollment</span>
      <select
        className={selectClassName()}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {MIN_ENROLLMENT_OPTIONS.map((n) => (
          <option key={n} value={n}>
            {n === 0 ? "All" : `${formatNumber(n)}+`}
          </option>
        ))}
      </select>
    </label>
  );
}
