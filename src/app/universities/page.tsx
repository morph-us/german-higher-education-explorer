import { Suspense } from "react";
import { UniversityExplorer } from "@/components/dashboard/UniversityExplorer";
import { readProcessedJson } from "@/lib/data/load-server";
import type { Metadata, SemesterFile, UniversityIndexItem } from "@/lib/types";

export const metadata = {
  title: "Universities",
};

export default function UniversitiesPage() {
  const meta = readProcessedJson<Metadata>("metadata.json");
  const universities = readProcessedJson<UniversityIndexItem[]>("universities.json");
  const initialSemester = readProcessedJson<SemesterFile>(
    `semesters/${meta.latestYear}.json`,
  );

  return (
    <Suspense fallback={<p className="text-muted">Loading directory…</p>}>
      <UniversityExplorer
        metadata={meta}
        universities={universities}
        initialSemester={initialSemester}
      />
    </Suspense>
  );
}
