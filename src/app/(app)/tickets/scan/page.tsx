import Link from "next/link";
import { IconCamera } from "@/components/icons";
import { ScanWidget } from "./scan-widget";

export const dynamic = "force-dynamic";

const STEPS = [
  { title: "Photo", description: "L'operateur prend une photo du bon papier issu de l'imprimante." },
  { title: "Lecture IA", description: "Le systeme lit automatiquement les champs du bon (OCR)." },
  { title: "Pre-remplissage", description: "Le formulaire de bon est pre-rempli avec les valeurs lues." },
  { title: "Validation utilisateur", description: "L'operateur verifie et corrige les valeurs avant enregistrement." },
  { title: "Enregistrement", description: "Le bon est enregistre comme pour une saisie manuelle." },
];

export default function ScanTicketPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <span className="rounded-lg bg-tpf-blue/10 p-2 text-tpf-blue">
          <IconCamera className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Scanner un bon</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Preparation du futur mode de lecture automatique des bons papier par intelligence artificielle.
          </p>
        </div>
      </div>

      <div className="card p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Workflow prevu</h2>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-1 rounded-lg border border-gray-200 p-3 text-center dark:border-slate-700">
              <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-tpf-blue text-xs font-bold text-white">
                {i + 1}
              </span>
              <span className="text-xs font-semibold text-gray-800 dark:text-slate-200">{step.title}</span>
              <span className="text-[11px] text-gray-500 dark:text-slate-400">{step.description}</span>
            </li>
          ))}
        </ol>
      </div>

      <ScanWidget />

      <div className="text-center">
        <Link href="/tickets/new" className="text-sm font-medium text-tpf-blue hover:underline">
          Utiliser la saisie manuelle a la place
        </Link>
      </div>
    </div>
  );
}
