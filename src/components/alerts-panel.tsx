import Link from "next/link";
import { IconAlertTriangle } from "@/components/icons";
import type { Alert } from "@/lib/calculations";

const SEVERITY_STYLES: Record<Alert["severity"], string> = {
  critical: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
  warning: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
  info: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300",
};

export function AlertsPanel({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) {
    return (
      <div className="card animate-fade-in flex items-center gap-3 border-tpf-green-light p-4 text-sm text-tpf-green">
        <IconAlertTriangle className="h-5 w-5 shrink-0" />
        Aucune alerte active : l&apos;exploitation est dans les parametres normaux.
      </div>
    );
  }

  return (
    <div className="card animate-fade-in space-y-2 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-300">
        Alertes ({alerts.length})
      </h3>
      <ul className="space-y-2">
        {alerts.map((alert) => (
          <li
            key={alert.id}
            className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-sm ${SEVERITY_STYLES[alert.severity]}`}
          >
            <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold">{alert.title}</p>
              <p className="text-xs opacity-90">{alert.message}</p>
            </div>
            {alert.href && (
              <Link href={alert.href} className="text-xs font-medium underline underline-offset-2">
                Voir
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
