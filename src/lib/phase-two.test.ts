/* eslint-disable @typescript-eslint/ban-ts-comment -- follows existing bun:test setup */
// @ts-nocheck -- bun:test types are not installed in this project.
import { describe, expect, test } from "bun:test";
import { emptyProject, totals } from "./types";
import { defaultQuoteDefaults } from "./settings";
import { provinceTaxRates, taxLinesFromDefaults } from "./tax";
import { aiPhotoSelection, selectAiPhotos, requireLoadedAiPhotos } from "./ai-photos";
import { parseBackup, BACKUP_FORMAT } from "./backup-core";
import { aiFailureMessage, OFFLINE_AI_MESSAGE } from "./use-online-status";

const job = (province) => ({
  ...emptyProject("Tax regression", {
    ...defaultQuoteDefaults,
    province,
    ...provinceTaxRates(province),
  }),
  materials: [{ id: "a", name: "Materials", qty: 2, price: 100 }],
  laborHours: 4,
  laborRate: 50,
});

describe("Canadian tax calculations", () => {
  for (const [province, rates, expected] of [
    ["AB", [5], 420],
    ["BC", [5, 7], 448],
    ["MB", [5, 7], 448],
    ["NB", [15], 460],
    ["NL", [15], 460],
    ["NS", [14], 456],
    ["NT", [5], 420],
    ["NU", [5], 420],
    ["ON", [13], 452],
    ["PE", [15], 460],
    ["QC", [5, 9.975], 459.9],
    ["SK", [5, 6], 444],
    ["YT", [5], 420],
  ]) {
    test(`${province} applies separate preset taxes to materials plus labour`, () => {
      const t = totals(job(province));
      expect(t.subtotal).toBe(400);
      expect(t.taxLines.map((line) => line.rate)).toEqual(rates);
      expect(t.total).toBe(expected);
    });
  }
  test("QST applies to the pre-tax subtotal, not GST-inclusive amount", () => {
    expect(totals(job("QC")).taxLines).toEqual([
      { id: "gst-hst", label: "GST", rate: 5, amount: 20 },
      { id: "provincial", label: "QST", rate: 9.975, amount: 39.9 },
    ]);
  });
  test("tax lines round individually to cents and sum to the displayed total", () => {
    const p = {
      ...job("QC"),
      materials: [{ id: "m", name: "Part", qty: 1, price: 19.99 }],
      laborHours: 0,
    };
    expect(totals(p)).toMatchObject({ subtotal: 19.99, tax: 2.99, total: 22.98 });
    expect(totals(p).taxLines.map((line) => line.amount)).toEqual([1, 1.99]);
  });
  test("editable zero rates and pending/excluded materials are respected", () => {
    const p = job("BC");
    p.taxLines = taxLinesFromDefaults({ province: "BC", gstHstRate: 0, provincialTaxRate: 3 });
    p.materials.push(
      { id: "p", name: "Pending", qty: 1, price: 999, pending: true },
      { id: "e", name: "Owned", qty: 1, price: 999, excluded: true },
    );
    expect(totals(p).total).toBe(412);
    expect(totals(p).taxLines).toHaveLength(1);
  });
});

describe("legacy compatibility and backups", () => {
  test("legacy totals are not converted or rounded differently", () => {
    const p = job("QC");
    delete p.taxLines;
    p.taxPercent = 17.5;
    p.materials[0].price = 19.99;
    const subtotal = 2 * 19.99 + 200;
    expect(totals(p).total).toBe(subtotal + subtotal * 0.175);
    expect(totals(p).taxLines[0].label).toBe("Tax / markup");
  });
  test("old and new backups preserve their respective tax calculations", () => {
    const old = job("ON");
    delete old.taxLines;
    old.taxPercent = 8;
    for (const p of [old, job("QC")]) {
      const result = parseBackup(
        JSON.stringify({ format: BACKUP_FORMAT, version: 1, projects: [p] }),
      );
      expect(result.ok).toBe(true);
      expect(totals(result.backup.projects[0])).toEqual(totals(p));
      expect(result.backup.projects[0].taxLines).toEqual(p.taxLines);
    }
  });
  test("damaged tax lines are rejected rather than crashing a restored job", () => {
    expect(
      parseBackup(
        JSON.stringify({
          format: BACKUP_FORMAT,
          version: 1,
          projects: [{ ...job("ON"), taxLines: "broken" }],
        }),
      ).ok,
    ).toBe(false);
  });
});

describe("AI photo selection and failure handling", () => {
  test("first four of eight photos are selected in display order without altering the job", () => {
    const photos = Array.from({ length: 8 }, (_, i) => `photo${i}`);
    expect(selectAiPhotos(photos)).toEqual(["photo0", "photo1", "photo2", "photo3"]);
    expect(photos).toHaveLength(8);
    expect(aiPhotoSelection(8)).toEqual({ usedIndexes: [0, 1, 2, 3], unusedIndexes: [4, 5, 6, 7] });
  });
  test("zero, one, and four photos have no undisclosed exclusions", () => {
    for (const n of [0, 1, 4]) {
      expect(aiPhotoSelection(n).usedIndexes).toHaveLength(n);
      expect(aiPhotoSelection(n).unusedIndexes).toEqual([]);
    }
  });
  test("missing selected photo aborts instead of silently dropping it", () => {
    expect(() => requireLoadedAiPhotos(["photo1", "", "photo3"])).toThrow(/every selected/);
    expect(requireLoadedAiPhotos(["photo1", "photo2"])).toEqual(["photo1", "photo2"]);
  });
  test("network failures provide a retryable error rather than exposing raw fetch errors", () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
    try {
      Object.defineProperty(globalThis, "navigator", {
        configurable: true,
        value: { onLine: true },
      });
      expect(aiFailureMessage(new TypeError("Failed to fetch"), "fallback")).not.toBe("fallback");
      expect(aiFailureMessage(new Error("usage limit"), "fallback")).toBe("usage limit");
      Object.defineProperty(globalThis, "navigator", {
        configurable: true,
        value: { onLine: false },
      });
      expect(aiFailureMessage(new TypeError("Failed to fetch"), "fallback")).toBe(
        OFFLINE_AI_MESSAGE,
      );
    } finally {
      if (descriptor) Object.defineProperty(globalThis, "navigator", descriptor);
      else Reflect.deleteProperty(globalThis, "navigator");
    }
  });
});
