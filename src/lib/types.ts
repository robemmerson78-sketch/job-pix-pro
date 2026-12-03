import {
  defaultQuoteDefaults,
  loadPreferences,
  type QuoteDefaults,
  type SupplierKey,
} from "./settings";
import { taxLinesFromDefaults, type ProvinceCode, type TaxLine } from "./tax";

export type DocType = "quote" | "invoice";

export interface Task {
  id: string;
  text: string;
  /** Untouched AI suggestion; removed once the contractor edits it. */
  ai?: true | undefined;
}

export interface Material {
  id: string;
  name: string;
  /** Optional known supplier product page; never inferred from an AI estimate. */
  productUrl?: string;
  qty: number;
  price: number;
  /** Untouched AI suggestion; removed once the contractor edits it. */
  ai?: true | undefined;
  /** New AI suggestion not yet confirmed: left out of totals and documents. Older AI lines never have this. */
  pending?: true | undefined;
  /** Already owned / not charged: kept on the job, $0 in totals, not printed. */
  excluded?: true | undefined;
  /** A later draft suggested a different price; the line's own price is never changed silently. */
  aiSuggestedPrice?: number | undefined;
}

export type ClarificationStatus = "open" | "answered" | "unsure" | "skipped";

export interface Clarification {
  id: string;
  question: string;
  answer?: string;
  status: ClarificationStatus;
  /** Fingerprint of the job inputs when this question was resolved. */
  askedFor?: string;
}

/** Lines that count in totals and print on the customer document. */
export const isBillable = (m: Material) => !m.pending && !m.excluded;

export interface Project {
  id: string;
  name: string;
  client: string;
  address: string;
  type: DocType;
  createdAt: number;
  updatedAt: number;
  photos: string[];
  /** Stable ids matching `photos` by position, used to find sharper analysis copies. */
  photoIds?: string[];
  scope: string;
  tasks: Task[];
  materials: Material[];
  laborHours: number;
  laborRate: number;
  /** Legacy combined tax/markup rate. Used only when taxLines is absent. */
  taxPercent: number;
  /** Separate editable taxes for new jobs; absent on legacy jobs to preserve their totals. */
  taxLines?: TaxLine[] | undefined;
  province?: ProvinceCode | undefined;
  notes: string;
  /** Internal contractor job description / notes; never shown on the customer document. */
  jobNotes?: string;
  /** Notes sent with the last successful AI draft. */
  lastDraftNotes?: string;
  /** True while the scope text is the AI's, unedited. */
  scopeFromAi?: boolean | undefined;
  /** AI clarification questions and the contractor's answers (suggestions, not job facts). */
  clarifications?: Clarification[];
  /** Fresh AI materials that look like an existing line; held for contractor review. */
  pendingDuplicates?: Material[];
  /** Supplier this job's material pricing is based on; set from the default when created. */
  supplier?: SupplierKey;
  paymentTerms?: string;
  validityDays?: number;
  depositPercent?: number;
}

export interface Contractor {
  name: string;
  business: string;
  phone: string;
  email: string;
  address: string;
  license: string;
  /** Optional business-entered registration number shown on documents; never inferred. */
  taxRegistration?: string;
  logo?: string;
}

export function emptyProject(
  name: string,
  defaults: QuoteDefaults = defaultQuoteDefaults,
): Project {
  const now = Date.now();
  const taxLines = taxLinesFromDefaults(defaults);
  return {
    id: crypto.randomUUID(),
    name,
    client: "",
    address: "",
    type: "quote",
    createdAt: now,
    updatedAt: now,
    photos: [],
    photoIds: [],
    scope: "",
    tasks: [],
    materials: [],
    laborHours: 0,
    laborRate: defaults.laborRate,
    taxPercent: taxLines.reduce((sum, line) => sum + line.rate, 0),
    taxLines,
    province: defaults.province,
    notes: "",
    paymentTerms: defaults.paymentTerms,
    validityDays: defaults.validityDays,
    depositPercent: defaults.depositPercent,
    supplier: loadPreferences().supplier,
  };
}

export interface CalculatedTax {
  id: string;
  label: string;
  rate: number;
  amount: number;
}

export function totals(p: Project) {
  const materials = p.materials
    .filter(isBillable)
    .reduce((s, m) => s + (Number(m.qty) || 0) * (Number(m.price) || 0), 0);
  const labor = (Number(p.laborHours) || 0) * (Number(p.laborRate) || 0);
  const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
  const subtotal = p.taxLines ? roundMoney(materials + labor) : materials + labor;
  // Missing taxLines means a pre-Phase-2 job: keep its combined tax/markup calculation exactly.
  const taxLines: CalculatedTax[] = p.taxLines
    ? p.taxLines
        .map((line) => {
          const rate = Math.max(0, Number(line.rate) || 0);
          return {
            id: line.id,
            label: line.label,
            rate,
            amount: roundMoney(subtotal * (rate / 100)),
          };
        })
        .filter((line) => line.rate > 0)
    : [
        {
          id: "legacy",
          label: "Tax / markup",
          rate: Math.max(0, Number(p.taxPercent) || 0),
          amount: subtotal * (Math.max(0, Number(p.taxPercent) || 0) / 100),
        },
      ];
  const taxSum = taxLines.reduce((sum, line) => sum + line.amount, 0);
  const tax = p.taxLines ? roundMoney(taxSum) : taxSum;
  const total = p.taxLines ? roundMoney(subtotal + tax) : subtotal + tax;
  return { materials, labor, subtotal, taxLines, tax, total };
}

export const money = (n: number, currency?: string) =>
  n.toLocaleString(undefined, {
    style: "currency",
    currency: currency ?? loadPreferences().currency,
  });
