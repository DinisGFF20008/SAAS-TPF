import clsx from "clsx";

export function KpiCard({
  label,
  value,
  sublabel,
  accent = "blue",
  icon,
}: {
  label: string;
  value: string;
  sublabel?: string;
  accent?: "blue" | "green" | "gray";
  icon?: React.ReactNode;
}) {
  return (
    <div className="card animate-fade-in flex flex-col gap-2 p-4 transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          {label}
        </span>
        {icon && (
          <span
            className={clsx("rounded-md p-1.5", {
              "bg-tpf-blue/10 text-tpf-blue": accent === "blue",
              "bg-tpf-green-light text-tpf-green": accent === "green",
              "bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400": accent === "gray",
            })}
          >
            {icon}
          </span>
        )}
      </div>
      <span className="text-2xl font-bold text-gray-900 dark:text-slate-100">{value}</span>
      {sublabel && <span className="text-xs text-gray-500 dark:text-slate-400">{sublabel}</span>}
    </div>
  );
}
