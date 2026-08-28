import { Suspense } from "react";
import { CompareView } from "@/components/dashboard/CompareView";
import { readProcessedJson } from "@/lib/data/load-server";
import type { UniversityIndexItem } from "@/lib/types";

export const metadata = {
  title: "Compare",
};

export default function ComparePage() {
  const universities = readProcessedJson<UniversityIndexItem[]>("universities.json");
  return (
    <Suspense fallback={<p className="text-muted">Loading comparison…</p>}>
      <CompareView universities={universities} />
    </Suspense>
  );
}
