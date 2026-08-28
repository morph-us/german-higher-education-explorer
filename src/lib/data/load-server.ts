import { readFileSync } from "node:fs";
import { join } from "node:path";

export function processedPath(...parts: string[]): string {
  return join(process.cwd(), "public", "data", ...parts);
}

export function readProcessedJson<T>(relativePath: string): T {
  const raw = readFileSync(processedPath(relativePath), "utf8");
  return JSON.parse(raw) as T;
}
