import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { DocumentModel } from "./document-model";

type Palette = { ink: [number, number, number]; accent: [number, number, number] };

/** Resolve the existing paper theme's semantic colors, including oklch, through the browser. */
export function documentPalette(element: Element): Palette {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser couldn't prepare PDF colors.");
  const styles = getComputedStyle(element);
  const color = (token: string): [number, number, number] => {
    context.fillStyle = styles.getPropertyValue(token).trim();
    context.fillRect(0, 0, 1, 1);
    const data = context.getImageData(0, 0, 1, 1).data;
    return [(data[0] ?? 0) / 255, (data[1] ?? 0) / 255, (data[2] ?? 0) / 255];
  };
  const primary = color("--primary");
  // Paper stays white even when the app is in dark mode; use the contrasting theme role.
  const ink =
    primary.reduce((sum, channel) => sum + channel, 0) > 1.8
      ? color("--primary-foreground")
      : primary;
  return { ink, accent: color("--ai") };
}

/** Wrap at words, then glyph boundaries for long words; preserve explicit blank lines. */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  return text
    .replace(/\t/g, "    ")
    .split(/\r\n|\r|\n/)
    .flatMap((paragraph) => {
      const lines: string[] = [];
      let line = "";
      for (const word of paragraph.split(/ +/)) {
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) <= width) {
          line = next;
          continue;
        }
        if (line) {
          lines.push(line);
          line = "";
        }
        for (const char of word) {
          if (font.widthOfTextAtSize(line + char, size) > width && line) {
            lines.push(line);
            line = "";
          }
          line += char;
        }
      }
      lines.push(line);
      return lines;
    });
}

