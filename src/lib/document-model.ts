import { isBillable, totals, type Contractor, type Project } from "./types";

/** Explicit customer-facing allowlist: never copy jobNotes, photos, or clarification answers. */
export function documentModel(project: Project, contractor: Contractor, currency: string) {
  return {
    heading: project.type === "invoice" ? "Invoice" : "Quote",
    ref: project.id.slice(0, 8).toUpperCase(),
    date: new Date(project.createdAt).toLocaleDateString(),
    business: contractor.business || contractor.name || "Your business",
    contact: [
      contractor.business && contractor.name ? contractor.name : "",
      contractor.address,
      contractor.phone,
      contractor.email,
      contractor.license,
      contractor.taxRegistration ? `GST/HST registration: ${contractor.taxRegistration}` : "",
    ].filter(Boolean),
    logo: contractor.logo,
    client: project.client || "—",
    address: project.address,
    job: project.name,
    scope: project.scope,
    tasks: project.tasks.filter((task) => task.text.trim()).map((task) => task.text),
    materials: project.materials.filter(isBillable).map((m) => ({
      name: m.name || "—",
      qty: m.qty,
      price: m.price || 0,
      amount: (m.qty || 0) * (m.price || 0),
    })),
    laborHours: project.laborHours,
    laborRate: project.laborRate,
    totals: totals(project),
    depositPercent: project.depositPercent || 0,
    paymentTerms: project.paymentTerms || "",
    validityDays: project.type === "quote" ? project.validityDays || 0 : 0,
    notes: project.notes,
    signatures: [
      `${contractor.business || contractor.name || "Contractor"} signature`,
      "Date",
      ...(project.type === "quote"
        ? [`Client signature${project.client ? ` — ${project.client}` : ""}`, "Date"]
        : []),
    ],
    disclaimer:
      project.type === "quote"
        ? "This quote is an estimate based on the work visible at the time of assessment. Hidden damage or changes to scope may affect the final price."
        : "Thank you for your business. Payment is due on the terms noted above.",
    currency,
  };
}

export type DocumentModel = ReturnType<typeof documentModel>;

export function documentFilename(model: DocumentModel) {
  const name = model.job.replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 80) || "job";
  return `JobPix-${model.heading}-${name}-${model.ref}.pdf`;
}
