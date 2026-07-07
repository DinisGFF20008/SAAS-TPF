import { IconUpload, IconFileText, IconTruck } from "@/components/icons";

export const dynamic = "force-dynamic";

const MODES = [
  {
    icon: IconFileText,
    title: "Import CSV",
    description: "Import d'un fichier .csv exporte depuis un autre outil (tableur, ancien logiciel de pesee).",
    steps: ["Depot du fichier .csv", "Association des colonnes aux champs du bon", "Previsualisation et detection des erreurs", "Validation et import en masse"],
  },
  {
    icon: IconUpload,
    title: "Import Excel",
    description: "Import d'un classeur .xlsx (feuille de pesees quotidiennes ou historique Excel existant).",
    steps: ["Depot du fichier .xlsx", "Selection de la feuille et de la ligne d'en-tete", "Previsualisation et detection des erreurs", "Validation et import en masse"],
  },
  {
    icon: IconTruck,
    title: "Connexion terminal de pesee",
    description: "Connexion automatique future au terminal Arpege Master K / IDE 500 (liaison serie ou reseau).",
    steps: ["Configuration de la connexion au terminal", "Reception automatique des pesees", "Pre-remplissage du bon correspondant", "Validation par l'operateur avant enregistrement"],
  },
];

export default function ImportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Import des pesees</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          Architecture prevue pour les futurs modes d&apos;alimentation automatique des bons de pesee. Ces modules ne sont
          pas encore actifs : la saisie manuelle reste le mode de fonctionnement actuel.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {MODES.map((mode) => (
          <div key={mode.title} className="card flex flex-col gap-3 p-5">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-tpf-blue/10 p-2 text-tpf-blue">
                <mode.icon className="h-5 w-5" />
              </span>
              <h2 className="font-semibold text-gray-900 dark:text-slate-100">{mode.title}</h2>
              <span className="badge ml-auto bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-400">Bientot disponible</span>
            </div>
            <p className="text-sm text-gray-600 dark:text-slate-400">{mode.description}</p>
            <ol className="space-y-1.5 text-xs text-gray-500 dark:text-slate-400">
              {mode.steps.map((step, i) => (
                <li key={step} className="flex gap-2">
                  <span className="font-semibold text-tpf-blue">{i + 1}.</span>
                  {step}
                </li>
              ))}
            </ol>
            <button type="button" disabled className="btn-secondary mt-auto opacity-60">
              Configurer (bientot disponible)
            </button>
          </div>
        ))}
      </div>

      <div className="card p-4 text-xs text-gray-500 dark:text-slate-400">
        Note technique : chaque bon de pesee porte un champ <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">source</code>
        {" "}(<code className="rounded bg-gray-100 px-1 dark:bg-slate-700">manuel</code>,{" "}
        <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">import</code> ou{" "}
        <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">automatique</code>) permettant de tracer l&apos;origine
        de la donnee des que ces modes seront actives.
      </div>
    </div>
  );
}
