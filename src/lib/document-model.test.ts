/* eslint-disable @typescript-eslint/ban-ts-comment -- follows existing bun:test setup */
// @ts-nocheck -- bun:test types are not installed in this project.
import { describe, expect, test } from "bun:test";
import { documentModel, documentFilename } from "./document-model";
import { emptyProject, totals } from "./types";
import { defaultQuoteDefaults } from "./settings";

const contractor = {
  name: "Jo",
  business: "Jo Repairs",
  address: "Shop",
  phone: "555",
  email: "jo@example.test",
  license: "L1",
  taxRegistration: "123 RT0001",
};
const job = () => ({
  ...emptyProject("Kitchen / repair", {
    ...defaultQuoteDefaults,
    province: "QC",
    gstHstRate: 5,
    provincialTaxRate: 9.975,
  }),
  client: "Anne",
  address: "Client address",
  scope: "Contractor-edited scope",
  notes: "Customer note",
  jobNotes: "PRIVATE",
  clarifications: [{ id: "q", question: "Secret", status: "answered", answer: "PRIVATE ANSWER" }],
  materials: [
    { id: "m", name: "Edited part", qty: 1, price: 19.99 },
    { id: "p", name: "Pending", qty: 1, price: 999, pending: true },
    { id: "e", name: "Excluded", qty: 1, price: 999, excluded: true },
  ],
  laborHours: 0,
  depositPercent: 25,
});

describe("customer PDF document mapping", () => {
  test("pending and excluded lines never bill or appear; edited prices and cent taxes stay identical", () => {
    const p = job();
    const m = documentModel(p, contractor, "CAD");
    expect(m.materials).toEqual([{ name: "Edited part", qty: 1, price: 19.99, amount: 19.99 }]);
    expect(m.totals).toEqual(totals(p));
    expect(m.totals.taxLines.map((l) => l.amount)).toEqual([1, 1.99]);
    expect(m.totals.total).toBe(22.98);
    expect(m.depositPercent).toBe(25);
  });
  test("customer notes, scope, registration and identity preserved; internal notes and Q&A omitted", () => {
    const p = job();
    const before = JSON.stringify(p);
    const m = documentModel(p, contractor, "CAD");
    expect(m.notes).toBe("Customer note");
    expect(m.scope).toBe("Contractor-edited scope");
    expect(m.contact).toContain("GST/HST registration: 123 RT0001");
    expect(m.client).toBe("Anne");
    expect(m.job).toBe("Kitchen / repair");
    expect(JSON.stringify(m)).not.toContain("PRIVATE");
    expect(JSON.stringify(m)).not.toContain("Secret");
    expect(JSON.stringify(p)).toBe(before);
  });
  test("legacy combined tax remains unchanged", () => {
    const p = job();
    delete p.taxLines;
    p.taxPercent = 17.5;
    expect(documentModel(p, contractor, "USD").totals.total).toBe(19.99 + 19.99 * 0.175);
    expect(documentModel(p, contractor, "USD").totals.taxLines[0].label).toBe("Tax / markup");
  });
  test("invoice identity omits quote-only validity and client signature; quote retains them", () => {
    const p = job();
    const quote = documentModel(p, contractor, "CAD");
    expect(quote.heading).toBe("Quote");
    expect(quote.validityDays).toBe(30);
    expect(quote.signatures).toHaveLength(4);
    p.type = "invoice";
    const invoice = documentModel(p, contractor, "CAD");
    expect(invoice.heading).toBe("Invoice");
    expect(invoice.validityDays).toBe(0);
    expect(invoice.signatures).toHaveLength(2);
    expect(documentFilename(invoice)).toMatch(/^JobPix-Invoice-Kitchen-repair-.*\.pdf$/);
  });
  test("custom taxes and all long text/tasks remain available without truncation", () => {
    const p = job();
    p.taxLines = [
      { id: "gst-hst", label: "Custom GST", rate: 3 },
      { id: "provincial", label: "PST", rate: 7 },
    ];
    p.tasks = [{ id: "t", text: "Full task" }];
    p.scope = "Long work ".repeat(2000);
    const m = documentModel(p, contractor, "CAD");
    expect(m.scope).toBe(p.scope);
    expect(m.tasks).toEqual(["Full task"]);
    expect(m.totals.taxLines.map((l) => l.amount)).toEqual([0.6, 1.4]);
    expect(m.totals.total).toBe(21.99);
  });
});
