import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { provinceTaxRates, PROVINCE_OPTIONS, taxLabels, type ProvinceCode } from "@/lib/tax";
import type { QuoteDefaults } from "@/lib/settings";

export function TaxSettingsFields({
  value,
  onChange,
  idPrefix,
}: {
  value: QuoteDefaults;
  onChange: (next: QuoteDefaults) => void;
  idPrefix: string;
}) {
  const labels = taxLabels(value.province);
  const chooseProvince = (province: ProvinceCode) => {
    onChange({
      ...value,
      province,
      // Choosing a named province applies its editable starting preset. "Not set" keeps custom rates.
      ...(province ? provinceTaxRates(province) : {}),
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="label-caps" htmlFor={`${idPrefix}-province`}>
          Province / territory
        </Label>
        <select
          id={`${idPrefix}-province`}
          className="flex h-12 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={value.province}
          onChange={(event) => chooseProvince(event.target.value as ProvinceCode)}
        >
          {PROVINCE_OPTIONS.map((option) => (
            <option key={option.value || "unset"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="label-caps" htmlFor={`${idPrefix}-gst-hst`}>
            {labels.gstHst} rate %
          </Label>
          <Input
            id={`${idPrefix}-gst-hst`}
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.001"
            className="h-12"
            value={value.gstHstRate || ""}
            onChange={(event) => onChange({ ...value, gstHstRate: Number(event.target.value) })}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="label-caps" htmlFor={`${idPrefix}-provincial`}>
            {labels.provincial} rate %
          </Label>
          <Input
            id={`${idPrefix}-provincial`}
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.001"
            className="h-12"
            value={value.provincialTaxRate || ""}
            onChange={(event) =>
              onChange({ ...value, provincialTaxRate: Number(event.target.value) })
            }
          />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Province choices fill editable starting rates. Confirm the current rates and which taxes
        apply to your business. Taxes are separate from any markup included in your prices.
      </p>
    </div>
  );
}
