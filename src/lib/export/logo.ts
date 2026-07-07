"use client";

let cachedLogo: string | null = null;

/** Rasterise le logo SVG public en PNG (data URL) pour l'integrer dans les exports PDF. */
export async function getLogoPngDataUrl(): Promise<string | null> {
  if (cachedLogo) return cachedLogo;
  if (typeof window === "undefined") return null;

  try {
    const response = await fetch("/logo-tpf.svg");
    const svgText = await response.text();
    const svgBlob = new Blob([svgText], { type: "image/svg+xml" });
    const url = URL.createObjectURL(svgBlob);

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 160;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas non supporte"));
          return;
        }
        ctx.drawImage(img, 0, 0, 640, 160);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = url;
    });

    URL.revokeObjectURL(url);
    cachedLogo = dataUrl;
    return dataUrl;
  } catch {
    return null;
  }
}
