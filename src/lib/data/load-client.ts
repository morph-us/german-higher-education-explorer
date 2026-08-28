export function dataUrl(relativePath: string): string {
  return `/data/${relativePath}`;
}

export async function fetchProcessedJson<T>(relativePath: string): Promise<T> {
  const res = await fetch(dataUrl(relativePath));
  if (!res.ok) {
    throw new Error(`Failed to load ${relativePath}: ${res.status}`);
  }
  return (await res.json()) as T;
}
