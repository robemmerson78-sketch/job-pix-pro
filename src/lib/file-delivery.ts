/** Invoked only by a user click, after generation has finished. */
export async function deliverPdf(blob: Blob, filename: string, share: boolean) {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      // File sharing can be advertised but refused by the browser; fall back to download.
    }
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
