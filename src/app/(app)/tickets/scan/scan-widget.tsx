"use client";

import { useState } from "react";
import { IconCamera } from "@/components/icons";

export function ScanWidget() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
  }

  return (
    <div className="card space-y-4 p-6">
      <label
        htmlFor="scan-photo"
        className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 p-10 text-center transition hover:border-tpf-blue dark:border-slate-600"
      >
        <IconCamera className="h-10 w-10 text-gray-400 dark:text-slate-500" />
        <span className="text-sm font-medium text-gray-700 dark:text-slate-300">
          {fileName ?? "Prendre ou importer une photo du bon papier"}
        </span>
        <span className="text-xs text-gray-400 dark:text-slate-500">JPG, PNG - photo nette et bien cadree recommandee</span>
        <input id="scan-photo" type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} />
      </label>

      {previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt="Apercu du bon scanne" className="mx-auto max-h-72 rounded-lg border border-gray-200 dark:border-slate-700" />
      )}

      <button type="button" disabled className="btn-primary w-full opacity-60">
        Analyser avec l&apos;IA (bientot disponible)
      </button>

      <p className="text-center text-xs text-gray-400 dark:text-slate-500">
        La lecture automatique n&apos;est pas encore active. En attendant, utilisez la saisie manuelle.
      </p>
    </div>
  );
}
