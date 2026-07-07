import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subDays,
  subMonths,
  eachMonthOfInterval,
  isWithinInterval,
  parseISO,
  format,
} from "date-fns";
import type { Product, ProductionLog, StockLevel, WeighbridgeTicket } from "@/lib/types";

export type Period = "day" | "yesterday" | "week" | "month" | "year";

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
    case "yesterday": {
      const yesterday = subDays(reference, 1);
      return { start: startOfDay(yesterday), end: endOfDay(yesterday) };
    }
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

/** Plage personnalisee a partir de deux dates 'yyyy-MM-dd' (bornes incluses) */
export function getCustomRange(dateFrom: string, dateTo: string) {
  return { start: startOfDay(parseISO(dateFrom)), end: endOfDay(parseISO(dateTo)) };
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

/** Nombre de camions distincts (par immatriculation) ayant circule sur la periode */
export function countUniqueTrucks(tickets: WeighbridgeTicket[]) {
  return new Set(tickets.map((t) => t.plate)).size;
}

export function countUniqueClients(tickets: WeighbridgeTicket[]) {
  return new Set(tickets.filter((t) => t.client_id).map((t) => t.client_id)).size;
}

/** rendement machine = tonnage produit / heures travaillees */
export function computeMachineYield(logs: ProductionLog[]) {
  const totalTonnageKg = logs.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0);
  const totalHours = logs.reduce((acc, l) => acc + (l.hours_worked ?? 0), 0);
  if (totalHours === 0) return 0;
  return totalTonnageKg / totalHours;
}

/** disponibilite = (heures travaillees - temps d'arret) / heures travaillees, en % */
export function computeAvailabilityPercent(log: Pick<ProductionLog, "hours_worked" | "downtime_minutes">) {
  if (!log.hours_worked) return 0;
  const workedMinutes = log.hours_worked * 60;
  const availableMinutes = Math.max(workedMinutes - (log.downtime_minutes ?? 0), 0);
  return Math.min((availableMinutes / workedMinutes) * 100, 100);
}

export function computeAverageAvailability(logs: ProductionLog[]) {
  const withHours = logs.filter((l) => l.hours_worked > 0);
  if (withHours.length === 0) return 0;
  const totalWorked = withHours.reduce((acc, l) => acc + l.hours_worked * 60, 0);
  const totalDowntime = withHours.reduce((acc, l) => acc + (l.downtime_minutes ?? 0), 0);
  if (totalWorked === 0) return 0;
  return Math.min(((totalWorked - totalDowntime) / totalWorked) * 100, 100);
}

