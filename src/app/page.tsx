import { OverviewDashboard } from "@/components/dashboard/OverviewDashboard";
import { readProcessedJson } from "@/lib/data/load-server";
import type { Metadata, NationalFile, SemesterFile, UniversityIndexItem } from "@/lib/types";

export default function HomePage() {
  const metadata = readProcessedJson<Metadata>("metadata.json");
  const national = readProcessedJson<NationalFile>("national.json");
  const universities = readProcessedJson<UniversityIndexItem[]>("universities.json");
  const initialSemester = readProcessedJson<SemesterFile>(
    `semesters/${metadata.latestYear}.json`,
  );

  return (
    <OverviewDashboard
      metadata={metadata}
      national={national}
      universities={universities}
      initialSemester={initialSemester}
    />
  );
}
