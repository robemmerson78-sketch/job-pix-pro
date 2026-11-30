import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";

import { TaxSettingsFields } from "@/components/TaxSettingsFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  defaultQuoteDefaults,
  loadPreferences,
  loadQuoteDefaults,
  savePreferences,
  saveQuoteDefaults,
  type QuoteDefaults,
} from "@/lib/settings";
import { loadContractor, saveContractor } from "@/lib/storage";

export function FirstUseSetup() {
  const [business, setBusiness] = useState("");
  const [registration, setRegistration] = useState("");
  const [defaults, setDefaults] = useState<QuoteDefaults>(defaultQuoteDefaults);

  useEffect(() => {
    const contractor = loadContractor();
    setBusiness(contractor.business);
    setRegistration(contractor.taxRegistration ?? "");
    setDefaults(loadQuoteDefaults());
  }, []);

  const skip = () => {
    if (!savePreferences({ ...loadPreferences(), onboardingComplete: true })) {
      toast.error("Couldn't save that choice on this device. You can still use JobPix.");
    }
  };

  const save = () => {
    if (
      ![defaults.gstHstRate, defaults.provincialTaxRate].every(
        (rate) => Number.isFinite(rate) && rate >= 0 && rate <= 100,
      )
    ) {
      toast.error("Enter tax rates between 0 and 100%.");
      return;
    }
    const contractor = {
      ...loadContractor(),
      business: business.trim(),
      taxRegistration: registration.trim(),
    };
    const contractorSaved = saveContractor(contractor);
    const defaultsSaved = saveQuoteDefaults(defaults);
    if (!contractorSaved || !defaultsSaved) {
      toast.error("Some setup details weren't saved — this device's storage may be full.");
      return;
    }
    if (savePreferences({ ...loadPreferences(), onboardingComplete: true })) {
      toast.success("Setup saved — you can change it anytime in Settings");
    } else {
      toast.error("Details saved, but this guide may appear again.");
    }
  };

  return (
    <section
      aria-labelledby="first-use-heading"
      className="mt-6 rounded-lg border border-ai/40 bg-card p-5 shadow-panel"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-ai">
          <ClipboardCheck className="size-5" />
        </span>
        <div>
          <h2 id="first-use-heading" className="text-xl font-semibold text-primary">
            Set up your quotes
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Add the basics now, or skip and do it later. Nothing here blocks your jobs.
          </p>
        </div>
      </div>
      <div className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <Label className="label-caps" htmlFor="setup-business">
            Business name (optional)
          </Label>
          <Input
            id="setup-business"
            className="h-12"
            value={business}
            onChange={(event) => setBusiness(event.target.value)}
            placeholder="Your business"
          />
        </div>
        <TaxSettingsFields value={defaults} onChange={setDefaults} idPrefix="setup" />
        <div className="space-y-1.5">
          <Label className="label-caps" htmlFor="setup-registration">
            GST/HST registration number (optional)
          </Label>
          <Input
            id="setup-registration"
            className="h-12"
            value={registration}
            onChange={(event) => setRegistration(event.target.value)}
            placeholder="Shown on quotes and invoices when entered"
          />
        </div>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Button variant="action" className="h-12" onClick={save}>
          Save setup <ArrowRight className="size-4" />
        </Button>
        <Button variant="outline" className="h-12" onClick={skip}>
          Skip for now
        </Button>
      </div>
      <Link
        to="/settings"
        className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-4"
      >
        Open full Settings
      </Link>
    </section>
  );
}
