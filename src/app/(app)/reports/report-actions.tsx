"use client";

import { useState } from "react";
import { exportPdfReport } from "@/lib/export/pdf";
import { exportExcelReport } from "@/lib/export/excel";
import {
  splitByTruckType,
  groupTonnageByClient,
  groupTonnageByProduct,
  computeTicketRevenue,
  formatTons,
  kgToTons,
} from "@/lib/calculations";
import type { ProductionLog, WeighbridgeTicket } from "@/lib/types";

function ticketRows(tickets: WeighbridgeTicket[]) {
  return tickets.map((t) => [
    t.ticket_date,
    t.ticket_time?.slice(0, 5) ?? "",
    t.ticket_number,
    t.clients?.name ?? "-",
    t.carrier ?? "-",
    t.plate,
    t.truck_type,
    t.products?.name ?? "-",
    t.operation,
    t.gross_weight_kg,
    t.tare_weight_kg,
    t.net_weight_kg,
    computeTicketRevenue(t).toFixed(2),
  ]);
}

const TICKET_COLUMNS = [
  "Date",
  "Heure",
  "N Bon",
  "Client",
  "Transporteur",
  "Immat.",
  "Type",
  "Produit",
  "Operation",
  "Brut (kg)",
  "Tare (kg)",
  "Net (kg)",
  "CA (EUR)",
];