export function groupProductionByMachine(logs: ProductionLog[]) {
  const machines = ["Concasseur", "Cribleur", "Autre"] as const;
  return machines.map((machine) => {
    const machineLogs = logs.filter((l) => l.machine === machine);
    return {
      machine,
      tonnageKg: machineLogs.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0),
      hours: machineLogs.reduce((acc, l) => acc + (l.hours_worked ?? 0), 0),
      downtimeMinutes: machineLogs.reduce((acc, l) => acc + (l.downtime_minutes ?? 0), 0),
      stopsCount: machineLogs.reduce((acc, l) => acc + (l.stops_count ?? 0), 0),
      yieldPerHour: computeMachineYield(machineLogs),
      availabilityPercent: computeAverageAvailability(machineLogs),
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

// ---------------------------------------------------------------------
// Historique (comparaisons mensuelles / annuelles)
// ---------------------------------------------------------------------

/** Tonnage de bons regroupe par mois sur les N derniers mois (mois vides inclus) */
export function groupTicketsByMonth(tickets: WeighbridgeTicket[], monthsBack = 12, reference = new Date()) {
  const months = eachMonthOfInterval({
    start: subMonths(startOfMonth(reference), monthsBack - 1),
    end: startOfMonth(reference),
  });

  return months.map((monthStart) => {
    const monthKey = format(monthStart, "yyyy-MM");
    const monthTickets = tickets.filter((t) => t.ticket_date.startsWith(monthKey));
    return {
      month: monthKey,
      label: format(monthStart, "MM/yyyy"),
      tonnageKg: sumNetWeightKg(monthTickets),
      revenue: sumRevenue(monthTickets),
      passages: monthTickets.length,
    };
  });
}

export function groupProductionByMonth(logs: ProductionLog[], monthsBack = 12, reference = new Date()) {
  const months = eachMonthOfInterval({
    start: subMonths(startOfMonth(reference), monthsBack - 1),
    end: startOfMonth(reference),
  });

  return months.map((monthStart) => {
    const monthKey = format(monthStart, "yyyy-MM");
    const monthLogs = logs.filter((l) => l.production_date.startsWith(monthKey));
    return {
      month: monthKey,
      label: format(monthStart, "MM/yyyy"),
      tonnageKg: monthLogs.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0),
    };
  });
}

/** Regroupement par annee (comparaison d'une annee sur l'autre) */
export function groupTicketsByYear(tickets: WeighbridgeTicket[]) {
  const map = new Map<string, { tonnageKg: number; revenue: number; passages: number }>();
  for (const t of tickets) {
    const year = t.ticket_date.slice(0, 4);
    const current = map.get(year) ?? { tonnageKg: 0, revenue: 0, passages: 0 };
    current.tonnageKg += t.net_weight_kg ?? 0;
    current.revenue += computeTicketRevenue(t);
    current.passages += 1;
    map.set(year, current);
  }
  return [...map.entries()]
    .map(([year, v]) => ({ year, ...v }))
    .sort((a, b) => a.year.localeCompare(b.year));
}

export function groupProductionByYear(logs: ProductionLog[]) {
  const map = new Map<string, number>();
  for (const l of logs) {
    const year = l.production_date.slice(0, 4);
    map.set(year, (map.get(year) ?? 0) + (l.tonnage_declared_kg ?? 0));
  }
  return [...map.entries()]
    .map(([year, tonnageKg]) => ({ year, tonnageKg }))
    .sort((a, b) => a.year.localeCompare(b.year));
}

// ---------------------------------------------------------------------
// Alertes
// ---------------------------------------------------------------------

export type AlertSeverity = "info" | "warning" | "critical";

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  href?: string;
}

/** Stock faible / bientot en rupture, a partir des seuils min/max du produit */
export function computeStockAlerts(
  stockLevels: StockLevel[],
  products: Pick<Product, "id" | "name" | "min_stock_kg" | "max_stock_kg">[],
): Alert[] {
  const alerts: Alert[] = [];
  const productById = new Map(products.map((p) => [p.id, p]));

  for (const level of stockLevels) {
    const product = productById.get(level.product_id);
    if (!product || product.min_stock_kg === null || product.min_stock_kg === undefined) continue;

    const stock = level.current_stock_kg;
    const min = product.min_stock_kg;

    if (stock <= 0) {
      alerts.push({
        id: `stock-rupture-${product.id}`,
        severity: "critical",
        title: "Rupture de stock",
        message: `${product.name} : stock theorique epuise.`,
        href: "/stocks",
      });
    } else if (stock <= min) {
      alerts.push({
        id: `stock-faible-${product.id}`,
        severity: "warning",
        title: "Stock faible",
        message: `${product.name} : ${formatTons(stock)} restant (seuil mini ${formatTons(min)}).`,
        href: "/stocks",
      });
    } else if (stock <= min * 1.15) {
      alerts.push({
        id: `stock-bientot-rupture-${product.id}`,
        severity: "info",
        title: "Produit bientot en rupture",
        message: `${product.name} approche du seuil minimum (${formatTons(stock)}).`,
        href: "/stocks",
      });
    }
  }

  return alerts;
}

/**
 * Synthese du jour ("rapport automatique") : ce qu'il faut pour comprendre la
 * journee en moins de 30 secondes.
 */
export function computeDailySummary(
  tickets: WeighbridgeTicket[],
  production: ProductionLog[],
  dateStr: string = format(new Date(), "yyyy-MM-dd"),
) {
  const dayTickets = tickets.filter((t) => t.ticket_date === dateStr);
  const dayProduction = production.filter((l) => l.production_date === dateStr);

  const entryOps = ["Entree", "Decharge"];
  const entries = dayTickets.filter((t) => entryOps.includes(t.operation));
  const exits = dayTickets.filter((t) => t.operation === "Sortie");
  const split = splitByTruckType(dayTickets);
  const machineStats = groupProductionByMachine(dayProduction);
  const topProduct = groupTonnageByProduct(dayTickets)[0] ?? null;
  const topClient = groupTonnageByClient(dayTickets)[0] ?? null;

  return {
    date: dateStr,
    entriesKg: sumNetWeightKg(entries),
    exitsKg: sumNetWeightKg(exits),
    productionKg: dayProduction.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0),
    trucksCount: countUniqueTrucks(dayTickets),
    tpfPassages: split.tpf.passages,
    exteriorPassages: split.exterieur.passages,
    clientsCount: countUniqueClients(dayTickets),
    topProduct,
    topClient,
    machineStats: machineStats.filter((m) => m.hours > 0),
    revenue: sumRevenue(dayTickets),
  };
}

