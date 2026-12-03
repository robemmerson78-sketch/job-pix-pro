import { useEffect, useState } from "react";
import { isProvinceCode, type TaxDefaults } from "./tax";

export type ThemeChoice = "system" | "light" | "dark";
export type CurrencyCode = "CAD" | "USD";
export type UnitSystem = "imperial" | "metric";
export type SupplierKey = "homehardware" | "rona" | "homedepot";

/** Search builders receive raw names and encode them exactly once. Empty names have no link. */
export const SUPPLIERS: Record<
  SupplierKey,
  { label: string; search: (q?: string | null) => string | undefined }
> = {
  homehardware: {
    label: "Home Hardware Building Centre",
    search: (q) =>
      q?.trim()
        ? `https://www.homehardware.ca/en/search/?q=${encodeURIComponent(q.trim())}`
        : undefined,
  },
  rona: {
    label: "RONA",
    // Same public route and parameters as RONA's own search bar (verified December 2026).
    search: (q) =>
      q?.trim()
        ? `https://www.rona.ca/webapp/wcs/stores/servlet/RonaAjaxCatalogSearchView?catalogId=10051&keywords=${encodeURIComponent(q.trim())}&langId=-1&searchKey=RonaEN&storeId=10151&urlLangId=-1`
        : undefined,
  },
  homedepot: {
    label: "Home Depot",
    search: (q) =>
      q?.trim() ? `https://www.homedepot.ca/search?q=${encodeURIComponent(q.trim())}` : undefined,
  },
};
export const SUPPLIER_KEYS = Object.keys(SUPPLIERS) as SupplierKey[];

export interface Preferences {
  theme: ThemeChoice;
  currency: CurrencyCode;
  units: UnitSystem;
  /** Keep sharper analysis-only photo copies on this device. */
  keepSharpPhotos: boolean;
  /** Single supplier that material pricing is based on. */
  supplier: SupplierKey;
  /** True after the lightweight first-use guide is saved or dismissed. */
  onboardingComplete: boolean;
}

export interface QuoteDefaults extends TaxDefaults {
  laborRate: number;
  /** Legacy combined tax/markup default, retained for older jobs and backups. */
  taxPercent: number;
  paymentTerms: string;
  validityDays: number;
  depositPercent: number;
}

const PREFS_KEY = "cq.prefs.v1";
const DEFAULTS_KEY = "cq.quotedefaults.v1";

export const defaultPreferences: Preferences = {
  theme: "system",
  currency: "CAD",
  units: "imperial",
  keepSharpPhotos: true,
  supplier: "homehardware",
  onboardingComplete: false,
};

export const defaultQuoteDefaults: QuoteDefaults = {
  laborRate: 65,
  taxPercent: 5,
  province: "",
  gstHstRate: 5,
  provincialTaxRate: 0,
  paymentTerms: "Net 15 — payable on completion",
  validityDays: 30,
  depositPercent: 0,
};

const isBrowser = () => typeof window !== "undefined";

export function loadPreferences(): Preferences {
  if (!isBrowser()) return defaultPreferences;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    const p: Preferences = raw ? { ...defaultPreferences, ...JSON.parse(raw) } : defaultPreferences;
    return SUPPLIERS[p.supplier] ? p : { ...p, supplier: defaultPreferences.supplier };
  } catch {
    return defaultPreferences;
  }
}

export function savePreferences(p: Preferences): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event("cq:prefs"));
  return true;
}

export function loadQuoteDefaults(): QuoteDefaults {
  if (!isBrowser()) return defaultQuoteDefaults;
  try {
    const raw = window.localStorage.getItem(DEFAULTS_KEY);
    if (!raw) return defaultQuoteDefaults;
    const saved = { ...defaultQuoteDefaults, ...JSON.parse(raw) } as QuoteDefaults;
    const rate = (value: number, fallback: number) =>
      Number.isFinite(value) && value >= 0 ? value : fallback;
    return {
      ...saved,
      province: isProvinceCode(saved.province) ? saved.province : "",
      gstHstRate: rate(saved.gstHstRate, defaultQuoteDefaults.gstHstRate),
      provincialTaxRate: rate(saved.provincialTaxRate, defaultQuoteDefaults.provincialTaxRate),
    };
  } catch {
    return defaultQuoteDefaults;
  }
}

export function saveQuoteDefaults(d: QuoteDefaults): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(DEFAULTS_KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads a saved preference only once the page is live on the device, so the
 * first paint never shows a different value than the saved one.
 */
export function useHydratedPreferences(): Preferences {
  const [prefs, setPrefs] = useState<Preferences>(defaultPreferences);
  useEffect(() => {
    const sync = () => setPrefs(loadPreferences());
    sync();
    window.addEventListener("cq:prefs", sync);
    return () => window.removeEventListener("cq:prefs", sync);
  }, []);
  return prefs;
}

export const useCurrency = (): CurrencyCode => useHydratedPreferences().currency;

/** Adds or removes the dark class based on the saved appearance choice. */
export function applyTheme(theme: ThemeChoice) {
  if (!isBrowser()) return;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "dark" || (theme === "system" && systemDark);
  document.documentElement.classList.toggle("dark", dark);
}
