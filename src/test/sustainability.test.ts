import { describe, it, expect } from "vitest";
import {
  deriveEcoScore,
  deriveWasteAvoidedKg,
  derivePackaging,
  deriveMonthlyWaste,
  deriveCategoryCounts,
  isLowPackaging,
  receiptItems,
} from "@/lib/sustainability";
import type { ScanRecord } from "@/hooks/use-family-data";

const item = (category: string, nova_class?: number) => ({ name: category, category, nova_class });

const scan = (created_at: string, avoid_count: number): ScanRecord => ({
  id: created_at,
  scan_type: "receipt",
  score: 80,
  store: null,
  total: null,
  item_count: 10,
  healthy_count: 5,
  warning_count: 2,
  avoid_count,
  created_at,
  result: {},
});

describe("sustentabilidade sem pegada de carbono", () => {
  it("scores a basket by packaging and waste, not by the origin of the protein", () => {
    const items = [
      ...Array.from({ length: 6 }, () => item("frutas")),
      ...Array.from({ length: 4 }, () => item("snacks")),
    ];
    expect(deriveEcoScore(items)).toBe(84);
  });

  it("keeps the score inside its range and without items reports zero", () => {
    expect(deriveEcoScore([])).toBe(0);
    expect(deriveEcoScore(Array.from({ length: 5 }, () => item("frutas")))).toBe(100);
    expect(deriveEcoScore(Array.from({ length: 5 }, () => item("snacks", 4)))).toBe(20);
  });

  it("estimates waste avoided from the items the family chose not to buy", () => {
    expect(deriveWasteAvoidedKg(10)).toBe(3);
    expect(deriveWasteAvoidedKg(7)).toBe(2.1);
    expect(deriveWasteAvoidedKg(0)).toBe(0);
  });

  it("splits the cart into items with less and more packaging", () => {
    expect(derivePackaging([item("vegetais"), item("doces"), item("cereais")])).toEqual({
      low: 2,
      packaged: 1,
      total: 3,
    });
  });

  it("sums waste avoided per month and keeps the five most recent months", () => {
    expect(
      deriveMonthlyWaste([
        scan("2026-11-05T12:00:00Z", 5),
        scan("2026-11-20T12:00:00Z", 5),
        scan("2026-10-01T12:00:00Z", 10),
      ]),
    ).toEqual([
      { label: "Out", kg: 3 },
      { label: "Nov", kg: 3 },
    ]);

    const sevenMonths = Array.from({ length: 7 }, (_, i) =>
      scan(`2026-${String(i + 1).padStart(2, "0")}-15T12:00:00Z`, 10),
    );
    const months = deriveMonthlyWaste(sevenMonths);
    expect(months).toHaveLength(5);
    expect(months[months.length - 1]).toEqual({ label: "Jul", kg: 3 });
  });

  it("counts items per category without calling any of them healthy or unhealthy", () => {
    expect(isLowPackaging("frutas")).toBe(true);
    expect(isLowPackaging("proteinas")).toBe(false);
    expect(deriveCategoryCounts([item("frutas"), item("frutas"), item("snacks")])).toEqual([
      { category: "frutas", label: "Frutas", count: 2, lowPackaging: true },
      { category: "snacks", label: "Snacks", count: 1, lowPackaging: false },
    ]);
  });

  it("ignores scans that carry no item list", () => {
    expect(receiptItems({ ...scan("2026-11-05T12:00:00Z", 0), result: null })).toEqual([]);
    expect(receiptItems({ ...scan("2026-11-05T12:00:00Z", 0), result: { items: "not a list" } })).toEqual([]);
  });
});
