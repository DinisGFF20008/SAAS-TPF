import Link from "next/link";
import { format } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPeriodRange, type Period } from "@/lib/calculations";
import type { ProductionLog, WeighbridgeTicket } from "@/lib/types";
import { ReportActions } from "./report-actions";

export const dynamic = "force-dynamic";

const PRESETS: { key: Period; label: string }[] = [
  { key: "day", label: "Aujourd'hui" },
  { key: "week", label: "Cette semaine" },
  { key: "month", label: "Ce mois" },
  { key: "year", label: "Cette annee" },
];

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: { date_from?: string; date_to?: string };
}) {
  const today = new Date();
  const defaultRange = getPeriodRange("month", today);
  const dateFrom = searchParams.date_from ?? format(defaultRange.start, "yyyy-MM-dd");
  const dateTo = searchParams.date_to ?? format(defaultRange.end, "yyyy-MM-dd");

  const supabase = createSupabaseServerClient();

  const [{ data: tickets }, { data: production }] = await Promise.all([
    supabase
      .from("weighbridge_tickets")
      .select("*, clients(id, name), products(id, name, unit)")
      .gte("ticket_date", dateFrom)
      .lte("ticket_date", dateTo)
      .order("ticket_date", { ascending: true }),
    supabase
      .from("production_logs")
      .select("*, products(id, name, unit)")
      .gte("production_date", dateFrom)
      .lte("production_date", dateTo)
      .order("production_date", { ascending: true }),
  ]);

  const ticketList = (tickets ?? []) as unknown as WeighbridgeTicket[];
  const productionList = (production ?? []) as unknown as ProductionLog[];
  const rangeLabel = `${dateFrom} au ${dateTo}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Rapports</h1>
        <p className="text-sm text-gray-500">
          Exports PDF et Excel des bons de pesee et de la production, avec le logo TPF.
        </p>
      </div>

      <div className="card space-y-4 p-4">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => {
            const range = getPeriodRange(preset.key, today);
            return (
              <Link
                key={preset.key}
                href={`/reports?date_from=${format(range.start, "yyyy-MM-dd")}&date_to=${format(range.end, "yyyy-MM-dd")}`}
                className="btn-secondary"
              >
                {preset.label}
              </Link>
            );
          })}
        </div>

        <form className="flex flex-wrap items-end gap-3" method="get">
          <div>
            <label className="label">Du</label>
            <input type="date" name="date_from" defaultValue={dateFrom} className="input" />
          </div>
          <div>
            <label className="label">Au</label>
            <input type="date" name="date_to" defaultValue={dateTo} className="input" />
          </div>
          <button type="submit" className="btn-primary">Appliquer la periode</button>
        </form>

        <p className="text-sm text-gray-500">
          Periode selectionnee : <span className="font-medium text-gray-800">{rangeLabel}</span> -{" "}
          {ticketList.length} bon(s), {productionList.length} declaration(s) de production.
        </p>
      </div>

      <ReportActions tickets={ticketList} production={productionList} rangeLabel={rangeLabel} />
    </div>
  );
}
