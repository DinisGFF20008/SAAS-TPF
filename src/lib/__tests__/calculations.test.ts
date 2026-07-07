import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeNetWeight,
  getPeriodRange,
  splitByTruckType,
  computeMachineYield,
  computeAvailabilityPercent,
  computeAverageAvailability,
  computeTheoreticalStock,
  computeStockAlerts,
  computeProductionAlerts,
  computeDailySummary,
  computeStockHistory,
  countUniqueTrucks,
  countUniqueClients,
} from "../calculations";
import type { Product, ProductionLog, StockLevel, WeighbridgeTicket } from "../types";

function makeTicket(overrides: Partial<WeighbridgeTicket>): WeighbridgeTicket {
  return {
    id: overrides.id ?? "ticket-1",
    ticket_number: "B-0001",
    ticket_date: "2026-07-06",
    ticket_time: "08:00:00",
    client_id: null,
    carrier: null,
    plate: "AA-111-BB",
    truck_type: "TPF",
    truck_id: null,
    product_id: "prod-1",
    operation: "Entree",
    gross_weight_kg: 20000,
    tare_weight_kg: 8000,
    net_weight_kg: 12000,
    price_per_ton: null,
    operator: null,
    observations: null,
    source: "manuel",
    created_by: null,
    created_at: "2026-07-06T08:00:00Z",
    updated_at: "2026-07-06T08:00:00Z",
    ...overrides,
  };
}

function makeProductionLog(overrides: Partial<ProductionLog>): ProductionLog {
  return {
    id: overrides.id ?? "log-1",
    production_date: "2026-07-06",
    machine: "Concasseur",
    start_time: "08:00:00",
    end_time: "12:00:00",
    hours_worked: 4,
    product_id: "prod-1",
    tonnage_declared_kg: 40000,
    stops_count: 0,
    downtime_minutes: 0,
    downtime_cause: null,
    operator: null,
    observation: "Normal",
    notes: null,
    created_by: null,
    created_at: "2026-07-06T08:00:00Z",
    updated_at: "2026-07-06T12:00:00Z",
    ...overrides,
  };
}

test("computeNetWeight: calcule brut - tare quand net non saisi", () => {
  assert.equal(computeNetWeight(20000, 8000), 12000);
  assert.equal(computeNetWeight(20000, 8000, null), 12000);
  assert.equal(computeNetWeight(20000, 8000, undefined), 12000);
});

test("computeNetWeight: respecte la saisie manuelle du net", () => {
  assert.equal(computeNetWeight(20000, 8000, 11500), 11500);
});

test("computeNetWeight: ne renvoie jamais un net negatif", () => {
  assert.equal(computeNetWeight(5000, 8000), 0);
});

test("getPeriodRange: les bornes sont coherentes pour chaque periode", () => {
  const reference = new Date("2026-07-15T12:00:00Z");
  for (const period of ["day", "yesterday", "week", "month", "year"] as const) {
    const { start, end } = getPeriodRange(period, reference);
    assert.ok(start <= end, `${period}: start doit etre <= end`);
  }
});

test("getPeriodRange: 'yesterday' est bien la veille de 'day'", () => {
  const reference = new Date("2026-07-15T12:00:00Z");
  const day = getPeriodRange("day", reference);
  const yesterday = getPeriodRange("yesterday", reference);
  assert.equal(yesterday.end.getDate(), day.start.getDate() - 1);
});

test("splitByTruckType: separe correctement TPF et exterieur", () => {
  const tickets = [
    makeTicket({ id: "1", truck_type: "TPF", net_weight_kg: 10000 }),
    makeTicket({ id: "2", truck_type: "TPF", net_weight_kg: 5000 }),
    makeTicket({ id: "3", truck_type: "Exterieur", net_weight_kg: 8000 }),
  ];
  const split = splitByTruckType(tickets);
  assert.equal(split.tpf.passages, 2);
  assert.equal(split.tpf.tonnageKg, 15000);
  assert.equal(split.exterieur.passages, 1);
  assert.equal(split.exterieur.tonnageKg, 8000);
});

test("countUniqueTrucks / countUniqueClients: comptent les distincts", () => {
  const tickets = [
    makeTicket({ id: "1", plate: "AA-111-BB", client_id: "c1" }),
    makeTicket({ id: "2", plate: "AA-111-BB", client_id: "c1" }),
    makeTicket({ id: "3", plate: "CC-222-DD", client_id: "c2" }),
    makeTicket({ id: "4", plate: "EE-333-FF", client_id: null }),
  ];
  assert.equal(countUniqueTrucks(tickets), 3);
  assert.equal(countUniqueClients(tickets), 2);
});

test("computeMachineYield: tonnage / heures", () => {
  const logs = [
    makeProductionLog({ id: "1", tonnage_declared_kg: 40000, hours_worked: 4 }),
    makeProductionLog({ id: "2", tonnage_declared_kg: 20000, hours_worked: 2 }),
  ];
  assert.equal(computeMachineYield(logs), 10000);
});

test("computeMachineYield: renvoie 0 si aucune heure travaillee", () => {
  assert.equal(computeMachineYield([]), 0);
});

test("computeAvailabilityPercent: reduit la disponibilite selon le temps d'arret", () => {
  const pct = computeAvailabilityPercent({ hours_worked: 4, downtime_minutes: 60 });
  assert.equal(pct, 75);
});

test("computeAvailabilityPercent: 100% sans arret", () => {
  assert.equal(computeAvailabilityPercent({ hours_worked: 8, downtime_minutes: 0 }), 100);
});

test("computeAvailabilityPercent: ne descend jamais sous 0 ni ne depasse 100", () => {
  assert.equal(computeAvailabilityPercent({ hours_worked: 1, downtime_minutes: 120 }), 0);
});

