export type ProvinceCode =
  "" | "AB" | "BC" | "MB" | "NB" | "NL" | "NS" | "NT" | "NU" | "ON" | "PE" | "QC" | "SK" | "YT";

export interface TaxDefaults {
  province: ProvinceCode;
  gstHstRate: number;
  provincialTaxRate: number;
}

export interface TaxLine {
  id: "gst-hst" | "provincial";
  label: string;
  rate: number;
}

interface ProvinceInfo {
  name: string;
  gstHstRate: number;
  provincialTaxRate: number;
  gstHstLabel: string;
  provincialTaxLabel: string;
}

/** Editable starting presets only; the contractor must confirm the rates that apply to each business/job. */
const PROVINCE_INFO: Record<Exclude<ProvinceCode, "">, ProvinceInfo> = {
  AB: {
    name: "Alberta",
    gstHstRate: 5,
    provincialTaxRate: 0,
    gstHstLabel: "GST",
    provincialTaxLabel: "Provincial sales tax",
  },
  BC: {
    name: "British Columbia",
    gstHstRate: 5,
    provincialTaxRate: 7,
    gstHstLabel: "GST",
    provincialTaxLabel: "PST",
  },
  MB: {
    name: "Manitoba",
    gstHstRate: 5,
    provincialTaxRate: 7,
    gstHstLabel: "GST",
    provincialTaxLabel: "RST",
  },
  NB: {
    name: "New Brunswick",
    gstHstRate: 15,
    provincialTaxRate: 0,
    gstHstLabel: "HST",
    provincialTaxLabel: "Provincial sales tax",
  },
  NL: {
    name: "Newfoundland and Labrador",
    gstHstRate: 15,
    provincialTaxRate: 0,
    gstHstLabel: "HST",
    provincialTaxLabel: "Provincial sales tax",
  },
  NS: {
    name: "Nova Scotia",
    gstHstRate: 14,
    provincialTaxRate: 0,
    gstHstLabel: "HST",
    provincialTaxLabel: "Provincial sales tax",
  },
  NT: {
    name: "Northwest Territories",
    gstHstRate: 5,
    provincialTaxRate: 0,
    gstHstLabel: "GST",
    provincialTaxLabel: "Provincial sales tax",
  },
  NU: {
    name: "Nunavut",
    gstHstRate: 5,
    provincialTaxRate: 0,
    gstHstLabel: "GST",
    provincialTaxLabel: "Provincial sales tax",
  },
  ON: {
    name: "Ontario",
    gstHstRate: 13,
    provincialTaxRate: 0,
    gstHstLabel: "HST",
    provincialTaxLabel: "Provincial sales tax",
  },
  PE: {
    name: "Prince Edward Island",
    gstHstRate: 15,
    provincialTaxRate: 0,
    gstHstLabel: "HST",
    provincialTaxLabel: "Provincial sales tax",
  },
  QC: {
    name: "Quebec",
    gstHstRate: 5,
    provincialTaxRate: 9.975,
    gstHstLabel: "GST",
    provincialTaxLabel: "QST",
  },
  SK: {
    name: "Saskatchewan",
    gstHstRate: 5,
    provincialTaxRate: 6,
    gstHstLabel: "GST",
    provincialTaxLabel: "PST",
  },
  YT: {
    name: "Yukon",
    gstHstRate: 5,
    provincialTaxRate: 0,
    gstHstLabel: "GST",
    provincialTaxLabel: "Provincial sales tax",
  },
};

export const PROVINCE_OPTIONS: Array<{ value: ProvinceCode; label: string }> = [
  { value: "", label: "Not set" },
  ...(Object.entries(PROVINCE_INFO) as Array<[Exclude<ProvinceCode, "">, ProvinceInfo]>).map(
    ([value, info]) => ({ value, label: `${info.name} (${value})` }),
  ),
];

export const isProvinceCode = (value: unknown): value is ProvinceCode =>
  typeof value === "string" && PROVINCE_OPTIONS.some((option) => option.value === value);

export function taxLabels(province: ProvinceCode) {
  const info = province ? PROVINCE_INFO[province] : undefined;
  return {
    gstHst: info?.gstHstLabel ?? "GST/HST",
    provincial: info?.provincialTaxLabel ?? "PST / QST",
  };
}

/** Selecting a province supplies starting rates; both rate fields remain editable. */
export function provinceTaxRates(province: ProvinceCode) {
  const info = province ? PROVINCE_INFO[province] : undefined;
  return {
    gstHstRate: info?.gstHstRate ?? 5,
    provincialTaxRate: info?.provincialTaxRate ?? 0,
  };
}

export function taxLinesFromDefaults(defaults: TaxDefaults): TaxLine[] {
  const labels = taxLabels(defaults.province);
  return [
    { id: "gst-hst", label: labels.gstHst, rate: defaults.gstHstRate },
    { id: "provincial", label: labels.provincial, rate: defaults.provincialTaxRate },
  ];
}
