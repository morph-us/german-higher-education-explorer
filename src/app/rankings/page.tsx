import { Suspense } from "react";
import { RankingsView } from "@/components/dashboard/RankingsView";
import { readProcessedJson } from "@/lib/data/load-server";
import type { Metadata, SemesterFile } from "@/lib/types";

export const metadata = {
  title: "Rankings",
};

export default function RankingsPage() {
  const meta = readProcessedJson<Metadata>("metadata.json");
  const initialSemester = readProcessedJson<SemesterFile>(
    `semesters/${meta.latestYear}.json`,
  );
  return (
    <Suspense fallback={<p className="text-muted">Loading rankings…</p>}>
      <RankingsView metadata={meta} initialSemester={initialSemester} />
    </Suspense>
  );
}