test("computeAverageAvailability: moyenne ponderee sur plusieurs logs", () => {
  const logs = [
    makeProductionLog({ id: "1", hours_worked: 4, downtime_minutes: 60 }),
    makeProductionLog({ id: "2", hours_worked: 4, downtime_minutes: 0 }),
  ];
  assert.equal(computeAverageAvailability(logs), 87.5);
});

test("computeTheoreticalStock: applique la formule officielle", () => {
  const stock = computeTheoreticalStock({
    initialKg: 100000,
    productionKg: 40000,
    entriesUsableKg: 20000,
    exitsSoldKg: 30000,
    correctionsKg: -5000,
  });
  assert.equal(stock, 125000);
});

test("computeStockAlerts: declenche rupture, stock faible et bientot en rupture", () => {
  const products: Product[] = [
    { id: "p1", name: "Grave", unit: "kg", price_per_ton: null, min_stock_kg: 1000, max_stock_kg: 10000, is_active: true, created_at: "", updated_at: "" },
    { id: "p2", name: "Sable", unit: "kg", price_per_ton: null, min_stock_kg: 1000, max_stock_kg: 10000, is_active: true, created_at: "", updated_at: "" },
    { id: "p3", name: "Beton", unit: "kg", price_per_ton: null, min_stock_kg: 1000, max_stock_kg: 10000, is_active: true, created_at: "", updated_at: "" },
    { id: "p4", name: "Tout-venant", unit: "kg", price_per_ton: null, min_stock_kg: 1000, max_stock_kg: 10000, is_active: true, created_at: "", updated_at: "" },
  ];
  const stockLevel = (productId: string, current: number): StockLevel => ({
    id: `sl-${productId}`,
    product_id: productId,
    initial_stock_kg: 0,
    current_stock_kg: current,
    last_correction_kg: null,
    last_correction_at: null,
    last_correction_by: null,
    updated_at: "2026-07-06T00:00:00Z",
  });

  const levels = [
    stockLevel("p1", 0), // rupture
    stockLevel("p2", 900), // stock faible (<= min)
    stockLevel("p3", 1050), // bientot en rupture (<= min * 1.15)
    stockLevel("p4", 5000), // OK
  ];

  const alerts = computeStockAlerts(levels, products);
  assert.equal(alerts.length, 3);
  assert.ok(alerts.some((a) => a.severity === "critical" && a.message.includes("epuise")));
  assert.ok(alerts.some((a) => a.title === "Stock faible"));
  assert.ok(alerts.some((a) => a.title === "Produit bientot en rupture"));
});

test("computeProductionAlerts: signale un arret machine prolonge", () => {
  const today = [makeProductionLog({ id: "1", downtime_minutes: 90, downtime_cause: "Bourrage tapis" })];
  const alerts = computeProductionAlerts(today, today, 60);
  assert.ok(alerts.some((a) => a.title === "Machine arretee longtemps" && a.message.includes("Bourrage tapis")));
});

test("computeProductionAlerts: signale une production anormalement faible vs la moyenne", () => {
  const recent = [
    makeProductionLog({ id: "1", machine: "Concasseur", tonnage_declared_kg: 40000, hours_worked: 4 }),
    makeProductionLog({ id: "2", machine: "Concasseur", tonnage_declared_kg: 40000, hours_worked: 4 }),
    makeProductionLog({ id: "3", machine: "Concasseur", tonnage_declared_kg: 40000, hours_worked: 4 }),
  ];
  const today = [makeProductionLog({ id: "4", machine: "Concasseur", tonnage_declared_kg: 4000, hours_worked: 4 })];
  const alerts = computeProductionAlerts(today, recent);
  assert.ok(alerts.some((a) => a.title === "Production anormalement faible"));
});

test("computeDailySummary: agrege entrees/sorties/production/camions du jour", () => {
  const tickets = [
    makeTicket({ id: "1", ticket_date: "2026-07-06", operation: "Entree", truck_type: "TPF", plate: "AA-111-BB", net_weight_kg: 10000 }),
    makeTicket({ id: "2", ticket_date: "2026-07-06", operation: "Sortie", truck_type: "Exterieur", plate: "CC-222-DD", net_weight_kg: 8000 }),
    makeTicket({ id: "3", ticket_date: "2026-07-05", operation: "Entree", truck_type: "TPF", plate: "EE-333-FF", net_weight_kg: 99999 }),
  ];
  const production = [makeProductionLog({ id: "1", production_date: "2026-07-06", tonnage_declared_kg: 5000 })];

  const summary = computeDailySummary(tickets, production, "2026-07-06");
  assert.equal(summary.entriesKg, 10000);
  assert.equal(summary.exitsKg, 8000);
  assert.equal(summary.productionKg, 5000);
  assert.equal(summary.trucksCount, 2);
});

test("computeStockHistory: reconstruit le stock a partir des mouvements", () => {
  const movements = [
    { movement_date: "2026-07-05", quantity_kg: 1000 },
    { movement_date: "2026-07-06", quantity_kg: -500 },
  ];
  const reference = new Date("2026-07-06T12:00:00Z");
  const history = computeStockHistory(movements, 10000, 3, reference);

  assert.equal(history.length, 3);
  // Le dernier jour (aujourd'hui, 06/07) doit correspondre au stock actuel
  assert.equal(history[2].value, 10);
  // La veille (05/07) : on retire le mouvement du 06/07 (-500) qui n'avait pas encore eu lieu
  assert.equal(history[1].value, 10.5);
  // Le jour d'avant (04/07) : on retire aussi le mouvement du 05/07 (+1000)
  assert.equal(history[0].value, 9.5);
});
