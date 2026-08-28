const numberFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const oneDec = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const signedOneDec = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

export function formatNumber(value: number | null | undefined): string {
  if (value == null) return "No data";
  return numberFmt.format(Math.round(value));
}

export function formatCompact(value: number | null | undefined): string {
  if (value == null) return "No data";
  if (Math.abs(value) >= 1_000_000) {
    return `${oneDec.format(value / 1_000_000)}m`;
  }
  if (Math.abs(value) >= 10_000) {
    return `${oneDec.format(value / 1_000)}k`;
  }
  return numberFmt.format(Math.round(value));
}

export function formatPct(value: number | null | undefined, digits = 1): string {
  if (value == null) return "No data";
  const fmt = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${fmt.format(value)}%`;
}

export function formatSignedPct(
  value: number | null | undefined,
  digits = 1,
): string {
  if (value == null) return "No data";
  const fmt = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: "exceptZero",
  });
  return `${fmt.format(value)}%`;
}

export function formatPp(value: number | null | undefined): string {
  if (value == null) return "No data";
  return `${signedOneDec.format(value)} pp`;
}

export function formatCagr(value: number | null | undefined): string {
  if (value == null) return "No data";
  return `${signedOneDec.format(value * 100)}% per year`;
}

export function formatShare(value: number | null | undefined): string {
  return formatPct(value, 1);
}

export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}
