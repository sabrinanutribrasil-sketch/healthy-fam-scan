import type { ScanRecord } from "@/hooks/use-family-data";

export type ScanItem = {
  name?: string;
  category?: string;
  nova_class?: number;
  health_flag?: string;
};

export const CATEGORY_LABELS: Record<string, string> = {
  frutas: "Frutas",
  vegetais: "Vegetais",
  cereais: "Cereais",
  leguminosas: "Leguminosas",
  proteinas: "Proteínas",
  laticinios: "Laticínios",
  bebidas: "Bebidas",
  snacks: "Snacks",
  doces: "Doces",
  molhos: "Molhos",
  panificacao: "Panificação",
  congelados: "Congelados",
  oleos: "Óleos",
  outros: "Outros",
};

export const MONTH_LABELS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

// Categories that usually reach home with little or no packaging. This is an
// estimate by group, not a measurement of the material of each package.
const LOW_PACKAGING = new Set(["frutas", "vegetais", "leguminosas", "cereais"]);

export function isLowPackaging(category?: string): boolean {
  return LOW_PACKAGING.has((category ?? "outros").toLowerCase());
}

export function receiptItems(scan: ScanRecord): ScanItem[] {
  const result = scan.result as { items?: ScanItem[] } | null;
  return Array.isArray(result?.items) ? result.items : [];
}

/** 0-100 indicator built from packaging and waste, never from the origin of the protein. */
export function deriveEcoScore(items: ScanItem[]): number {
  if (items.length === 0) return 0;
  const low = items.filter((item) => isLowPackaging(item.category)).length;
  const ultra = items.filter((item) => item.nova_class === 4).length;
  const lowPct = low / items.length;
  const ultraPct = ultra / items.length;
  return Math.round(lowPct * 40 + (1 - ultraPct) * 40 + 20);
}

export function deriveWasteAvoidedKg(avoidCount: number): number {
  return Math.round(Math.max(0, avoidCount) * 0.3 * 10) / 10;
}

export type PackagingBreakdown = { low: number; packaged: number; total: number };

export function derivePackaging(items: ScanItem[]): PackagingBreakdown {
  const low = items.filter((item) => isLowPackaging(item.category)).length;
  return { low, packaged: items.length - low, total: items.length };
}

export type MonthlyWaste = { label: string; kg: number };

export function deriveMonthlyWaste(scans: ScanRecord[]): MonthlyWaste[] {
  const byMonth: Record<string, { label: string; kg: number }> = {};

  for (const scan of scans.filter((s) => s.scan_type === "receipt")) {
    const date = new Date(scan.created_at);
    // Zero-padded so "2026-9" (September) does not sort after "2026-10" (October).
    const key = `${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}`;
    if (!byMonth[key]) byMonth[key] = { label: MONTH_LABELS[date.getMonth()], kg: 0 };
    byMonth[key].kg += deriveWasteAvoidedKg(scan.avoid_count);
  }

  return Object.entries(byMonth)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-5)
    .map(([, value]) => ({ label: value.label, kg: Math.round(value.kg * 10) / 10 }));
}

export type CategoryCount = { category: string; label: string; count: number; lowPackaging: boolean };

export function deriveCategoryCounts(items: ScanItem[], limit = 6): CategoryCount[] {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const category = item.category ?? "outros";
    counts[category] = (counts[category] ?? 0) + 1;
  }

  return Object.entries(counts)
    .map(([category, count]) => ({
      category,
      label: CATEGORY_LABELS[category] ?? "Outros",
      count,
      lowPackaging: isLowPackaging(category),
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit);
}