async function logoPng(src: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 600 / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Couldn't include your business logo in the PDF.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

/** Browser event-handler import only. No job data ever leaves the device. */
export async function generateDocumentPdf(model: DocumentModel, palette: Palette): Promise<Blob> {
  const response = await fetch("/fonts/DejaVuSans.ttf");
  if (!response.ok)
    throw new Error("Couldn't load the PDF font. Reconnect and try again, or use Print / PDF.");
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(await response.arrayBuffer(), { subset: true });
  const charset = new Set(font.getCharacterSet());
  const fmt = (value: number) =>
    value.toLocaleString(undefined, { style: "currency", currency: model.currency });
  const ink = rgb(...palette.ink);
  const accent = rgb(...palette.accent);
  const W = 595.28,
    H = 841.89,
    margin = 42,
    bottom = 54,
    width = W - margin * 2;
  let page = doc.addPage([W, H]);
  let y = H - margin;
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - margin;
  };
  const ensure = (height: number) => {
    if (y - height < bottom) newPage();
  };
  const draw = (text: string, x: number, top: number, size = 10) => {
    for (const char of text) {
      const code = char.codePointAt(0);
      if (code !== undefined && !charset.has(code)) {
        throw new Error(
          `PDF font cannot display “${char}”. Your job is unchanged. Use Print / PDF to preserve this text.`,
        );
      }
    }
    page.drawText(text, { x, y: top - size, size, font, color: ink });
  };
  const text = (value: string, size = 10, x = margin, maxWidth = width) => {
    for (const line of wrap(value, font, size, maxWidth)) {
      ensure(size + 5);
      draw(line, x, y, size);
      y -= size + 5;
    }
  };
  const rule = () => {
    ensure(12);
    page.drawLine({
      start: { x: margin, y },
      end: { x: W - margin, y },
      thickness: 1,
      color: accent,
    });
    y -= 12;
  };
  const section = (label: string) => {
    ensure(48);
    y -= 10;
    text(label, 13);
  };
  const pair = (label: string, value: string, size = 10) => {
    const left = wrap(label, font, size, width * 0.67);
    const right = wrap(value, font, size, width * 0.28);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      ensure(size + 5);
      draw(left[i] ?? "", margin, y, size);
      const r = right[i] ?? "";
      draw(r, W - margin - font.widthOfTextAtSize(r, size), y, size);
      y -= size + 5;
    }
  };

  doc.setTitle(`${model.heading} — ${model.job}`);
  doc.setAuthor(model.business);
  doc.setCreator("JobPix");
  if (model.logo) {
    try {
      const logo = await doc.embedPng(await logoPng(model.logo));
      const scale = Math.min(160 / logo.width, 48 / logo.height);
      page.drawImage(logo, {
        x: margin,
        y: y - logo.height * scale,
        width: logo.width * scale,
        height: logo.height * scale,
      });
      y -= logo.height * scale + 14;
    } catch {
      throw new Error(
        "Couldn't include your business logo. Your job is unchanged; use Print / PDF or try again.",
      );
    }
  }
  text(model.business, 21);
  text(`${model.heading}   •   Ref ${model.ref}   •   ${model.date}`, 12);
  model.contact.forEach((line) => text(line));
  y -= 8;
  rule();
  section("Prepared for");
  text(model.client);
  if (model.address) text(model.address);
  section("Job");
  text(model.job);
  if (model.scope) {
    section("Scope of work");
    text(model.scope);
  }
  model.tasks.forEach((task) => text(`• ${task}`));
  if (model.materials.length) {
    section("Materials");
    const starts = [margin, margin + 273, margin + 317, margin + 412];
    const widths = [263, 34, 85, width - 412];
    const cells = (values: string[], header = false) => {
      const rows = values.map((v, i) => wrap(v, font, 9, widths[i] ?? 80));
      const height = Math.max(...rows.map((r) => r.length)) * 14 + 8;
      // Keep normal rows intact; exceptionally long rows continue rather than truncate.
      if (height < H - margin - bottom && y - height < bottom) {
        newPage();
        tableHeader();
      }
      for (let line = 0; line < Math.max(...rows.map((r) => r.length)); line++) {
        if (y - 14 < bottom) {
          newPage();
          if (!header) tableHeader();
        }
        rows.forEach((r, i) => draw(r[line] ?? "", starts[i] ?? margin, y, 9));
        y -= 14;
      }
      y -= 4;
    };
    const tableHeader = () => cells(["Item", "Qty", "Unit Price", "Amount"], true);
    tableHeader();
    model.materials.forEach((m) => cells([m.name, String(m.qty), fmt(m.price), fmt(m.amount)]));
  }
  section("Labor");
  pair(`${model.laborHours} hrs @ ${fmt(model.laborRate)}/hr`, fmt(model.totals.labor));
  ensure(100 + model.totals.taxLines.length * 15);
  y -= 16;
  rule();
  pair("Materials", fmt(model.totals.materials));
  pair("Labor", fmt(model.totals.labor));
  model.totals.taxLines.forEach((line) => pair(`${line.label} (${line.rate}%)`, fmt(line.amount)));
  y -= 5;
  pair("Total", fmt(model.totals.total), 16);
  if (model.depositPercent)
    pair(
      `Deposit due (${model.depositPercent}%)`,
      fmt((model.totals.total * model.depositPercent) / 100),
    );
  if (model.paymentTerms) {
    section("Payment terms");
    text(model.paymentTerms);
  }
  if (model.validityDays) {
    section("Quote valid for");
    text(`${model.validityDays} days from the date above`);
  }
  if (model.notes) {
    section("Notes");
    text(model.notes);
  }
  for (const label of model.signatures) {
    ensure(65);
    y -= 35;
    rule();
    text(label, 9);
  }
  section("");
  text(model.disclaimer, 9);
  const pages = doc.getPages();
  pages.forEach((p, i) =>
    p.drawText(`Prepared with JobPix   •   ${i + 1} / ${pages.length}`, {
      x: margin,
      y: 25,
      size: 8,
      font,
      color: ink,
    }),
  );
  const bytes = await doc.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}