export function ReportActions({
  tickets,
  production,
  rangeLabel,
}: {
  tickets: WeighbridgeTicket[];
  production: ProductionLog[];
  rangeLabel: string;
}) {
  const [loading, setLoading] = useState<string | null>(null);

  async function run(key: string, fn: () => Promise<void>) {
    setLoading(key);
    try {
      await fn();
    } finally {
      setLoading(null);
    }
  }

  const split = splitByTruckType(tickets);
  const byClient = groupTonnageByClient(tickets);
  const byProduct = groupTonnageByProduct(tickets);

  const summary = [
    { label: "Total bons", value: String(tickets.length) },
    { label: "Tonnage TPF", value: formatTons(split.tpf.tonnageKg) },
    { label: "Tonnage exterieur", value: formatTons(split.exterieur.tonnageKg) },
  ];

  const reports = [
    {
      key: "tickets",
      title: "Rapport des bons de pesee",
      description: "Ensemble des bons sur la periode selectionnee.",
      pdf: () =>
        exportPdfReport({
          title: "Rapport bons de pesee",
          subtitle: rangeLabel,
          columns: TICKET_COLUMNS,
          rows: ticketRows(tickets),
          summary,
          filename: `rapport-bons-${Date.now()}.pdf`,
        }),
      excel: () =>
        exportExcelReport({
          filename: `rapport-bons-${Date.now()}.xlsx`,
          title: `Rapport bons de pesee - ${rangeLabel}`,
          sheets: [{ name: "Bons", columns: TICKET_COLUMNS, rows: ticketRows(tickets) }],
        }),
    },
    {
      key: "tpf",
      title: "Rapport camions TPF",
      description: "Tonnage et passages realises par la flotte TPF.",
      pdf: () =>
        exportPdfReport({
          title: "Rapport camions TPF",
          subtitle: rangeLabel,
          columns: TICKET_COLUMNS,
          rows: ticketRows(tickets.filter((t) => t.truck_type === "TPF")),
          summary: [
            { label: "Passages TPF", value: String(split.tpf.passages) },
            { label: "Tonnage TPF", value: formatTons(split.tpf.tonnageKg) },
          ],
          filename: `rapport-tpf-${Date.now()}.pdf`,
        }),
      excel: () =>
        exportExcelReport({
          filename: `rapport-tpf-${Date.now()}.xlsx`,
          title: `Rapport camions TPF - ${rangeLabel}`,
          sheets: [
            {
              name: "Camions TPF",
              columns: TICKET_COLUMNS,
              rows: ticketRows(tickets.filter((t) => t.truck_type === "TPF")),
            },
          ],
        }),
    },
    {
      key: "exterieur",
      title: "Rapport clients exterieurs",
      description: "Tonnage et passages realises par les clients exterieurs.",
      pdf: () =>
        exportPdfReport({
          title: "Rapport clients exterieurs",
          subtitle: rangeLabel,
          columns: TICKET_COLUMNS,
          rows: ticketRows(tickets.filter((t) => t.truck_type === "Exterieur")),
          summary: [
            { label: "Passages exterieurs", value: String(split.exterieur.passages) },
            { label: "Tonnage exterieur", value: formatTons(split.exterieur.tonnageKg) },
          ],
          filename: `rapport-exterieur-${Date.now()}.pdf`,
        }),
      excel: () =>
        exportExcelReport({
          filename: `rapport-exterieur-${Date.now()}.xlsx`,
          title: `Rapport clients exterieurs - ${rangeLabel}`,
          sheets: [
            {
              name: "Exterieur",
              columns: TICKET_COLUMNS,
              rows: ticketRows(tickets.filter((t) => t.truck_type === "Exterieur")),
            },
          ],
        }),
    },
    {
      key: "client",
      title: "Rapport par client",
      description: "Tonnage, passages et CA estime regroupes par client.",
      pdf: () =>
        exportPdfReport({
          title: "Rapport par client",
          subtitle: rangeLabel,
          columns: ["Client", "Tonnage (t)", "Passages", "CA estime (EUR)"],
          rows: byClient.map((c) => [
            c.name,
            kgToTons(c.tonnageKg).toFixed(2),
            c.passages,
            c.revenue.toFixed(2),
          ]),
          filename: `rapport-clients-${Date.now()}.pdf`,
        }),
      excel: () =>
        exportExcelReport({
          filename: `rapport-clients-${Date.now()}.xlsx`,
          title: `Rapport par client - ${rangeLabel}`,
          sheets: [
            {
              name: "Par client",
              columns: ["Client", "Tonnage (t)", "Passages", "CA estime (EUR)"],
              rows: byClient.map((c) => [
                c.name,
                Number(kgToTons(c.tonnageKg).toFixed(2)),
                c.passages,
                Number(c.revenue.toFixed(2)),
              ]),
            },
          ],
        }),
    },
    {
      key: "product",
      title: "Rapport par produit",
      description: "Tonnage et CA estime regroupes par produit.",
      pdf: () =>
        exportPdfReport({
          title: "Rapport par produit",
          subtitle: rangeLabel,
          columns: ["Produit", "Tonnage (t)", "CA estime (EUR)"],
          rows: byProduct.map((p) => [p.name, kgToTons(p.tonnageKg).toFixed(2), p.revenue.toFixed(2)]),
          filename: `rapport-produits-${Date.now()}.pdf`,
        }),
      excel: () =>
        exportExcelReport({
          filename: `rapport-produits-${Date.now()}.xlsx`,
          title: `Rapport par produit - ${rangeLabel}`,
          sheets: [
            {
              name: "Par produit",
              columns: ["Produit", "Tonnage (t)", "CA estime (EUR)"],
              rows: byProduct.map((p) => [p.name, Number(kgToTons(p.tonnageKg).toFixed(2)), Number(p.revenue.toFixed(2))]),
            },
          ],
        }),
    },
    {
      key: "production",
      title: "Rapport production machine",
      description: "Production declaree par machine (concasseur, cribleur, autre).",
      pdf: () =>
        exportPdfReport({
          title: "Rapport production machine",
          subtitle: rangeLabel,
          columns: ["Date", "Machine", "Debut", "Fin", "Heures", "Produit", "Tonnage (kg)", "Operateur", "Observation"],
          rows: production.map((l) => [
            l.production_date,
            l.machine,
            l.start_time?.slice(0, 5) ?? "",
            l.end_time?.slice(0, 5) ?? "",
            l.hours_worked,
            l.products?.name ?? "-",
            l.tonnage_declared_kg,
            l.operator ?? "-",
            l.observation,
          ]),
          filename: `rapport-production-${Date.now()}.pdf`,
        }),
      excel: () =>
        exportExcelReport({
          filename: `rapport-production-${Date.now()}.xlsx`,
          title: `Rapport production machine - ${rangeLabel}`,
          sheets: [
            {
              name: "Production",
              columns: ["Date", "Machine", "Debut", "Fin", "Heures", "Produit", "Tonnage (kg)", "Operateur", "Observation"],
              rows: production.map((l) => [
                l.production_date,
                l.machine,
                l.start_time?.slice(0, 5) ?? "",
                l.end_time?.slice(0, 5) ?? "",
                l.hours_worked,
                l.products?.name ?? "-",
                l.tonnage_declared_kg,
                l.operator ?? "-",
                l.observation,
              ]),
            },
          ],
        }),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {reports.map((r) => (
        <div key={r.key} className="card flex flex-col gap-3 p-4">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-slate-100">{r.title}</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">{r.description}</p>
          </div>
          <div className="mt-auto flex gap-2">
            <button
              className="btn-secondary flex-1"
              disabled={loading === r.key}
              onClick={() => run(r.key, r.pdf)}
            >
              {loading === r.key ? "..." : "Export PDF"}
            </button>
            <button
              className="btn-secondary flex-1"
              disabled={loading === r.key}
              onClick={() => run(r.key, r.excel)}
            >
              {loading === r.key ? "..." : "Export Excel"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
