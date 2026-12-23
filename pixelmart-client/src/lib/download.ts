import { toast } from "sonner";
import { apiFetch } from "./api";

/**
 * Downloads a purchased product. Real products come back as a short-lived signed
 * URL from private storage; seed/demo products deliver a generated file instead.
 */
export async function downloadProduct(productId: string) {
  try {
    const r = await apiFetch<{ data: { url: string | null; demo: boolean; productName?: string; fileType?: string } }>(
      `/api/downloads/${productId}`
    );
    if (r.data.url) {
      window.open(r.data.url, "_blank", "noopener");
      return;
    }
    const name = r.data.productName ?? "PixelMart product";
    const content = [
      `PixelMart — ${name}`,
      "=".repeat(Math.min(name.length + 12, 60)),
      "",
      "This is a demo download file generated for examination purposes.",
      "In production, purchased files are delivered from private storage",
      "through short-lived signed links after payment verification.",
      "",
      `Product: ${name}`,
      `File type: ${r.data.fileType ?? "—"}`,
      "Thank you for buying on PixelMart!",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-demo.txt`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Download failed");
  }
}
