import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  isWithinInterval,
  parseISO,
} from "date-fns";
import type { ProductionLog, WeighbridgeTicket } from "@/lib/types";

export type Period = "day" | "week" | "month" | "year";

/** poids net = poids brut - tare, sauf si deja saisi manuellement */
export function computeNetWeight(
  grossKg: number,
  tareKg: number,
  netKg?: number | null,
): number {
  if (netKg !== null && netKg !== undefined && !Number.isNaN(netKg)) {
    return netKg;
  }
  return Math.max(grossKg - tareKg, 0);
}

export function getPeriodRange(period: Period, reference: Date = new Date()) {
  switch (period) {
    case "day":
      return { start: startOfDay(reference), end: endOfDay(reference) };
    case "week":
      return {
        start: startOfWeek(reference, { weekStartsOn: 1 }),
        end: endOfWeek(reference, { weekStartsOn: 1 }),
      };
    case "month":
      return { start: startOfMonth(reference), end: endOfMonth(reference) };
    case "year":
      return { start: startOfYear(reference), end: endOfYear(reference) };
  }
}

export function isDateInRange(dateStr: string, start: Date, end: Date) {
  const date = parseISO(dateStr);
  return isWithinInterval(date, { start, end });
}

export function sumNetWeightKg(tickets: WeighbridgeTicket[]) {
  return tickets.reduce((acc, t) => acc + (t.net_weight_kg ?? 0), 0);
}

export function ticketsInPeriod(
  tickets: WeighbridgeTicket[],
  period: Period,
  reference: Date = new Date(),
) {
  const { start, end } = getPeriodRange(period, reference);
  return tickets.filter((t) => isDateInRange(t.ticket_date, start, end));
}

export function productionInPeriod(
  logs: ProductionLog[],
  period: Period,
  reference: Date = new Date(),
) {
  const { start, end } = getPeriodRange(period, reference);
  return logs.filter((l) => isDateInRange(l.production_date, start, end));
}

/** Separation camions TPF / clients exterieurs */
export function splitByTruckType(tickets: WeighbridgeTicket[]) {
  const tpf = tickets.filter((t) => t.truck_type === "TPF");
  const exterieur = tickets.filter((t) => t.truck_type === "Exterieur");

  return {
    tpf: {
      tonnageKg: sumNetWeightKg(tpf),
      passages: tpf.length,
    },
    exterieur: {
      tonnageKg: sumNetWeightKg(exterieur),
      passages: exterieur.length,
    },
  };
}

/** Chiffre d'affaires estime d'un bon, si un prix a la tonne est renseigne */
export function computeTicketRevenue(ticket: WeighbridgeTicket): number {
  if (!ticket.price_per_ton) return 0;
  return (ticket.net_weight_kg / 1000) * ticket.price_per_ton;
}

export function sumRevenue(tickets: WeighbridgeTicket[]) {
  return tickets.reduce((acc, t) => acc + computeTicketRevenue(t), 0);
}

export function groupTonnageByProduct(tickets: WeighbridgeTicket[]) {
  const map = new Map<string, { name: string; tonnageKg: number; revenue: number }>();
  for (const t of tickets) {
    const key = t.product_id;
    const name = t.products?.name ?? "Inconnu";
    const current = map.get(key) ?? { name, tonnageKg: 0, revenue: 0 };
    current.tonnageKg += t.net_weight_kg ?? 0;
    current.revenue += computeTicketRevenue(t);
    map.set(key, current);
  }
  return [...map.values()].sort((a, b) => b.tonnageKg - a.tonnageKg);
}

export function groupTonnageByClient(tickets: WeighbridgeTicket[]) {
  const map = new Map<string, { name: string; tonnageKg: number; revenue: number; passages: number }>();
  for (const t of tickets) {
    const key = t.client_id ?? "sans-client";
    const name = t.clients?.name ?? "Sans client";
    const current = map.get(key) ?? { name, tonnageKg: 0, revenue: 0, passages: 0 };
    current.tonnageKg += t.net_weight_kg ?? 0;
    current.revenue += computeTicketRevenue(t);
    current.passages += 1;
    map.set(key, current);
  }
  return [...map.values()].sort((a, b) => b.tonnageKg - a.tonnageKg);
}

export function averageTonnagePerTruck(tickets: WeighbridgeTicket[]) {
  if (tickets.length === 0) return 0;
  return sumNetWeightKg(tickets) / tickets.length;
}

/** rendement machine = tonnage produit / heures travaillees */
export function computeMachineYield(logs: ProductionLog[]) {
  const totalTonnageKg = logs.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0);
  const totalHours = logs.reduce((acc, l) => acc + (l.hours_worked ?? 0), 0);
  if (totalHours === 0) return 0;
  return totalTonnageKg / totalHours;
}

export function groupProductionByMachine(logs: ProductionLog[]) {
  const machines = ["Concasseur", "Cribleur", "Autre"] as const;
  return machines.map((machine) => {
    const machineLogs = logs.filter((l) => l.machine === machine);
    return {
      machine,
      tonnageKg: machineLogs.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0),
      hours: machineLogs.reduce((acc, l) => acc + (l.hours_worked ?? 0), 0),
      yieldPerHour: computeMachineYield(machineLogs),
      incidents: machineLogs.filter((l) => l.observation !== "Normal").length,
    };
  });
}

/**
 * Stock final = stock initial + production declaree + entrees utilisables - sorties vendues
 */
export function computeTheoreticalStock({
  initialKg,
  productionKg,
  entriesUsableKg,
  exitsSoldKg,
  correctionsKg = 0,
}: {
  initialKg: number;
  productionKg: number;
  entriesUsableKg: number;
  exitsSoldKg: number;
  correctionsKg?: number;
}) {
  return initialKg + productionKg + entriesUsableKg - exitsSoldKg + correctionsKg;
}

export function kgToTons(kg: number) {
  return kg / 1000;
}

export function formatTons(kg: number, decimals = 2) {
  return `${kgToTons(kg).toFixed(decimals)} t`;
}