/**
 * Reconstruit l'evolution du stock total (kg) sur les N derniers jours a partir du
 * stock actuel et de l'historique des mouvements (stock(J) = stock actuel - somme des
 * mouvements posterieurs a J).
 */
export function computeStockHistory(
  movements: { movement_date: string; quantity_kg: number }[],
  currentTotalKg: number,
  days = 30,
  reference = new Date(),
) {
  const dayList: Date[] = [];
  for (let i = days - 1; i >= 0; i--) {
    dayList.push(subDays(startOfDay(reference), i));
  }

  return dayList.map((day) => {
    const dayStr = format(day, "yyyy-MM-dd");
    const futureMovementsSum = movements
      .filter((m) => m.movement_date > dayStr)
      .reduce((acc, m) => acc + m.quantity_kg, 0);

    return {
      label: format(day, "dd/MM"),
      value: Number(kgToTons(currentTotalKg - futureMovementsSum).toFixed(2)),
    };
  });
}

/** Arrets machine prolonges, production anormalement faible, rendement sous la moyenne */
export function computeProductionAlerts(
  todayLogs: ProductionLog[],
  recentLogs: ProductionLog[],
  downtimeThresholdMinutes = 60,
): Alert[] {
  const alerts: Alert[] = [];

  for (const log of todayLogs) {
    if ((log.downtime_minutes ?? 0) >= downtimeThresholdMinutes) {
      alerts.push({
        id: `downtime-${log.id}`,
        severity: "warning",
        title: "Machine arretee longtemps",
        message: `${log.machine} : ${log.downtime_minutes} min d'arret${log.downtime_cause ? ` (${log.downtime_cause})` : ""}.`,
        href: "/production",
      });
    }
  }

  const machines = ["Concasseur", "Cribleur"] as const;
  for (const machine of machines) {
    const machineRecent = recentLogs.filter((l) => l.machine === machine && l.hours_worked > 0);
    const machineToday = todayLogs.filter((l) => l.machine === machine && l.hours_worked > 0);
    if (machineRecent.length < 3 || machineToday.length === 0) continue;

    const averageYield = computeMachineYield(machineRecent);
    const todayYield = computeMachineYield(machineToday);

    if (averageYield > 0 && todayYield < averageYield * 0.6) {
      alerts.push({
        id: `low-production-${machine}`,
        severity: "warning",
        title: "Production anormalement faible",
        message: `${machine} : ${todayYield.toFixed(0)} kg/h aujourd'hui contre ${averageYield.toFixed(0)} kg/h en moyenne.`,
        href: "/production",
      });
    } else if (averageYield > 0 && todayYield < averageYield * 0.85) {
      alerts.push({
        id: `low-yield-${machine}`,
        severity: "info",
        title: "Rendement inferieur a la moyenne",
        message: `${machine} : rendement du jour ${todayYield.toFixed(0)} kg/h (moyenne ${averageYield.toFixed(0)} kg/h).`,
        href: "/production",
      });
    }
  }

  return alerts;
}
