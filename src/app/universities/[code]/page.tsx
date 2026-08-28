import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UniversityView } from "@/components/dashboard/UniversityView";
import { readProcessedJson } from "@/lib/data/load-server";
import type { UniversityFile, UniversityIndexItem } from "@/lib/types";

export function generateStaticParams() {
  const unis = readProcessedJson<UniversityIndexItem[]>("universities.json");
  return unis.map((u) => ({ code: u.code }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const unis = readProcessedJson<UniversityIndexItem[]>("universities.json");
  const uni = unis.find((u) => u.code === code);
  return { title: uni?.name ?? code };
}

export default async function UniversityPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  let data: UniversityFile | null = null;
  try {
    data = readProcessedJson<UniversityFile>(`universities/${code}.json`);
  } catch {
    data = null;
  }
  if (!data) notFound();
  return <UniversityView data={data} />;
}
